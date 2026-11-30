# Agrupamento dos posts do Pet Joyful

A análise segue os scripts de K-means do professor. Usa apenas variáveis de entrada e escolhe o número de grupos pela maior silhueta. O gráfico do cotovelo mostra a inércia para cada valor de k.

| Variável | Transformação |
|---|---|
| X1 · Ativo | `true` → 1 e `false` → 0 |
| X2 · Categoria | One-hot encoding com cinco colunas. Cada post tem exatamente um 1 |
| X3 · Visualizações | Uma coluna de contagem. Para treinar, aplica-se `StandardScaler` apenas nela, preservando os indicadores binários |

A matriz de entrada tem sete colunas. O ID serve para localizar o post no arquivo de resultados. O cluster é uma saída da análise. O algoritmo não recebe um Y.

## Reprodução

Com Node.js e Python 3.12 disponíveis, execute na raiz do backend:

```powershell
node scripts/post-clustering/collect.mjs
python -m pip install -r scripts/post-clustering/requirements.txt
python scripts/post-clustering/analyze.py
```

O coletor lê categoria, atividade e visualizações da API pública já usada no feed. Ele não grava no banco. O script também aceita `--input caminho.json` para analisar outra exportação com os campos `id`, `categoria`, `ativo` e `visualizacoes`. Use `--categories` com cinco categorias para fixar a ordem do one-hot encoding em futuras comparações.

Em `output`, `matriz-x.csv` contém as sete colunas antes da padronização, `posts-agrupados.csv` mostra a atribuição por post, `relatorio.json` reúne a avaliação e as características dos grupos, e `avaliacao-kmeans.png` contém os dois gráficos.

A coleta de 28/11/2026 traz 1.170 posts visíveis no feed, incluindo o lote simulado. Na coleta, todos estavam ativos, todos tinham zero visualizações registradas e apenas quatro categorias estavam presentes. A quinta coluna foi reservada para `evento`, categoria prevista no app. Ela permanece zerada. Os grupos refletem as categorias observadas porque as outras entradas não variam. A silhueta deste recorte mede a separação entre esses padrões de categoria.
