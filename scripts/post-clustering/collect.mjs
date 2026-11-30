import { mkdir, writeFile } from 'node:fs/promises';

const endpoint = 'https://pet-joyful-posts-service.onrender.com/api/posts';
const output = new URL('./output/', import.meta.url);
const rows = [];
let total;
let pages = 1;

for (let page = 1; page <= pages; page++) {
  const response = await fetch(`${endpoint}?page=${page}&limit=100`, {
    signal: AbortSignal.timeout(70000),
  });
  if (!response.ok) throw new Error(`O feed retornou HTTP ${response.status} na página ${page}.`);
  const { data, pagination } = await response.json();
  if (!Array.isArray(data) || !Number.isSafeInteger(pagination?.total) ||
      !Number.isSafeInteger(pagination?.pages) || pagination.pages < 0) {
    throw new Error('A API não retornou o formato de paginação esperado.');
  }
  if (page === 1) {
    total = pagination.total;
    pages = pagination.pages;
  } else if (pagination.total !== total || pagination.pages !== pages) {
    throw new Error('O feed mudou durante a leitura. Tente novamente.');
  }
  rows.push(...data.map(post => ({
    id: post._id,
    categoria: post.categoria,
    ativo: post.ativo,
    visualizacoes: post.visualizacoes,
  })));
}
if (rows.length !== total || new Set(rows.map(row => row.id)).size !== rows.length) {
  throw new Error('A contagem ou os IDs mudaram durante a coleta. Tente novamente.');
}
await mkdir(output, { recursive: true });
await writeFile(new URL('posts-metadata.json', output), JSON.stringify(rows, null, 2) + '\n');
console.log(`Coletados ${rows.length} posts da API do feed.`);
