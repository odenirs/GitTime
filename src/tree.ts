import { fetchHistory, fetchFiles, type Commit, type HistoryData } from './github.ts'
export function layout(commits:Commit[]) {
  const seen = new Map<string,number>()
  return commits.map((c,i) => {
    if (seen.has(c.id)) throw Error('Identificador repetido')
    const links = c.parents.map(id => {
      const p = seen.get(id)
      if (p === undefined) throw Error('Pai ausente ou fora de ordem')
      return p
    })
    seen.set(c.id,i)
    const lane=c.lane??(c.branch==='main'?0:1)
    const offset=[120,-120,188,-188,64,-64]
    const x = lane===0 ? 261+18*Math.sin(i*1.3) : 261+offset[(lane-1)%offset.length]+16*Math.sin(i*1.3)
    const y = 494-437*i/Math.max(1,commits.length-1)
    return {x,y,links}
  })
}

const esc = (s:string) => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const pad = (n:number) => String(n).padStart(2,'0')
const date = (c:Commit) => c.date.split('-').reverse().join('/')
const icons:Record<string,string> = {
  play:'M6 4L20 12L6 20Z', pause:'M8 5V19M16 5V19', prev:'M17 5L9 12L17 19M6 5V19',
  next:'M7 5L15 12L7 19M18 5V19', fit:'M4 9V4H9M15 4H20V9M20 15V20H15M9 20H4V15',
  plus:'M5 12H19M12 5V19', minus:'M5 12H19', close:'M5 5L19 19M5 19L19 5',
  branch:'M6 5V19M6 14Q18 14 18 6M4 4a2 2 0 1 0 4 0a2 2 0 1 0 -4 0M16 5a2 2 0 1 0 4 0a2 2 0 1 0 -4 0M4 20a2 2 0 1 0 4 0a2 2 0 1 0 -4 0'
}
function icon(name:string) {
  return `<svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[name]}" fill="${name==='play'?'currentColor':'none'}" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>`
}
function button(id:string,label:string) {
  return `<button id="${id}" aria-label="${label}" title="${label}">${icon(id)}</button>`
}

// Fios decorativos sem marcadores. Só os caminhos de dados recebem pontos.
function sky() {
  let seed=263
  const rand=()=> (seed=seed*16807%2147483647)/2147483647
  let result=''
  for(let i=0;i<460;i++)
    result+=`<circle cx="${rand()*920-180}" cy="${rand()*560}" fill="#bbffef" r="${rand()*1.2}" opacity="${rand()*.72}"/>`
  for(const side of [-1,1]) for(let i=0;i<72;i++){
    const x=263+side*(45+rand()*230), y=25+rand()*155+Math.pow((x-263)/265,2)*115
    const mid=265+side*(12+rand()*66)
    const color=side<0?'#58f5b5':'#68dfed'
    result+=`<path d="M261 494 C${mid} 402 ${231+rand()*69} 383 ${mid} ${y+110} S${x-side*22} ${y+104} ${x} ${y}" fill="none" stroke="${color}" opacity="${.05+rand()*.32}" stroke-width="${.35+rand()*.8}"/>
    <path d="M261 494 Q${227+rand()*72} 526 ${x} ${519+rand()*47}" stroke="${color}" opacity=".13" fill="none"/>`
  }
  for(const side of [-1,1]) {
    result+=`<path d="M261 414 C${261+side*28} 288 ${261+side*138} 204 ${261+side*65} 107" fill="none" stroke="#f8d890" opacity=".49" stroke-width="1.25"/>`
  }
  return result
}

export function mountTree(root:HTMLElement, demo:Commit[]) {
  let dispose=()=>{}
  const show=(source?:HistoryData)=>{
    dispose()
    dispose=display(root,source?.commits??demo,source,show)
  }
  show()
  return ()=>dispose()
}

