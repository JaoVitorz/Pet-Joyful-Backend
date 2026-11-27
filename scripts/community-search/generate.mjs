import { mkdir, writeFile } from 'node:fs/promises';
import { fakerPT_BR as faker } from '@faker-js/faker';
import { scenarios } from './scenarios.mjs';

const output = new URL('./output/', import.meta.url);
const quotas = [110, 95, 85, 75, 65, 60, 55, 50, 45, 41, 39, 35, 32, 28, 25, 24, 22, 20, 18, 16, 15, 13, 12, 11, 9];
const petNames = ['Mingau', 'Amora', 'Lua', 'Olívia', 'Pipoca', 'Nino', 'Caju', 'Mel',
  'Chico', 'Bento', 'Paçoca', 'Canela', 'Fred', 'Tico', 'Lola', 'Frida', 'Nala', 'Pingo',
  'Zeca', 'Duda', 'Sol', 'Cacau', 'Mochi', 'Mila', 'Manu'];
const pick = items => faker.helpers.arrayElement(items);
const from = '2026-01-01T00:00:00Z';
const to = '2026-10-31T23:59:59Z';

faker.seed(271);
const profiles = quotas.map((quota, index) => {
  const animal = index % 2 === 0 ? 'gato' : 'cachorro';
  const interests = scenarios.filter(scenario => scenario.animal === animal);
  return {
    id: faker.string.uuid(), name: faker.person.firstName(), pet: petNames[index], animal, quota,
    voice: index % 3 === 0 ? 'informal' : index % 3 === 1 ? 'detalhista' : 'direta',
    favorite: pick(interests).id,
    activeFrom: faker.date.between({ from, to: '2026-05-31T23:59:59Z' }).toISOString(),
  };
});

const context = ['Aqui em casa foi assim.', 'Nem todo dia dá certo.', 'Quis deixar esse relato aqui.',
  'Alguém mais já passou por isso?', 'Ainda estou vendo como fica.', 'Foi uma mudança pequena.'];
const posts = [];
const labels = {};

for (const profile of profiles) {
  const homeTopics = scenarios.filter(scenario => scenario.animal === profile.animal);
  const favorite = homeTopics.find(scenario => scenario.id === profile.favorite);
  const club = [...homeTopics, ...homeTopics, favorite, favorite];
  const dates = faker.date.betweens({ from: profile.activeFrom, to, count: profile.quota });
  const history = new Map();
  for (const date of dates) {
    const topic = faker.number.int({ min: 1, max: 10 }) === 1 ? pick(scenarios) : pick(club);
    const ownPet = topic.animal === profile.animal;
    const [title, text] = pick(topic.examples);
    const previous = history.get(topic.id);
    const followUp = ownPet && previous && date - previous.date > 86400000 &&
      date - previous.date < 21 * 86400000 && faker.number.int({ min: 1, max: 5 }) === 1;
    let body = text.replaceAll('[pet]', ownPet ? profile.pet : topic.animal === 'gato' ? 'o gato de uma amiga' : 'o cão de um amigo');
    let titulo = title;
    if (followUp) {
      titulo = `Atualização sobre ${profile.pet} — ${title.toLowerCase()}`;
      body = `Voltei para contar como está. ${body}`;
    }
    if (profile.voice === 'informal') {
      titulo = titulo.toLowerCase();
      body = body.toLowerCase().replace(/\bpara\b/g, 'pra');
      if (faker.number.int({ min: 1, max: 4 }) === 1) body += ' 🐾';
    } else if (profile.voice === 'detalhista') {
      body += ` ${pick(context)}`;
    }
    const _id = faker.string.uuid();
    posts.push({
      _id, titulo, descricao: body, categoria: topic.category, createdAt: date.toISOString(),
      autor: { userId: profile.id, nome: profile.name }, imagem: null, likes: [], comentarios: [],
    });
    labels[_id] = topic.id;
    history.set(topic.id, { date });
  }
}

const counts = Object.groupBy(posts, post => post.autor.userId);
if (posts.length !== 1000 || new Set(posts.map(post => post._id)).size !== posts.length ||
    profiles.some(profile => counts[profile.id]?.length !== profile.quota)) {
  throw new Error('A base deve conter 1.000 posts únicos e respeitar as 25 cotas.');
}
const dataset = {
  'posts.json': posts.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  'profiles.json': profiles,
  'labels.json': labels,
};
await mkdir(output, { recursive: true });
for (const [name, data] of Object.entries(dataset)) {
  await writeFile(new URL(name, output), JSON.stringify(data, null, 2) + '\n');
}
console.log(`Gerados ${posts.length} posts de ${profiles.length} autores, de ${Math.min(...quotas)} a ${Math.max(...quotas)} posts por autor.`);
