export type Change = {path:string,added:number,removed:number}
export type Commit = {
  id:string, message:string, author:string, date:string, branch:string,
  parents:string[], tag?:string, files:Change[], lane?:number, merge?:boolean,
  loaded?:boolean, moreFiles?:boolean
}
export type HistoryData = {repo:string,partial:boolean,commits:Commit[]}
type Row = {
  sha:string, parents:{sha:string}[],
  commit:{author?:{name:string,date:string},committer?:{name:string,date:string},message:string}
}
const limit=16

export function parseRepo(input:string) {
  const name=input.trim().replace(/^https:\/\/github\.com\//i,'').replace(/\/$/,'').replace(/\.git$/i,'')
  if(!/^[A-Za-z0-9][A-Za-z0-9-]{0,38}\/[A-Za-z0-9._-]{1,100}$/.test(name) || /^\.{1,2}$/.test(name.split('/')[1]))
    throw Error('Use dono/projeto ou a URL inicial do repositório no GitHub.')
  return name
}

async function request(path:string,signal:AbortSignal){
  let res:Response
  try{
    res=await fetch('https://api.github.com/repos/'+path,{
      headers:{Accept:'application/vnd.github+json'},credentials:'omit',
      signal:AbortSignal.any([signal,AbortSignal.timeout(15000)])
    })
  }catch{
    throw Error('Sem resposta do GitHub. Confira sua conexão e tente novamente.')
  }
  if(res.status===404) throw Error('Repositório ou commit indisponível. Confira se o projeto é público.')
  if(res.status===409) throw Error('O repositório está vazio ou não tem histórico disponível.')
  if(res.status===429 || (res.status===403 && res.headers.get('x-ratelimit-remaining')==='0'))
    throw Error('O limite de consultas do GitHub foi atingido. Tente mais tarde.')
  if(!res.ok) throw Error('O GitHub não permitiu a consulta (HTTP '+res.status+').')
  return res
}

// Ordenação topológica. A data, por si só, não garante que um pai preceda o filho.
export function normalize(repo:string,rows:Row[]):HistoryData {
  if(!Array.isArray(rows)||!rows.length) throw Error('Nenhum commit encontrado.')
  const sample=rows.slice(0,limit)
  const byId=new Map(sample.map(r=>[r.sha,r]))
  if(byId.size!==sample.length || sample.some(r=>!/^[a-f0-9]{40}$/i.test(r.sha)))
    throw Error('Histórico inválido.')
  let partial=rows.length>limit
  const commits:Commit[]=[]
  const done=new Set<string>(),visiting=new Set<string>()
  const lanes=new Map<string,number>()
  let nextLane=1
  // A primeira linha segue o primeiro pai. Outras linhas são visuais, não nomes de branches.
  function track(row:Row|undefined,lane:number) {
    while(row && !lanes.has(row.sha)){
      lanes.set(row.sha,lane)
      row=byId.get(row.parents[0]?.sha)
    }
  }
  track(sample[0],0)
  for(const row of sample) {
    if(!lanes.has(row.sha)) track(row,nextLane++)
    for(const p of row.parents.slice(1)) if(!lanes.has(p.sha)) track(byId.get(p.sha),nextLane++)
  }
  function visit(r:Row){
    if(done.has(r.sha)) return
    if(visiting.has(r.sha)) throw Error('Ciclo inesperado no histórico.')
    visiting.add(r.sha)
    const parents:string[]=[]
    for(const {sha} of r.parents){
      const parent=byId.get(sha)
      if(parent){visit(parent);parents.push(sha)}
      else partial=true
    }
    const lane=lanes.get(r.sha)!
    const author=r.commit.author??r.commit.committer
    commits.push({id:r.sha,parents,author:author?.name||'Autor desconhecido',
      date:author?.date?.slice(0,10)||'Sem data',lane,branch:lane?'linha '+lane:'principal',
      message:r.commit.message.split('\n')[0]||'Sem mensagem',merge:r.parents.length>1,files:[]})
    visiting.delete(r.sha)
    done.add(r.sha)
  }
  for(const row of sample.slice().reverse()) visit(row)
  return {repo,commits,partial}
}

export async function fetchHistory(name:string,signal:AbortSignal) {
  const repo=parseRepo(name)
  const res=await request(repo+'/commits?per_page='+(limit+1),signal)
  return normalize(repo,await res.json())
}

export async function fetchFiles(repo:string,c:Commit,signal:AbortSignal){
  if(c.loaded) return
  const res=await request(parseRepo(repo)+'/commits/'+c.id,signal)
  const body=await res.json()
  if(body.sha!==c.id || !Array.isArray(body.files)) throw Error('Lista de arquivos indisponível.')
  c.files=body.files.map((file:{filename:string,additions:number,deletions:number})=>({
    path:String(file.filename),added:Number(file.additions),removed:Number(file.deletions)
  }))
  c.moreFiles=Boolean(res.headers.get('link')?.includes('rel="next"'))
  c.loaded=true
}
