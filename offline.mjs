// Gera uma cópia portátil do mesmo visualizador sem instalar dependências.
import {readFileSync, writeFileSync} from 'node:fs'
import {stripTypeScriptTypes} from 'node:module'
const read = file => readFileSync(file, 'utf8')
const code = stripTypeScriptTypes(read('src/github.ts')+'\n'+read('src/tree.ts').split('\n').slice(1).join('\n'))
const data = JSON.stringify(JSON.parse(read('src/commits.json'))).replaceAll('<','\\u003c')
const html = read('index.html')
  .replace('</head>', () => '<style>'+read('src/style.css')+'</style></head>')
  .replace('src="/src/main.tsx">', () => '>\n'+code+'\nmountTree(document.getElementById("root"),'+data+');\n')
writeFileSync('GitTime.html', html)
