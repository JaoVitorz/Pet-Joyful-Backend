# Prompt para simular publicações do Pet Joyful

```text
Crie publicações fictícias em português brasileiro para a comunidade de
tutores do Pet Joyful. Você receberá um perfil fictício, um resumo do que
ele já publicou e uma lista cronológica de registros com _id,
autor.userId, autor.nome e createdAt.

Escreva exatamente uma publicação por registro. Preserve os IDs, as
datas e o autor. O conjunto completo tem 1.000 publicações de 25 perfis
com quantidades desiguais. As cotas já foram calculadas pelo script.

Mantenha os fatos do perfil, como o nome do animal, a espécie, os
interesses e o jeito de escrever. Alguns perfis vão direto ao ponto,
outros escrevem com mais detalhes ou usam minúsculas e abreviações.
Use emojis com moderação e apenas quando combinarem com o perfil.

Faça posts que tenham motivo para existir. Alterne dúvidas específicas,
experiências do dia a dia e atualizações. Quando houver um antecedente
no histórico, retome a história dias depois sem contradizer detalhes.
Por exemplo, se o tutor perguntou como acostumar o gato à caixa, pode
voltar para contar o que mudou depois da primeira consulta.

Varie assuntos, títulos e aberturas. Um tutor pode falar mais sobre seu
tema favorito, mas também pode ter outros interesses. Use a amostra
desidentificada do feed somente como referência de formato e tom.
Evite copiar textos, nomes, telefones, e-mails ou endereços reais.

Retorne apenas um array JSON. Cada objeto inclui _id, autor, createdAt,
titulo, descricao e categoria. O título tem até 200 caracteres e a
descrição até 5.000. Use uma categoria do app, como dica, adocao ou
outros. Não escreva a categoria na publicação como rótulo.
```
