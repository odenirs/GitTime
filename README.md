# GitTime • Árvore do Tempo

Acompanhe a evolução de um projeto a cada commit. A linha verde mostra o caminho principal, as linhas azuis mostram caminhos integrados ao histórico e o anel identifica a seleção. Na demonstração, o marcador dourado indica a tag v1.0.

## Testar a demonstração offline

Com o Node.js 24 instalado, execute `npm run offline` na raiz do projeto. O comando gera `GitTime.html` sem baixar dependências. O Git ignora esse arquivo local. Execute o comando novamente para atualizar a cópia depois de editar o código.

Abra `GitTime.html` em um navegador moderno. O exemplo odenirs/portfolio é fictício e funciona offline. Use o botão de reprodução para começar pela semente. No ponto 08, abra os detalhes e confira as 86 adições e 12 remoções em três arquivos. Feche o painel e avance até o merge no 09.

Use **Abrir repositório** para consultar um repositório público. Informe dono/projeto ou a URL inicial do repositório no GitHub. Para voltar ao exemplo, selecione **Usar demonstração offline**.

## Visual da versão 0.3

- O crescimento da árvore acompanha a linha do tempo. A semente do desenho vem dos IDs dos commits carregados.
- A textura de raízes, galhos e copa é gerada uma vez por histórico com Canvas 2D. Apenas os pontos e as linhas interativas em SVG representam eventos do Git. Os dois fios dourados são decorativos.
- O botão de brilho ao lado do zoom alterna os efeitos. A configuração de movimento reduzido do sistema é respeitada ao abrir a árvore.
- O teclado permite selecionar os pontos com Tab e Enter, mudar o momento com as setas na barra de tempo e fechar os detalhes com Esc.

## Desenvolvimento no VS Code

Use Node.js 24. Na pasta que contém package.json, instale as dependências com `npm install`. Execute `npm run dev` e abra a URL indicada no terminal.

| Comando | Resultado |
| --- | --- |
| `npm test` | Verifica o grafo, o replay, a geometria e as consultas simuladas |
| `npm run offline` | Gera a versão portátil em `GitTime.html` |
| `npm run build` | Verifica os tipos e compila em dist |
| `npm run preview` | Serve a compilação localmente |

Edite o código em src. A versão portátil será substituída a cada geração.

- src/main.tsx monta o visualizador no React.
- src/tree.ts controla o desenho SVG, a reprodução e os painéis.
- src/canopy.ts gera a textura da árvore em Canvas 2D.
- src/github.ts valida a URL e ordena os commits com os pais antes dos filhos.
- src/commits.json contém os dados fictícios.
- src/style.css define a apresentação, as animações e os ajustes para telas menores.

## Alcance da integração

O navegador consulta api.github.com diretamente, sem token. A árvore exibe até 16 commits da história alcançável a partir da branch padrão. A consulta pede um registro a mais para detectar se há outros dados. Se houver pais ausentes ou mais dados, o GitTime marca o histórico como parcial.

O caminho principal segue o primeiro pai. As demais linhas representam caminhos do histórico e recebem números quando os nomes das branches não estão disponíveis. Tags remotas ainda não são consultadas. Em históricos com muitos caminhos simultâneos pode haver sobreposição.

A lista de arquivos é consultada ao abrir os detalhes e guardada em memória até trocar de repositório ou atualizar a página. Quando há paginação, o painel exibe a primeira página e os totais dos arquivos visíveis. Use o link do commit para conferir a origem.
