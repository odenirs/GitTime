# GitTime 0.2 • Árvore do Tempo

## Primeiro teste no Windows

1. Extraia a pasta inteira do ZIP. Abra **GitTime.html** no Chrome ou Edge. O exemplo odenirs/portfolio é fictício e roda offline.
2. Clique em reproduzir. Pause e mova a barra para 08/12. Clique em **Ver commit**. Os três arquivos somam 86 adições e 12 remoções.
3. Feche os detalhes e avance uma vez. O commit 09 reúne os caminhos main e feat/hero.
4. Com internet, clique em **Abrir repositório** e cole a URL inicial de um repositório público ou digite dono/projeto. Use **Explorar**. Para voltar ao exemplo, escolha **Abrir repositório** e **Usar demonstração offline**.

## Como desenvolver

Abra a pasta que contém package.json no VS Code. No terminal integrado, use Node.js 24.

- `node --version` confirma a versão instalada.
- `npm test` executa os testes locais, sem baixar dependências. Os testes da API usam respostas simuladas.
- `npm run offline` gera GitTime.html a partir dos dados, do CSS e do visualizador TypeScript. Edite os arquivos da pasta src, pois o HTML gerado será substituído.
- `npm install` baixa as dependências para trabalhar com React e Vite.
- `npm run dev` inicia o Vite. Abra a URL mostrada no terminal. No modo de desenvolvimento, use a URL do Vite em vez de abrir index.html diretamente.
- `npm run build` verifica os tipos e gera a pasta dist.

## Primeiro exercício

Em src/commits.json procure o ID a7f32c1. Altere apenas a mensagem e salve. No modo offline, execute `npm run offline` e atualize a página. No modo Vite a página acompanha o código. Confira a nova mensagem no ponto 08 e no painel.

## Estrutura

- src/main.tsx monta a árvore no React.
- src/tree.ts contém o desenho SVG, a seleção de pontos, os controles e os painéis.
- src/github.ts valida a URL, consulta a API e ordena os dados. A ordem respeita a relação entre pais e filhos mesmo quando as datas divergem.
- src/commits.json guarda os 12 commits fictícios.
- src/style.css contém os estilos para desktop e celular.
- offline.mjs gera a edição portátil do visualizador sem precisar carregar React.
- test.mjs cobre o grafo, os controles simulados, a validação de URLs e a leitura de dados.

## Alcance da integração

O navegador consulta api.github.com diretamente, sem token. A primeira resposta traz até 17 commits para identificar se existem mais de 16. A árvore mostra no máximo 16 da história alcançável a partir da branch padrão. Se houver pais ausentes ou mais dados, a tela informa que o histórico é parcial. A palavra "principal" indica a linha do primeiro pai. As linhas laterais representam outros caminhos do histórico, sem inferir nomes de branches. A tag dourada faz parte da demonstração. Ainda não há busca de tags remotas.

Os arquivos são solicitados ao abrir os detalhes e ficam na memória até trocar de repositório ou atualizar a página. Para mudanças paginadas, a lista e as somas se limitam à primeira página. O link do commit permite conferir a origem. Um histórico com muitos caminhos simultâneos pode ter sobreposições.

## Validação desta entrega

Demonstração testada no navegador em desktop e largura de 360 px. Consulta e arquivos do GitHub testados com respostas simuladas. Pendências de verificação em ambiente com internet liberada incluem a API real, a instalação dos pacotes e o build do Vite.
