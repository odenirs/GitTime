<h1 align="center">GitTime · Árvore do Tempo</h1>

<p align="center">
  Explore o histórico de um projeto no GitHub, commit por commit.
  <br>
  <strong><a href="https://gittime-odenirs.vercel.app/">Abrir o GitTime</a></strong> ·
  <a href="#como-ler-a-árvore">Como ler a árvore</a> ·
  <a href="#execução-local">Execução local</a>
</p>

[![Demonstração do GitTime com 12 commits. O ramo azul feat/hero se une à linha verde main antes da versão 1.0.](./gittime-arvore.jpg)](https://gittime-odenirs.vercel.app/)

O **GitTime** transforma o histórico de um repositório público do GitHub em uma árvore interativa. Você pode reproduzir a sequência de commits, acompanhar um merge e abrir cada ponto para ver quais arquivos mudaram.

A Árvore do Tempo de Loki em *Vingadores: Doomsday* me inspirou a mostrar, em uma única imagem, onde uma funcionalidade começa e quando ela se junta ao projeto principal.

> **MVP v0.3 em desenvolvimento.** A demonstração usa 12 commits fictícios. Para repositórios públicos, a árvore mostra até **16 commits recentes** a partir da branch padrão.

## Experimente um merge

1. [Abra a demonstração](https://gittime-odenirs.vercel.app/) e pressione **Reproduzir** para acompanhar o crescimento da árvore desde a raiz.
2. Na barra do tempo, volte ao ponto **08 / 12** e clique em **Ver commit**. Esse commit adiciona uma animação à página inicial no ramo `feat/hero`. Veja as 86 linhas adicionadas e as 12 removidas em três arquivos.
3. Feche os detalhes e avance para **09 / 12**. Siga as duas linhas que chegam ao mesmo ponto. É o merge de `feat/hero` na `main`.

**Quer explorar um projeto real?** Clique em **Abrir repositório**, digite `odenirs/GitTime` ou cole a URL de um repositório público e selecione **Explorar**. Para voltar ao exemplo, escolha **Abrir repositório → Usar demonstração offline**.

## Como ler a árvore

| Elemento | Significado |
| --- | --- |
| Ponto com anel | Commit selecionado na linha do tempo |
| Linha verde | Caminho principal, seguindo o primeiro pai de cada commit |
| Linhas azuis | Outros caminhos presentes no histórico carregado |
| Linhas que se encontram | Merge entre dois ou mais caminhos |
| Marcador dourado | Tag `v1.0` da demonstração |

Use os controles para pausar, avançar, voltar, ajustar a velocidade de **0,5× a 4×** ou ampliar a árvore. Pelo teclado, use **Tab** para focar um ponto, **Enter** para abrir os detalhes e **Esc** para fechar. Com a barra do tempo em foco, use as setas para navegar.

## Como funciona

- **React e TypeScript** montam o visualizador e conectam os controles à árvore em [main.tsx](src/main.tsx) e [tree.ts](src/tree.ts).
- **GitHub REST API** fornece os commits. O módulo [github.ts](src/github.ts) ordena os pais antes dos filhos, mesmo quando as datas sugerem outra ordem. Os arquivos de cada commit são consultados sob demanda e ficam em memória até a troca de repositório ou a atualização da página.
- **SVG** desenha os pontos e as conexões do Git. **Canvas 2D** desenha a copa, os galhos e as raízes em [canopy.ts](src/canopy.ts). Os IDs dos commits determinam o desenho, para que o mesmo histórico produza a mesma árvore. Os fios decorativos não representam branches.

<details>
<summary><strong>Limites da integração com o GitHub</strong></summary>

- O navegador consulta a API pública sem token. A consulta depende de conexão e está sujeita ao limite de requisições do GitHub.
- O GitTime solicita um commit extra para detectar históricos maiores. Se houver mais resultados ou faltar um commit pai, o histórico é marcado como parcial.
- Os caminhos secundários recebem números quando os nomes das branches não estão disponíveis. A versão atual não consulta tags remotas. Muitos caminhos simultâneos podem se sobrepor.
- Para commits com várias páginas de arquivos, o painel soma apenas os arquivos da primeira página. Use **Abrir no GitHub** para consultar o commit original.

</details>

## Execução local

Com **Git** e **Node.js 24** instalados, clone o repositório e inicie o servidor de desenvolvimento.

```sh
git clone https://github.com/odenirs/GitTime.git
cd GitTime
npm ci
npm run dev
```

Abra o endereço local exibido pelo Vite.

| Comando | O que faz |
| --- | --- |
| `npm test` | Executa os testes do grafo, da reprodução, do desenho e das consultas simuladas |
| `npm run build` | Verifica os tipos com TypeScript e gera a versão de produção em `dist/` |
| `npm run preview` | Serve a versão de produção localmente após o build |
| `npm run offline` | Gera um arquivo portátil com a demonstração |

### Demonstração offline

Depois de clonar o projeto, entre na pasta `GitTime` e rode `npm run offline` com Node.js 24. Esse comando funciona sem instalar dependências. Abra o arquivo gerado, `GitTime.html`, no navegador. O exemplo em [commits.json](src/commits.json) funciona sem internet.

O Git ignora o HTML gerado. Depois de editar o código em `src/`, execute o comando novamente para atualizar sua cópia.

## Próximos passos

- [ ] Permitir a navegação por históricos com mais de 16 commits.
- [ ] Exibir estatísticas do repositório.
- [ ] Melhorar a legibilidade e o desempenho de árvores com muitos caminhos.
- [ ] Oferecer opções de personalização da árvore.

Encontrou um problema ou tem uma sugestão? [Abra uma issue](https://github.com/odenirs/GitTime/issues). Se gostou do projeto, deixe uma estrela no GitHub.

---

Desenvolvido por [Odenir](https://github.com/odenirs) · [Portfólio](https://odenirsoaresportfolio.vercel.app/#projetos)
