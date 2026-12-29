import { fetchHistory, fetchFiles, type Commit, type HistoryData } from './github.ts'
import { drawCanopy, sequence } from './canopy.ts'

export function layout(commits:Commit[]) {
  const rand=sequence(commits.map(c=>c.id).join('/'))
  const phase=rand()*Math.PI*2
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
    const offset=[122,-122,189,-189,68,-68]
    const t=i/Math.max(1,commits.length-1)
    const x = lane===0 ? 275+(16+9*t)*Math.sin(phase+8*t)*Math.sin(Math.PI*t)
      : 275+offset[(lane-1)%offset.length]+13*Math.sin(phase+8*t)
    const y = 472-403*t
    return {x,y,links}
  })
}

const esc = (s:string) => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const pad = (n:number) => String(n).padStart(2,'0')
const date = (c:Commit) => c.date.split('-').reverse().join('/')
const icons:Record<string,string> = {
  fx:'M10 3Q10 12 2 13Q10 14 10 22Q11 14 19 13Q11 12 10 3ZM19 2V8M16 5H22',
  folder:'M2 6Q2 4 4 4H9L12 7H20Q22 7 22 9V18Q22 20 20 20H4Q2 20 2 18ZM2 10H22',
  info:'M12 22a10 10 0 1 1 0-20a10 10 0 1 1 0 20M12 11V16M12 7V7.2',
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

// Poeira distante e pequenos vaga-lumes em movimento.
function sky(key:string) {
  const rand=sequence(key)
  let markup=''
  for(let i=0;i<470;i++) {
    const x=Math.round(rand()*740-95),y=Math.round(rand()*550)
    const size=i<24?1.25:rand()*.95+.15
    const tint=i%5===0?'#ffe194':i%3===0?'#87dafb':'#b1ffdf'
    const float=i<24?`class="dust" style="animation-delay:-${i*1.4}s;animation-duration:${6+i%5}s"`:''
    markup+=`<circle ${float} cx="${x}" cy="${y}" r="${size.toFixed(2)}" fill="${tint}" opacity="${.2+rand()*.6}"/>`
  }
  return markup
}

export function mountTree(root:HTMLElement, demo:Commit[]) {
  let dispose=()=>{}
  let effects=!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const show=(source?:HistoryData)=>{
    dispose()
    dispose=display(root,source?.commits??demo,source,show,effects,value=>{effects=value})
  }
  show()
  return ()=>dispose()
}

function display(root:HTMLElement,data:Commit[],source:HistoryData|undefined,show:(source?:HistoryData)=>void,effects:boolean,remember:(value:boolean)=>void) {
  let pending:AbortController|undefined
  let fileRequest:AbortController|undefined
  const repo=source?.repo??'odenirs/portfolio'
  const last=data.length-1, points=layout(data)
  const seed=data.map(c=>c.id).join('/')
  let index=last, zoom=1, playing=false, timer=0
  root.innerHTML=`
    <header><strong>${icon('branch')}GitTime</strong><span class="repo">${esc(repo)}</span><small>${source?'GitHub':'Demonstração'}</small><button id="open">${icon('folder')}Abrir repositório</button></header>
    <main>
      <section><label>${source?.partial?'HISTÓRICO PARCIAL':'HISTÓRICO DO PROJETO'} · ${data.length} ${data.length===1?'COMMIT':'COMMITS'}</label><h1>Árvore do <span>Tempo</span></h1>
        <div id="summary" aria-live="polite"></div>
        <button id="details">${icon('info')}Ver commit</button>
      </section>
      <div id="canvas">
        <div id="scene">
        <canvas id="canopy" aria-hidden="true"></canvas>
        <svg id="tree" viewBox="0 0 550 560" aria-label="Árvore de commits" role="group">
          <g id="sky" aria-hidden="true">${sky(seed)}</g><g id="edges"></g><g id="nodes"></g>
        </svg>
        </div>
        <div id="zoom">${button('fx','Efeitos visuais')}${button('plus','Aproximar')}${button('minus','Afastar')}${button('fit','Enquadrar árvore')}</div>
      </div>
    </main>
    <footer><div class="buttons">${button('prev','Anterior')}${button('play','Reproduzir')}${button('next','Próximo')}</div>
      <div id="track"><input type="range"  min="0" max="${last}" aria-label="Posição no histórico"><div class="marks" aria-hidden="true">${data.map(()=>'<span></span>').join('')}</div></div>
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
  const scene=el('#scene')
  const canopy=el<HTMLCanvasElement>('#canopy')
  const fx=el('#fx')
  const picker=el<HTMLDialogElement>('#picker')
  const field=el<HTMLInputElement>('#url')
  const notice=el('#notice')
  const load=el<HTMLButtonElement>('#load')
  const primary=(i:number)=>source?data[i].lane===0:data[i].branch==='main'
  const spine=points.filter((_,i)=>i===0||primary(i))
  if(canopy.getContext) drawCanopy(canopy,seed,spine,data.length)
  function refreshEffects(){
    root.classList.toggle('still',!effects)
    fx.setAttribute('aria-pressed',String(effects))
    fx.title=effects?'Desativar efeitos':'Ativar efeitos'
    fx.setAttribute('aria-label',fx.title)
  }
  refreshEffects()
  fx.onclick=()=>{effects=!effects;remember(effects);refreshEffects()}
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
    const a=points[p], delta=y-a.y
    const color=primary(i) && primary(p)?'#69ffc8':'#75dfff'
    const path=`M${a.x} ${a.y} C${a.x} ${a.y+delta*.46} ${x} ${y-delta*.46} ${x} ${y}`
    return `<g data-to="${i}" stroke="${color}" fill="none" stroke-linecap="round">
      <path d="${path}" stroke="#001c21" opacity=".8" stroke-width="7"/>
      <path d="${path}" opacity=".16" stroke-width="5"/>
      <path class="link" d="${path}" pathLength="100" stroke-width="2"/>
      <path class="energy" d="${path}" pathLength="100" stroke="white" stroke-width="2.6"/></g>`
  }).join('')).join('')
  el('#nodes').innerHTML=points.map(({x,y,links},i)=>{
    const c=data[i]
    const tag=source?(i===0&&source.partial?'início do período':c.merge?'merge':i===last?'atual':i===0?'início':''):
      c.tag || (links.length>1?'merge':i===6?'main':i===7?c.branch:i===0?'início':'')
    const width=tag.length*(tag.length>10?10.6:9.65)+21
    const right=source?((tag==='atual'&&x<435)||x<width+26):!!c.tag || c.branch!=='main'
    const label=tag?`<g class="tag" transform="translate(${right?19:-19-width} 0)">
      <rect y="-12" width="${width}" height="24" rx="7" fill="#051619" fill-opacity=".95" stroke="currentColor" stroke-opacity=".5"/>
      <text y="4.8" x="${width/2}" text-anchor="middle" fill="currentColor">${esc(tag)}</text></g>`:''
    return `<g class="node" transform="translate(${x} ${y})" tabindex="0" role="button" aria-label="Commit ${i+1}, ${esc(c.message).replaceAll('"','&quot;')}" style="color:${c.tag?'#ffda85':primary(i)?'#63ffbf':'#76deff'}">
    <title>${esc(c.message)}</title><circle r="${last>12?13:18}" fill="transparent"/>
    <circle class="pulse" r="12" stroke="currentColor" fill="none"/>
    <circle class="ring" r="13" fill="none" stroke="currentColor"/>
    <circle class="core" r="7.3" fill="#041619" stroke="currentColor" stroke-width="2"/>
    <circle r="3.8" fill="white"/>${label}</g>`
  }).join('')
  const nodes=root.querySelectorAll<SVGGElement>('.node')
  const edges=root.querySelectorAll<SVGGElement>('[data-to]')
  const track=el('#track')
  let previous=-1
  function render() {
    const c=data[index]
    const progression=last?index/last:1
    nodes.forEach((node,i)=>{
      node.style.display=i>index?'none':''
      node.classList.toggle('active',index===i)
      node.setAttribute('aria-pressed',String(index===i))
    })
    edges.forEach(g=>{
      const end=Number(g.dataset.to)
      g.style.display=end>index?'none':''
      g.classList.toggle('current',end===index)
    })
    const {x,y}=points[index]
    scene.style.transformOrigin=`${x/550*100}% ${y/560*100}%`
    scene.style.transform=`scale(${zoom})`
    // Com um único commit, exiba só a semente e suas raízes.
    const growth=last?progression:0
    scene.classList.toggle('reset',index===0 && previous>0)
    const duration=playing?Math.min(980,1100/Number(speed.value)):420
    scene.style.setProperty('--duration',duration+'ms')
    canopy.style.setProperty('--reveal',(growth*100)+'%')
    canopy.style.setProperty('--spread',String(.62+.38*growth))
    track.style.setProperty('--progress',(progression*100)+'%')
    if(previous!==index){
      previous=index
      el('#summary').innerHTML=`<code>${icon('branch')}${esc(c.branch)} <span>·</span> ${esc(c.id.slice(0,7))}</code><h2>${esc(c.message.slice(0,150))}</h2><p>${esc(c.author)} · ${esc(date(c))}</p>`
    }
    slider.value=String(index)
    slider.setAttribute('aria-valuetext',`Commit ${index+1} de ${data.length}`)
    el('output').textContent=pad(index+1)+' / '+pad(data.length)
    el<HTMLButtonElement>('#prev').disabled=index===0
    el<HTMLButtonElement>('#next').disabled=index===last
    el<HTMLButtonElement>('#play').disabled=last===0
    slider.disabled=last===0
    el<HTMLButtonElement>('#plus').disabled=zoom>=2.5
    el<HTMLButtonElement>('#minus').disabled=zoom<=.75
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
