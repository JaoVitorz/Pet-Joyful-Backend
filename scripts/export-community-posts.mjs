import { mkdir, writeFile } from 'node:fs/promises';

const endpoint = 'https://pet-joyful-posts-service.onrender.com/api/posts';
const directory = new URL('../outputs/community-dataset/', import.meta.url);
const limit = 10;
const maxPages = 100;
const posts = new Map();

for (let page = 1; page <= maxPages; page++) {
  const response = await fetch(`${endpoint}?page=${page}&limit=${limit}`, {
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) throw new Error(`A listagem retornou HTTP ${response.status} na página ${page}.`);
  const { data, pagination } = await response.json();
  if (!Array.isArray(data) || !Number.isInteger(pagination?.pages) || pagination.pages < 0) {
    throw new Error('Formato inesperado na listagem de publicações.');
  }
  for (const post of data) {
    if (typeof post._id === 'string') posts.set(post._id, post);
  }
  if (page >= pagination.pages) break;
  if (page === maxPages) throw new Error('A listagem ultrapassou o limite da exportação.');
}

function cleanText(value) {
  if (typeof value !== 'string') return '';
  return value.trim()
    .replace(/https?:\/\/[^\s]+|www\.[^\s]+/gi, '[link]')
    .replace(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi, '[e-mail]')
    .replace(/\b\d{3}[. ]?\d{3}[. ]?\d{3}-?\d{2}\b/g, '[identificador]')
    .replace(/(?:\+55\s*)?(?:\(?\d{2}\)?\s*)?\d{4,5}[-.\s]?\d{4}\b/g, '[telefone]');
}

const authors = new Map();
const dataset = [];
for (const post of posts.values()) {
  const title = cleanText(post.titulo);
  const description = cleanText(post.descricao);
  if (!title && !description) continue;
  const author = post.autor?.userId;
  if (author && !authors.has(author)) authors.set(author, `autor-${authors.size + 1}`);
  dataset.push({
    id: `post-${dataset.length + 1}`,
    author: author ? authors.get(author) : null,
    title,
    description,
    category: typeof post.categoria === 'string' ? post.categoria : null,
  });
}

if (dataset.length === 0) throw new Error('A API não retornou publicações com texto.');
const categories = new Map();
for (const row of dataset) {
  const category = row.category ?? 'sem categoria';
  categories.set(category, (categories.get(category) ?? 0) + 1);
}
const report = {
  fetchedAt: new Date().toISOString(),
  distinctPostsRead: posts.size,
  rowsWithText: dataset.length,
  rowsWithDescription: dataset.filter(row => row.description).length,
  distinctAuthors: authors.size,
  categories: Object.fromEntries(categories),
};
await mkdir(directory, { recursive: true });
await writeFile(new URL('.gitignore', directory), '/posts.json\n');
await writeFile(new URL('posts.json', directory), JSON.stringify(dataset, null, 2) + '\n');
await writeFile(new URL('summary.json', directory), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
