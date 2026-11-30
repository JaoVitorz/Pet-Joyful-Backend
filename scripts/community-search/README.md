# Análise da base do Pet Joyful com Machine Learning

A pergunta do trabalho é se uma pessoa consegue encontrar posts do assunto da sua dúvida entre os três primeiros resultados da busca.

Na raiz do backend:

```powershell
npm.cmd --prefix scripts/community-search ci
npm.cmd --prefix scripts/community-search run generate
npm.cmd --prefix scripts/community-search run analyze
npm.cmd --prefix scripts/community-search run search -- "Meu gato entra em pânico quando vai ao veterinário"
```

O Faker em português brasileiro gera perfis, datas e IDs com semente fixa. A base tem 1.000 publicações de 25 usuários fictícios, entre 9 e 110 por perfil. A estrutura segue o tipo de post do front. A amostra real exportada foi usada para conferir o formato e a presença de textos curtos. Nenhum texto real é copiado pelo gerador. Os textos usam exemplos escritos por assunto, estilo por autor e retomadas de temas anteriores. O prompt em `PROMPT.md` atende à entrega do PI e pode ser usado para uma rodada posterior com um modelo generativo.

O experimento compara a busca por palavras, a busca semântica com um modelo multilíngue pré-treinado, a reordenação e a reordenação com filtro de relevância. A regressão logística aprende com pares pergunta–post. As entradas são a coincidência de termos, a semelhança de significado e quanto essa semelhança se destaca entre os posts da consulta. Os 39 exemplos incluem 24 consultas com resposta e 15 sem resposta. Em três rodadas, um conjunto treina o modelo, outro ajusta a pontuação mínima e o terceiro mede o resultado. Cada consulta entra no teste uma vez. Para gerar o modelo usado na lupa, dois conjuntos entram no treino e o terceiro ajusta o limite.

O relatório mede quantas consultas com resposta tiveram pelo menos um post do assunto, quantas consultas sem resposta voltaram vazias e a proporção de resultados exibidos considerados relevantes. O filtro pode retornar de zero a três posts. Em buscas curtas com correspondência de todos os termos relevantes, os candidatos ficam restritos aos posts que contêm esses termos. O tema atribuído na geração serve como critério de relevância. Avaliar a qualidade em produção exigiria revisão humana dos resultados com buscas reais.

- `output/posts.json` contém a base local.
- `output/profiles.json` registra as cotas e o perfil de cada autor.
- `output/labels.json` contém os temas usados na avaliação.
- `output/metrics.json` guarda o resultado agregado e os resultados por pergunta.
- `output/reranker.json` contém os pesos treinados e a pontuação mínima para exibir um post.

## Demonstrar no feed

Execute `npm.cmd --prefix scripts/community-search run serve` na raiz do backend e deixe o terminal aberto. O serviço carrega os posts e os pesos salvos por `generate` e `analyze`.

No Expo Web em `http://localhost:8081`, entre na conta, abra **Início** e clique na lupa do cabeçalho. Teste com “Meu gato entra em pânico quando vai ao veterinário”. A tela **Buscar na comunidade** mostra até três resultados ordenados pelo modelo treinado e permite abrir cada publicação simulada. A API local usa a porta `8093`.

O comando `search` também permite demonstrar no terminal usando os mesmos pesos. A primeira execução pode baixar os arquivos do modelo multilíngue.
