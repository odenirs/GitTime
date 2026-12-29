import test from 'node:test'
import assert from 'node:assert/strict'
import { layout } from './src/tree.ts'
import commits from './src/commits.json' with { type: 'json' }

test('Árvore do exemplo e versão', () => {
  const points = layout(commits)
  assert.equal(points.length,12)
  assert.equal(points.flatMap(p=>p.links).length,12)
  assert.deepEqual(points[8].links,[6,7])
  assert.equal(commits[11].tag,'v1.0')
  assert.equal(commits[7].files.reduce((n,f)=>n+f.added,0),86)
  assert.equal(commits[7].files.reduce((n,f)=>n+f.removed,0),12)
})
test('Rejeita dados incompletos e IDs duplicados', () => {
  assert.throws(()=>layout(commits.slice(1)),/Pai ausente/)
  assert.throws(()=>layout([commits[0],commits[0]]),/repetido/)
})

import { mountTree } from './src/tree.ts'

test('Painel, avanço, retorno, velocidade, zoom e fim do replay em DOM simulado', () => {
  const element=()=>({
    style:{setProperty(k,v){this[k]=v}},classList:{toggle(){}},dataset:{},handlers:{},
    setAttribute(k,v){this[k]=v},addEventListener(k,v){this.handlers[k]=v},
    showModal(){this.open=true},close(){this.open=false}
  })
  const nodes=commits.map(element)
  const edges=commits.flatMap((c,i)=>c.parents.map(()=>({...element(),dataset:{to:i}})))
  const fields={}
  const get=s=>fields[s]??=element()
  const root={
    classList:{toggle(){}},querySelector:get,querySelectorAll:s=>s==='.node'?nodes:edges,replaceChildren(){}
  }
  let step,delay
  globalThis.window={setTimeout(fn,ms){step=fn; delay=ms;return 0}}
  get('select').value='1'
  // O DOM simulado não oferece uma superfície de desenho.
  get('#canopy').getContext = () => null
  const clean=mountTree(root,commits)
  try{
    assert.equal(get('output').textContent,'12 / 12')
    nodes[7].handlers.click()
    assert.ok(get('dialog').open)
    assert.match(get('article').innerHTML,/\+86/)
    assert.match(get('article').innerHTML,/−12/)
    get('#close').onclick()
    assert.equal(get('output').textContent,'08 / 12')
    assert.equal(get('input').value,'7')
    get('#plus').onclick()
    assert.notEqual(get('#scene').style.transform,'scale(1)')
    get('#fit').onclick()
    assert.equal(get('#scene').style.transform,'scale(1)')
    get('#play').onclick()
    step()
    assert.match(get('#summary').innerHTML,/Integra feat/)
    assert.equal(get('output').textContent,'09 / 12')
    get('#prev').onclick()
    assert.equal(get('output').textContent,'08 / 12')
    get('select').value='4'
    get('#play').onclick()
    assert.equal(delay,350)
    for(let i=0;i<4;i++)step()
    assert.equal(get('output').textContent,'12 / 12')
    assert.equal(get('#play').title,'Reproduzir do início')
    get('#play').onclick()
    get('#play').onclick()
    assert.equal(get('output').textContent,'01 / 12')
    assert.equal(get('#play').title,'Reproduzir')
    assert.equal(edges.filter(e=>!e.style.display).length,0)
  }finally{clean();delete globalThis.window}
})

