// A ilustração é uma textura gerada uma vez por histórico. Os eventos do Git
// ficam em outra camada (SVG), acessível pelo teclado e independente da textura.
export type Point = {x:number,y:number}
type Strand = [Point,Point,Point,Point]

export function sequence(key:string) {
  let state=17
  for(const c of key) state=(Math.imul(state,31)+c.charCodeAt(0))>>>0
  return () => {
    state=(Math.imul(state,1664525)+1013904223)>>>0
    return state/4294967296
  }
}

function at([a,b,c,d]:Strand,t:number):Point {
  const u=1-t
  return {
    x:u*u*u*a.x+3*u*u*t*b.x+3*u*t*t*c.x+t*t*t*d.x,
    y:u*u*u*a.y+3*u*u*t*b.y+3*u*t*t*c.y+t*t*t*d.y
  }
}

export function drawCanopy(canvas:HTMLCanvasElement, key:string, spine:Point[], count:number) {
  const ctx=canvas.getContext('2d')
  if(!ctx) return
  const scale=canvas.clientWidth<600?1.4:2
  canvas.width=750*scale
  canvas.height=560*scale
  ctx.scale(scale,scale)
  ctx.translate(100,0)
  ctx.globalCompositeOperation='lighter'
  ctx.lineCap='round'
  const rand=sequence(key)
  const wobble=(n:number)=>(rand()-.5)*2*n
  const point=(x:number,y:number)=>({x,y})
  const start=spine[0]
  const mint='#39f7a5', ice='#42cdfc', lime='#a7ffd0', gold='#ffd184'
  const hue=(side:number)=>side<0?(rand()<.78?mint:lime):(rand()<.7?ice:mint)

  function mist(x:number,y:number,w:number,h:number,tint:string,alpha:number) {
    const g=ctx!.createRadialGradient(0,0,0,0,0,1)
    g.addColorStop(0,tint);g.addColorStop(.38,tint+'68');g.addColorStop(1,tint+'00')
    ctx!.save()
    ctx!.translate(x,y);ctx!.scale(w,h)
    ctx!.globalAlpha=alpha;ctx!.fillStyle=g
    ctx!.fillRect(-1,-1,2,2)
    ctx!.restore()
  }
  function mote(x:number,y:number,r:number,tint:string,alpha:number){
    ctx!.beginPath();ctx!.arc(x,y,r,0,Math.PI*2)
    ctx!.globalAlpha=alpha;ctx!.fillStyle=tint;ctx!.fill()
  }
  function light(x:number,y:number,r:number,tint:string){
    mist(x,y,8*r,8*r,tint,.36)
    mist(x,y,1.3*r,7*r,tint,.58)
    mist(x,y,5*r,.8*r,tint,.6)
    mote(x,y,.82*r,'#faffff',.95)
  }
  function draw([a,b,c,d]:Strand,tint:string,width:number,alpha:number){
    ctx!.globalAlpha=Math.min(1,alpha)
    ctx!.beginPath();ctx!.moveTo(a.x,a.y)
    ctx!.bezierCurveTo(b.x,b.y,c.x,c.y,d.x,d.y)
    ctx!.strokeStyle=tint;ctx!.lineWidth=width;ctx!.stroke()
  }
  function braid(s:Strand,tint:string,width:number,fibers:number,spread:number){
    draw(s,tint,width*5,.024);draw(s,tint,width*2,.065)
    draw(s,tint,Math.max(.3,width*.44),.36)
    for(let i=0;i<fibers;i++){
      const hair=s.map((p,k)=>{
        const amp=k===0?.16:k===3?.36:1
        return point(p.x+wobble(spread)*amp,p.y+wobble(spread)*amp)
      }) as Strand
      draw(hair,tint,.22+rand()*.64,.075+rand()*.29)
    }
  }
  // Raízes, poeira e reflexo no plano da semente.
  mist(start.x,start.y+17,282,19,mint,.10)
  mist(start.x,start.y+10,102,29,ice,.17)
  for(const side of [-1,1]){
    for(let i=0;i<18;i++){
      const dx=side*(34+rand()*230)
      const end=point(start.x+dx,550-42*Math.abs(dx)/265+wobble(11))
      const root:Strand=[start,point(start.x+side*(8+rand()*40),start.y+42+wobble(14)),
        point(start.x+dx*.58,497+wobble(31)),end]
      const color=hue(side)
      braid(root,color,1.3,5,13)
      for(let k=0;k<6;k++){
        const p=at(root,.15+.72*rand())
        const branch:Strand=[p,point(p.x+side*12,p.y+rand()*12),
          point(p.x+side*24,p.y+rand()*25),point(p.x+side*rand()*70,p.y+rand()*26)]
        draw(branch,color,rand()*.6+.23,.12+rand()*.24)
      }
    }
    for(let i=0;i<500;i++){
      const dx=side*rand()*260
      mote(start.x+dx,start.y+24+wobble(29),.18+rand()*.8,hue(side),.55*rand()*(1-Math.abs(dx)/300))
    }
  }
  // Fibras entrelaçadas no tronco. A linha principal determina a curvatura.
  const stem=[start,...spine.slice(1).filter(p=>p.y>250)]
  for(const side of [-1,1]){
    const dx=side*(24+rand()*13)
    const bend=stem[Math.floor(stem.length/2)].x
    for(let i=0;i<7;i++){
      const strand:Strand=[point(start.x+wobble(7),start.y+6),
        point(bend+dx+wobble(28),420),point(275-dx+wobble(45),342),
        point(275+side*(22+rand()*60),224+wobble(36))]
      braid(strand,hue(side),1.4,9,17)
    }
  }
  // As pontas se dividem em ramos menores. Tamanho e direção variam com a semente.
  function twig(p:Point,angle:number,length:number,depth:number,tint:string){
    const tip=point(p.x+Math.cos(angle)*length,p.y+Math.sin(angle)*length)
    const bend=wobble(.44)
    const s:Strand=[p,point(p.x+Math.cos(angle+bend)*length*.44,p.y+Math.sin(angle+bend)*length*.44),
      point(tip.x-Math.cos(angle-bend)*length*.34,tip.y-Math.sin(angle-bend)*length*.34),tip]
    draw(s,tint,.28+.22*depth,.18+rand()*.33)
    if(depth>0){
      for(const dir of [-1,1]) twig(tip,angle+dir*(.21+rand()*.57),length*(.52+rand()*.23),depth-1,tint)
      return
    }
    const r=rand()
    if(r>.95) light(tip.x,tip.y,.55+rand()*.8,tint)
    else if(r>.72) mist(tip.x,tip.y,8,8,tint,.11)
    for(let j=0;j<5;j++){
      const x=tip.x+wobble(8),y=tip.y+wobble(8)
      mote(x,y,.22+rand()*.8,rand()>.92?gold:tint,.28+rand()*.54)
    }
  }
  const tiers=Math.min(7,4+Math.floor(count/4))
  for(const side of [-1,1]){
    for(let i=0;i<tiers;i++){
      const t=i/(tiers-1)
      const color=hue(side)
      const base=point(start.x+wobble(7),start.y+4)
      const fork=point(275+side*(35+t*8)+wobble(11),348-t*142+wobble(23))
      const end=point(275+side*(225-166*t+wobble(19)),247-146*t+wobble(21))
      const stemPath:Strand=[base,point(275+side*51+wobble(35),424),
        point(275-side*25+wobble(14),fork.y+70),fork]
      const limb:Strand=[fork,point(fork.x+side*(37+rand()*32),fork.y-58),
        point(end.x-side*46,end.y+87+wobble(24)),end]
      braid(stemPath,color,2,6,16)
      braid(limb,color,2.5,13,19)
      mist(end.x,end.y,84,56,color,.08)
      for(let j=0;j<9;j++){
        const q=at(limb,.19+j*.094)
        const angle=-Math.PI/2+side*(.24+wobble(.89))
        const radius=30+rand()*37
        const dest=point(q.x+Math.cos(angle)*radius,q.y+Math.sin(angle)*radius)
        const tine:Strand=[q,point(q.x+side*24,q.y-15),point(dest.x-side*6,dest.y+18),dest]
        const shade=rand()>.3?color:hue(side)
        braid(tine,shade,1,3,10)
        twig(dest,angle,13+rand()*13,3,shade)
        if(j%2===0) twig(at(tine,.58),angle+side*.84,16,2,shade)
      }
    }
  }
  // Dois fios dourados sem marcadores, independentes das conexões do Git.
  for(const side of [-1,1]){
    const line:Strand=[point(275,357),point(275+side*38,280),
      point(275+side*128,193),point(275+side*50,105)]
    draw(line,gold,6,.035);draw(line,gold,1.1,.75)
    draw([line[0],point(275+side*62,254),point(275+side*108,165),line[3]],gold,.6,.5)
    for(let i=0;i<38;i++){
      const p=at(line,rand())
      mote(p.x+wobble(6),p.y+wobble(8),rand()*.9,gold,.66)
    }
  }
  mist(start.x,start.y,53,38,mint,.33)
  mist(start.x,start.y,184,2.1,lime,.54)
  for(let i=0;i<55;i++){
    const x=275+wobble(280),y=71+rand()*365
    light(x,y,.35+rand()*.95,rand()<.20?gold:hue(x<275?-1:1))
  }
}
