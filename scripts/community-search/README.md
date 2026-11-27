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

O experimento compara a busca por palavras, a busca semântica com um modelo multilíngue pré-treinado e um reordenador de regressão logística treinado no projeto. O reordenador aprende com pares pergunta–post e usa a semelhança de palavras e de significado como entradas. Em três rodadas, duas formulações por tema entram no treino e a terceira fica para teste. Cada pergunta entra no teste uma vez. Todos os métodos eliminam títulos repetidos no ranking e mostram até três resultados.

O relatório conta as perguntas com pelo menos um post do mesmo tema no top 3 e a proporção de resultados do mesmo tema nas três primeiras posições. O tema atribuído na geração serve como critério de relevância. Os resultados têm validade para esse corpus e para os temas ensaiados. Uma avaliação em produção precisaria de revisão humana dos resultados com buscas reais.

- `output/posts.json` contém a base local.
- `output/profiles.json` registra as cotas e o perfil de cada autor.
- `output/labels.json` contém os temas usados na avaliação.
- `output/metrics.json` guarda o resultado agregado e os resultados por pergunta.
- `output/reranker.json` contém os pesos treinados com todas as perguntas após a avaliação.

## Demonstrar no feed

Execute `npm.cmd --prefix scripts/community-search run serve` na raiz do backend e deixe o terminal aberto. O serviço carrega os posts e os pesos salvos por `generate` e `analyze`.

No Expo Web em `http://localhost:8081`, entre na conta, abra **Início** e clique na lupa do cabeçalho. Teste com “Meu gato entra em pânico quando vai ao veterinário”. A tela **Buscar na comunidade** mostra até três resultados ordenados pelo modelo treinado e permite abrir cada publicação simulada. A API local usa a porta `8093`.

O comando `search` também permite demonstrar no terminal usando os mesmos pesos. A primeira execução pode baixar os arquivos do modelo multilíngue.