import {parseRepo,normalize,fetchHistory,fetchFiles} from './src/github.ts'
const sha=n=>String(n).padStart(40,'0')
function row(id,...parents){
  return {sha:sha(id),parents:parents.map(n=>({sha:sha(n)})),commit:{
    author:{name:'Dev',date:'2026-12-09T18:00:00Z'},message:'Teste '+id+'\nDescrição'
  }}
}
test('Valida entradas e aceita a URL de clone HTTPS',()=>{
  assert.equal(parseRepo(' https://github.com/octocat/Hello-World.git '),'octocat/Hello-World')
  assert.equal(parseRepo('git/git/'),'git/git')
  for(const input of ['https://example.com/a/b','https://github.com/../foo','a/..','user/a/issues','abc','x/abc?user=1','x/a#abc','<a>/repo'])
    assert.throws(()=>parseRepo(input))
})
test('Restaura pais antes dos filhos e identifica as linhas de um merge',()=>{
  const data=normalize('test/project',[row(4,2,3),row(1),row(2,1),row(3,1)])
  assert.equal(data.partial,false)
  assert.equal(data.commits.at(-1).merge,true)
  const points=layout(data.commits)
  assert.equal(points.at(-1).links.length,2)
  assert.equal(data.commits.find(c=>c.id===sha(3)).lane,1)
  assert.equal(data.commits.find(c=>c.id===sha(2)).lane,0)
})
test('Limita o histórico e não cria pais fictícios',()=>{
  const data=normalize('test/project',Array.from({length:17},(_,i)=>row(17-i,16-i)))
  assert.equal(data.partial,true)
  assert.equal(data.commits.length,16)
  assert.deepEqual(data.commits[0].parents,[])
  assert.equal(data.commits[0].message,'Teste 2')
  assert.throws(()=>normalize('test/project',[row(2,1),row(1,2)]),/Ciclo/)
  assert.throws(()=>normalize('test/project',[]),/Nenhum/)
})
test('Simula a API, carrega os arquivos sob demanda e reaproveita a resposta',async t=>{
  const requests=[]
  t.mock.method(globalThis,'fetch',async url=>{
    requests.push(url)
    return Response.json(url.includes('?')?[row(1)]:{sha:sha(1),files:[{filename:'README.md',additions:5,deletions:1}]})
  })
  const signal=new AbortController().signal
  const {repo,commits}=await fetchHistory('dev/project',signal)
  assert.deepEqual(requests,['https://api.github.com/repos/dev/project/commits?per_page=17'])
  await fetchFiles(repo,commits[0],signal)
  await fetchFiles(repo,commits[0],signal)
  assert.equal(requests.length,2)
  assert.equal(requests[1],'https://api.github.com/repos/dev/project/commits/'+sha(1))
  assert.deepEqual(commits[0].files,[{path:'README.md',added:5,removed:1}])
})
test('Trata repositório vazio, inacessível, limite de consultas e falta de conexão',async t=>{
  let status=409
  t.mock.method(globalThis,'fetch',async ()=>{
    if(!status) throw Error()
    return new Response('',{status})
  })
  const load=()=>fetchHistory('test/project',new AbortController().signal)
  await assert.rejects(load,/vazio/)
  status=404; await assert.rejects(load,/indisponível/)
  status=429; await assert.rejects(load,/limite/)
  status=0; await assert.rejects(load,/conexão/)
})

import { drawCanopy, sequence } from './src/canopy.ts'

test('Desenho estável e sem galhos Git inventados para 9 commits lineares',()=>{
  const line=normalize('teste/linear',Array.from({length:9},(_,i)=>i<8?row(9-i,8-i):row(1))).commits
  const p=layout(line)
  assert.deepEqual(p,layout(structuredClone(line)))
  assert.deepEqual(p.map(pt=>pt.links),[[],[0],[1],[2],[3],[4],[5],[6],[7]])
  assert.equal(p[0].y,472)
  assert.equal(p.at(-1).y,69)
  assert.notEqual(sequence('a')(),sequence('b')())
  assert.ok(p.every(({x})=>x>=250&&x<=300))
})

test('Textura portátil determinística e sem coordenadas inválidas',()=>{
  function paint(seed,width){
    let calls=0, sample=0
    function command(...values){
      for(const n of values) if(typeof n==='number') {
        assert.ok(Number.isFinite(n))
        sample=(sample+Math.round(n*100))%100000
      }
      calls++
    }
    const ctx={scale:command,translate:command,beginPath:command,arc:command,fill:command,
      moveTo:command,bezierCurveTo:command,stroke:command,save:command,restore:command,
      fillRect:command,createRadialGradient(){return {addColorStop:command}}}
    const canvas={clientWidth:width,getContext:()=>ctx}
    drawCanopy(canvas,seed,layout(commits).filter((p,i)=>commits[i].branch==='main'),commits.length)
    return {calls,sample,width:canvas.width}
  }
  const first=paint('repo',960)
  assert.deepEqual(first,paint('repo',960))
  assert.notEqual(first.sample,paint('outro',960).sample)
  assert.ok(first.calls>1000)
  assert.ok(paint('repo',360).width<first.width)
})

test('Históricos com 1 a 16 pontos mantêm espaço para os controles',()=>{
  for(let n=1;n<=16;n++){
    const rows=Array.from({length:n},(_,i)=>i===n-1?row(1):row(n-i,n-i-1))
    const p=layout(normalize('test/valid',rows).commits)
    assert.ok(p.every((pt,i)=>pt.y>=68&&pt.y<=472&&(!i||p[i-1].y-pt.y>=26)))
  }
})