function display(root:HTMLElement,data:Commit[],source:HistoryData|undefined,show:(source?:HistoryData)=>void) {
  let pending:AbortController|undefined
  let fileRequest:AbortController|undefined
  const repo=source?.repo??'odenirs/portfolio'
  const last=data.length-1, points=layout(data)
  let index=last, zoom=1, playing=false, timer=0
  root.innerHTML=`
    <header><strong>${icon('branch')}GitTime</strong><span class="repo">${esc(repo)}</span><small>${source?'GitHub':'Demonstração'}</small><button id="open">Abrir repositório</button></header>
    <main>
      <section><label>${source?.partial?'HISTÓRICO PARCIAL':'HISTÓRICO DO PROJETO'} · ${data.length} ${data.length===1?'COMMIT':'COMMITS'}</label><h1>Árvore do Tempo</h1>
        <div id="summary" aria-live="polite"></div>
        <button id="details">Ver commit</button>
      </section>
      <div id="canvas">
        <svg id="tree" viewBox="0 0 550 560" aria-label="Árvore de commits" role="group">
          <g id="sky" aria-hidden="true">${sky()}</g><g id="edges"></g><g id="nodes"></g>
        </svg>
        <div id="zoom">${button('plus','Aproximar')}${button('minus','Afastar')}${button('fit','Enquadrar árvore')}</div>
      </div>
    </main>
    <footer><div class="buttons">${button('prev','Anterior')}${button('play','Reproduzir')}${button('next','Próximo')}</div>
      <input type="range" min="0" max="${last}" aria-label="Posição no histórico">
      <output></output>
      <select aria-label="Velocidade"><option value=".5">0,5×</option><option selected value="1">1×</option><option value="2">2×</option><option value="4">4×</option></select>
    </footer>
    <dialog aria-labelledby="heading">${button('close','Fechar detalhes')}<article></article><button id="copy">Copiar ID</button></dialog>
    <dialog id="picker" aria-labelledby="pickTitle">
      <button id="cancel" aria-label="Fechar busca">${icon('close')}</button>
      <h2 id="pickTitle">Explorar um repositório</h2>
      <p>Veja até 16 commits recentes da linha principal e dos caminhos integrados a ela.</p>
      <form>
        <label for="url">Repositório público do GitHub</label>
        <input id="url" required placeholder="dono/projeto" spellcheck="false" autocapitalize="off" autocomplete="off">
        <div id="notice" role="status"></div>
        <button id="load" type="submit">Explorar</button>
      </form>
      <button id="demo">Usar demonstração offline</button>
    </dialog>`
  const el = <T extends Element=HTMLElement>(s:string) => root.querySelector<T>(s)!
  const slider=el<HTMLInputElement>('input'), speed=el<HTMLSelectElement>('select')
  const dialog=el<HTMLDialogElement>('dialog')
  const tree=el<SVGSVGElement>('#tree')
  const picker=el<HTMLDialogElement>('#picker')
  const field=el<HTMLInputElement>('#url')
  const notice=el('#notice')
  const load=el<HTMLButtonElement>('#load')
  const primary=(i:number)=>source?data[i].lane===0:data[i].branch==='main'
  el('#open').onclick=()=>{
    select(index)
    notice.textContent=''
    picker.showModal()
    field.focus()
  }
  el('#cancel').onclick=()=>picker.close()
  picker.onclose=()=>{pending?.abort();load.disabled=false}
  el('#demo').onclick=()=>{picker.close();show()}
  el('form').onsubmit=async event=>{
    event.preventDefault()
    if(load.disabled) return
    pending=new AbortController()
    const signal=pending.signal
    notice.textContent='Consultando o GitHub…'
    load.disabled=true
    try{
      const result=await fetchHistory(field.value,signal)
      if(signal.aborted) return
      picker.close()
      show(result)
    }catch(error){
      if(!signal.aborted) notice.textContent=error instanceof Error?error.message:'Não foi possível abrir este projeto.'
    }finally{if(!signal.aborted) load.disabled=false}
  }
  el('#edges').innerHTML=points.map(({x,y,links},i)=>links.map(p=>{
    const a=points[p], mid=(a.y+y)/2
    const color=primary(i) && primary(p)?'#58f5b5':'#68dfed'
    const path=`M${a.x} ${a.y} C${a.x} ${mid} ${x} ${mid} ${x} ${y}`
    return `<g data-to="${i}" stroke="${color}" fill="none"><path d="${path}" opacity=".12" stroke-width="10"/><path d="${path}" stroke-width="2.8"/></g>`
  }).join('')).join('')
  el('#nodes').innerHTML=points.map(({x,y,links},i)=>{
    const c=data[i]
    const tag=source?(i===0&&source.partial?'início do período':c.merge?'merge':i===last?'atual':i===0?'início':''):
      c.tag || (links.length>1?'merge':i===6?'main':i===7?c.branch:i===0?'início':'')
    const right=source?x<250:!!c.tag || c.branch!=='main'
    return `<g class="node" transform="translate(${x} ${y})" tabindex="0" role="button" aria-label="Commit ${i+1}, ${esc(c.message).replaceAll('"','&quot;')}" style="color:${c.tag?'#f8d890':primary(i)?'#58f5b5':'#68dfed'}">
    <title>${esc(c.message)}</title><circle r="${last>12?14:19}" fill="transparent"/><circle class="ring" r="15" fill="none" stroke="currentColor"/>
    <circle r="8" fill="#072221" stroke="currentColor" stroke-width="2"/><circle r="4" fill="white"/>
    <text y="5" x="${right?25:-25}" text-anchor="${right?'start':'end'}" fill="currentColor">${esc(tag)}</text></g>`
  }).join('')
  const nodes=root.querySelectorAll<SVGGElement>('.node')
  function render() {
    const c=data[index]
    nodes.forEach((node,i)=>{
      node.style.display=i>index?'none':''
      node.classList.toggle('active',index===i)
    })
    root.querySelectorAll<SVGGElement>('[data-to]').forEach(g=>g.style.display=Number(g.dataset.to)>index?'none':'')
    el('#sky').style.opacity=String(.16+.84*index/Math.max(1,last))
    const {x,y}=points[index]
    tree.setAttribute('viewBox',`${x*(1-1/zoom)} ${y*(1-1/zoom)} ${550/zoom} ${560/zoom}`)
    el('#summary').innerHTML=`<code>${esc(c.branch)} · ${esc(c.id.slice(0,7))}</code><h2>${esc(c.message.slice(0,150))}</h2><p>${esc(c.author)} · ${esc(date(c))}</p>`
    slider.value=String(index)
    slider.setAttribute('aria-valuetext',`Commit ${index+1} de ${data.length}`)
    el('output').textContent=pad(index+1)+' / '+pad(data.length)
    el<HTMLButtonElement>('#prev').disabled=index===0
    el<HTMLButtonElement>('#next').disabled=index===last
    el<HTMLButtonElement>('#play').disabled=last===0
    slider.disabled=last===0
    el('#play').innerHTML=icon(playing?'pause':'play')
    el('#play').title=playing?'Pausar':index===last?'Reproduzir do início':'Reproduzir'
    el('#play').setAttribute('aria-label',el('#play').title)
  }
  function select(pos:number,run=false){
    clearTimeout(timer)
    index=Math.max(0,Math.min(pos,last))
    playing=run && index<last
    render()
    if(playing) timer=window.setTimeout(()=>select(index+1,true),1400/Number(speed.value))
  }
  function details(c:Commit,i:number,body:string) {
    el('article').innerHTML=`<label>COMMIT ${pad(i+1)} · ${esc(c.id.slice(0,7))}</label>
      <h2 id="heading">${esc(c.message)}</h2>
      <p>${esc(c.author)} · ${esc(date(c))} · ${esc(c.branch)}</p>
      ${body}
      ${source?'<a target="_blank" rel="noopener noreferrer" href="https://github.com/'+repo+'/commit/'+c.id+'">Abrir no GitHub</a>':''}`
  }
  async function openCommit(i:number){
    select(i)
    const c=data[i]
    el('#copy').textContent='Copiar ID'
    fileRequest?.abort()
    fileRequest=new AbortController()
    const signal=fileRequest.signal
    details(c,i,'<p>Carregando arquivos…</p>')
    dialog.showModal()
    dialog.scrollTop=0
    if(source && !c.loaded){
      try{
        await fetchFiles(repo,c,signal)
        if(signal.aborted) return
      }catch(error){
        if(!signal.aborted) details(c,i,'<p>'+esc(error instanceof Error?error.message:'Falha ao consultar os arquivos.')+'</p>')
        return
      }
    }
    const total=(key:'added'|'removed')=>c.files.reduce((n,f)=>n+f[key],0)
    details(c,i,`${c.moreFiles?'<p>Lista parcial. Contagens referentes aos arquivos exibidos.</p>':''}
      <div class="file"><b>${c.files.length} ${c.files.length===1?'arquivo':'arquivos'}</b><em>+${total('added')}</em><i>−${total('removed')}</i></div>
      ${c.files.map(f=>`<div class="file"><code>${esc(f.path)}</code><em>+${f.added}</em><i>−${f.removed}</i></div>`).join('')}`)
  }
  dialog.onclose=()=>fileRequest?.abort()
  nodes.forEach((node,i)=>{
    node.addEventListener('click',()=>openCommit(i))
    node.addEventListener('keydown',event=>{
      if(event.key==='Enter'||event.key===' '){event.preventDefault();openCommit(i)}
    })
  })
  el('#details').onclick=()=>openCommit(index)
  el('#close').onclick=()=>dialog.close()
  el('#copy').onclick=async()=>{
    const id=data[index].id
    try {await navigator.clipboard.writeText(id); el('#copy').textContent='ID copiado'}
    catch {el('#copy').textContent='Selecione para copiar • '+id;el('#copy').style.userSelect='all'}
  }
  el('#play').onclick=()=>select(index===last?0:index,!playing)
  el('#prev').onclick=()=>select(index-1)
  el('#next').onclick=()=>select(index+1)
  slider.oninput=()=>select(Number(slider.value))
  speed.onchange=()=>select(index,playing)
  el('#plus').onclick=()=>{zoom=Math.min(2.5,zoom+.25); render()}
  el('#minus').onclick=()=>{zoom=Math.max(.75,zoom-.25); render()}
  el('#fit').onclick=()=>{zoom=1;render()}
  render()
  return ()=>{clearTimeout(timer);pending?.abort();fileRequest?.abort();root.replaceChildren()}
}
