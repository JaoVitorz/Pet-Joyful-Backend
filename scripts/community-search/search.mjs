import { readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { env, pipeline } from '@huggingface/transformers';
import { scenarios } from './scenarios.mjs';
import { unanswered } from './unanswered.mjs';

const out = new URL('./output/', import.meta.url);
const read = async name => JSON.parse(await readFile(new URL(name, out), 'utf8'));
const args = process.argv.slice(2);
const evaluating = args[0] === '--evaluate';
const serving = args[0] === '--serve';
const query = args.join(' ').trim();
if (!evaluating && !serving && !query) {
  console.error('Informe uma pergunta após --.');
  process.exit(1);
}
const posts = await read('posts.json');
const stop = new Set('com como dos das que para por meu minha ele ela esta fazer onde muito quando uma vai tem sem que no na nos nas'.split(' '));
function words(text) {
  return new Set((text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').match(/\p{L}{2,}/gu) ?? [])
    .filter(token => !stop.has(token)));
}

const frequencies = new Map();
const tokens = posts.map(post => {
  const terms = words(`${post.titulo} ${post.descricao}`);
  for (const word of terms) frequencies.set(word, (frequencies.get(word) ?? 0) + 1);
  return terms;
});
const idf = word => Math.log((1 + posts.length) / (1 + (frequencies.get(word) ?? 0))) + 1;

env.cacheDir = fileURLToPath(new URL('./.model-cache/', import.meta.url));
const embed = await pipeline('feature-extraction', 'Xenova/multilingual-e5-small', { dtype: 'q8' });
const options = { pooling: 'mean', normalize: true };
const vectors = [];
for (let start = 0; start < posts.length; start += 16) {
  const batch = posts.slice(start, start + 16).map(post => `passage: ${post.titulo}. ${post.descricao}`);
  vectors.push(...(await embed(batch, options)).tolist());
}

async function scorePosts(text) {
  const [vector] = (await embed(`query: ${text}`, options)).tolist();
  const terms = [...words(text)];
  const total = terms.reduce((sum, term) => sum + idf(term), 0) || 1;
  const rows = posts.map((post, index) => ({
    post,
    words: terms.reduce((sum, term) => sum + (tokens[index].has(term) ? idf(term) : 0), 0) / total,
    semantic: vectors[index].reduce((sum, value, dimension) => sum + value * vector[dimension], 0),
  }));
  const mean = rows.reduce((sum, row) => sum + row.semantic, 0) / rows.length;
  const deviation = Math.sqrt(rows.reduce((sum, row) => sum + (row.semantic - mean) ** 2, 0) / rows.length) || 1;
  return rows.map(row => ({ ...row, semanticContrast: (row.semantic - mean) / deviation }));
}

function rank(rows, scoring, limit = 3) {
  const titles = new Set();
  const selected = [];
  for (const row of [...rows].sort((a, b) => scoring(b) - scoring(a))) {
    const title = row.post.titulo.toLowerCase().split(' — ').at(-1);
    if (titles.has(title)) continue;
    titles.add(title);
    selected.push(row);
    if (selected.length === limit) break;
  }
  return selected;
}

const wordScore = row => row.words;
const semanticScore = row => row.semantic;
const features = row => [1, (row.semantic - 0.8) * 10, row.words, row.semanticContrast];
const prediction = (row, weights) =>
  features(row).reduce((sum, value, index) => sum + value * weights[index], 0);

async function retrieveCandidates(text) {
  const rows = await scorePosts(text);
  const byWord = rank(rows, wordScore, 12);
  const byMeaning = rank(rows, semanticScore, 12);
  const candidates = [...new Set([...byWord, ...byMeaning])];
  // For a short keyword query with a complete match, keep the matched terms in the results.
  const complete = words(text).size <= 3 ? candidates.filter(row => row.words === 1) : [];
  return { byWord, byMeaning, candidates, filterCandidates: complete.length ? complete : candidates };
}

function relevantResults(candidates, model) {
  const score = row => prediction(row, model.weights);
  return rank(candidates.filter(row => score(row) >= model.minimumScore), score);
}

function train(examples) {
  const rows = examples.flatMap(example => example.candidates.map(row => ({
    input: features(row),
    relevant: Number(example.isRelevant(row)),
  })));
  const weights = Array(rows[0].input.length).fill(0);
  for (let epoch = 0; epoch < 300; epoch++) {
    const gradient = Array(weights.length).fill(0);
    for (const { input, relevant } of rows) {
      const logit = input.reduce((sum, value, index) => sum + value * weights[index], 0);
      const error = 1 / (1 + Math.exp(-logit)) - relevant;
      input.forEach((value, index) => { gradient[index] += error * value; });
    }
    gradient.forEach((value, index) => {
      weights[index] -= 0.5 * (value / rows.length + (index === 0 ? 0 : 0.01 * weights[index]));
    });
  }
  return weights;
}

function calibrate(weights, examples) {
  const ranked = examples.map(example => ({
    answerable: example.topic !== null,
    rows: rank(example.filterCandidates, row => prediction(row, weights)).map(row => ({
      score: prediction(row, weights), relevant: example.isRelevant(row),
    })),
  }));
  const thresholds = [...new Set(ranked.flatMap(example => example.rows.map(row => row.score)))];
  thresholds.push(Math.max(...thresholds) + 1);
  const positives = ranked.filter(example => example.answerable).length;
  const negatives = ranked.length - positives;
  let best = { quality: -Infinity, minimumScore: -Infinity };
  for (const minimumScore of thresholds) {
    let hits = 0;
    let falseAlarms = 0;
    let relevant = 0;
    let shown = 0;
    for (const example of ranked) {
      const results = example.rows.filter(row => row.score >= minimumScore);
      const useful = results.filter(row => row.relevant).length;
      hits += Number(useful > 0);
      falseAlarms += Number(!example.answerable && results.length > 0);
      relevant += useful;
      shown += results.length;
    }
    const quality = hits / positives + relevant / (shown || 1) - falseAlarms / negatives;
    if (quality > best.quality || (quality === best.quality && minimumScore > best.minimumScore)) {
      best = { quality, minimumScore };
    }
  }
  return { weights, minimumScore: best.minimumScore };
}

if (!evaluating) {
  const model = await read('reranker.json');
  if (!Number.isFinite(model.minimumScore)) throw new Error('Execute o comando analyze para treinar e calibrar a busca.');
  async function search(text) {
    const { filterCandidates } = await retrieveCandidates(text);
    return relevantResults(filterCandidates, model).map(row => row.post);
  }
  if (serving) {
    createServer(async (request, response) => {
      const url = new URL(request.url, 'http://localhost');
      const origin = request.headers.origin;
      if (['http://localhost:8081', 'http://127.0.0.1:8081'].includes(origin)) {
        response.setHeader('Access-Control-Allow-Origin', origin);
        response.setHeader('Vary', 'Origin');
      }
      response.setHeader('Content-Type', 'application/json; charset=utf-8');
      response.setHeader('Cache-Control', 'no-store');
      const send = (status, body) => response.writeHead(status).end(JSON.stringify(body));
      if (url.pathname !== '/api/community/search') return send(404, { message: 'Rota não encontrada.' });
      if (request.method !== 'GET') {
        response.setHeader('Allow', 'GET');
        return send(405, { message: 'Método não permitido.' });
      }
      const text = url.searchParams.get('q')?.trim() ?? '';
      if (text.length < 3 || text.length > 200) return send(400, { message: 'Use de 3 a 200 caracteres.' });
      try {
        const posts = await search(text);
        return send(200, {
          posts: posts.map(({ _id, titulo, descricao, categoria, createdAt, autor, imagem, likes, comentarios }) => ({
            _id, titulo, descricao, categoria, createdAt, autor, imagem, likes, comentarios,
          })),
        });
      } catch (error) {
        console.error(error);
        return send(500, { message: 'Não foi possível concluir a busca.' });
      }
    }).listen(8093, '127.0.0.1', () => {
      console.log(`Busca do PI disponível para o feed local. Base: ${posts.length} posts.`);
    });
  } else {
    console.log(`Busca por assunto com reordenação treinada: ${query}`);
    const results = await search(query);
    if (results.length === 0) console.log('Nenhuma publicação relacionada.');
    for (const [index, post] of results.entries()) {
      console.log(`\n${index + 1}. ${post.titulo}\n   ${post.descricao}`);
    }
  }
} else {
  const labels = await read('labels.json');
  const examples = [];
  for (const scenario of scenarios) {
    for (const [fold, question] of scenario.queries.entries()) {
      examples.push({
        question, fold, topic: scenario.id,
        isRelevant: row => labels[row.post._id] === scenario.id,
        ...await retrieveCandidates(question),
      });
    }
  }
  for (const [fold, questions] of unanswered.entries()) {
    for (const question of questions) {
      examples.push({ question, fold, topic: null, isRelevant: () => false, ...await retrieveCandidates(question) });
    }
  }
  const inFold = fold => examples.filter(example => example.fold === fold);
  const models = [0, 1, 2].map(fold => calibrate(train(inFold((fold + 1) % 3)), inFold((fold + 2) % 3)));
  const cases = examples.map(example => {
    const summarize = rows => rows.map(row => ({
      id: row.post._id, title: row.post.titulo, relevant: example.isRelevant(row),
    }));
    return {
      question: example.question, topic: example.topic, testFold: example.fold,
      lexical: summarize(example.byWord.slice(0, 3)),
      semantic: summarize(example.byMeaning.slice(0, 3)),
      reranked: summarize(rank(example.candidates, row => prediction(row, models[example.fold].weights))),
      filtered: summarize(relevantResults(example.filterCandidates, models[example.fold])),
    };
  });
  const withAnswer = cases.filter(entry => entry.topic !== null);
  const withoutAnswer = cases.filter(entry => entry.topic === null);
  const metrics = Object.fromEntries(['lexical', 'semantic', 'reranked', 'filtered'].map(method => {
    const hits = withAnswer.filter(entry => entry[method].some(row => row.relevant)).length;
    const relevant = cases.reduce((sum, entry) => sum + entry[method].filter(row => row.relevant).length, 0);
    const shown = cases.reduce((sum, entry) => sum + entry[method].length, 0);
    return [method, {
      hits, questionsWithAnswer: withAnswer.length,
      noResultWhenUnanswered: withoutAnswer.filter(entry => entry[method].length === 0).length,
      questionsWithoutAnswer: withoutAnswer.length,
      precisionOfShown: relevant / (shown || 1),
    }];
  }));
  const report = { posts: posts.length, authors: new Set(posts.map(post => post.autor.userId)).size,
    thresholds: models.map(model => model.minimumScore), metrics, cases };
  const model = calibrate(train([...inFold(0), ...inFold(1)]), inFold(2));
  await writeFile(new URL('metrics.json', out), JSON.stringify(report, null, 2) + '\n');
  await writeFile(new URL('reranker.json', out), JSON.stringify(model, null, 2) + '\n');
  console.table(metrics);
}
