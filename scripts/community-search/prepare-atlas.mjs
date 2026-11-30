import { createHash, randomBytes } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import bcrypt from 'bcryptjs';

const output = new URL('./output/', import.meta.url);
const read = async name => JSON.parse(await readFile(new URL(name, output), 'utf8'));
const posts = await read('posts.json');
const profiles = await read('profiles.json');
const distinct = new Set(posts.map(post => post._id));
const counts = Object.groupBy(posts, post => post.autor.userId);
if (posts.length !== 1000 || distinct.size !== 1000 || profiles.length !== 25 ||
    Object.keys(counts).length !== 25 ||
    profiles.some(profile => counts[profile.id]?.length !== profile.quota)) {
  throw new Error('Confirme as 25 cotas e os 1.000 posts antes de preparar o lote.');
}

const batch = 'petjoyful-pi-ml-2026';
const objectId = (collection, id) => ({
  $oid: createHash('sha256').update(`${batch}:${collection}:${id}`).digest('hex').slice(0, 24),
});
const asDate = date => ({ $date: new Date(date).toISOString() });
const users = await Promise.all(profiles.map(async (profile, index) => ({
  _id: objectId('users', profile.id),
  nome: profile.name,
  email: `perfil-${String(index + 1).padStart(2, '0')}@pi.petjoyful.invalid`,
  senha: await bcrypt.hash(randomBytes(32).toString('hex'), 10),
  tipo: 'adotante',
  authVersion: 0,
  mfaEnabled: false,
  createdAt: asDate(profile.activeFrom),
  updatedAt: asDate(profile.activeFrom),
  __v: 0,
  demoBatch: batch,
})));
const userByProfile = new Map(profiles.map((profile, index) => [profile.id, users[index]]));
const documents = posts.map(post => {
  const user = userByProfile.get(post.autor.userId);
  return {
    _id: objectId('posts', post._id),
    titulo: post.titulo,
    descricao: post.descricao,
    imagem: post.imagem,
    categoria: post.categoria,
    tags: ['simulacao-pi'],
    autor: { userId: user._id, nome: user.nome, email: user.email },
    likes: [],
    comentarios: [],
    visualizacoes: 0,
    ativo: true,
    createdAt: asDate(post.createdAt),
    updatedAt: asDate(post.createdAt),
    __v: 0,
    demoBatch: batch,
  };
});

for (const [name, rows] of [['atlas-users.json', users], ['atlas-posts.json', documents]]) {
  await writeFile(new URL(name, output), JSON.stringify(rows, null, 2) + '\n');
}
console.log(`Rascunho local: ${users.length} autores, ${documents.length} posts e ${documents.filter(post => post.imagem?.url).length} imagens. Nenhuma conexão com o Atlas.`);
