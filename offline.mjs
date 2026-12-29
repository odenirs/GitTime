// O HTML portátil reúne os módulos na mesma ordem das dependências.
import { readFileSync, writeFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
const read = file => readFileSync(file, 'utf8')
const source = ['github','canopy','tree'].map(name =>
  read('src/'+name+'.ts').replace(/^import .* from '\.\/.*\.ts'$/gm, '')
).join('\n')
const code = stripTypeScriptTypes(source).split("\n").map(line => line.trimEnd()).join("\n")
const data = JSON.stringify(JSON.parse(read('src/commits.json'))).replaceAll('<','\\u003c')
const html = read('index.html')
  .replace('</head>', () => '<style>'+read('src/style.css')+'</style></head>')
  .replace('src="/src/main.tsx">', () => '>\n'+code+'\nmountTree(document.getElementById("root"),'+data+');\n')
writeFileSync('GitTime.html', html)
