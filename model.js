// Universal module: open index.html directly, or require the same code in Node.
(function(root){
'use strict'
function random(seed){
  let n=2166136261
  for(const c of String(seed)) n=Math.imul(n^c.codePointAt(0),16777619)
  return ()=>{
    n=(n+0x6D2B79F5)|0
    let t=Math.imul(n^(n>>>15),1|n)
    t^=t+Math.imul(t^(t>>>7),61|t)
    return ((t^(t>>>14))>>>0)/4294967296
  }
}
function generate(seed){
  const rand=random(seed), N=216, size=N*N, h=new Int16Array(size), river=new Uint8Array(size)
  const dist=new Float32Array(size), roads=new Uint8Array(size), blocks=[], buildings=[], trees=[], bridges=[]
  const phase=(rand()-.5)*1.2, amp=14+rand()*6, freq=18+rand()*5
  const axis=y=>108+amp*Math.sin((y-108)/freq+phase)+5*Math.sin((y-108)/10-phase)
  const offset=rand()*30, half=y=>6.9+1.4*Math.sin(y/10+offset)+.85*Math.cos(y/5)
  const p=Array.from({length:6},()=>rand()*7)
  // All elevations and barrier heights are integer centimetres.
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const i=x+y*N, d=dist[i]=Math.abs(x+.5-axis(y+.5))-half(y)-rand()*.68
    if(d<0){ river[i]=1; h[i]=-100; continue }
    const relief=70*Math.sin(x/12+p[0])*Math.cos(y/16+p[1])+36*Math.sin((x+y)/6+p[2])
      +26*Math.cos(y/4+p[3])+32*Math.sin(x/6+p[4])+12*rand()
    const valley=54*Math.sin(y/24+p[5])
    h[i]=Math.round(Math.max(42,135+6*d+(relief+valley)*Math.min(1,(d+5)/13)
      +Math.max(0,Math.hypot(x-108,y-108)-76)*10))
  }
  function streets(){
    const lines=[2]
    while(lines.at(-1)<N-16)lines.push(lines.at(-1)+11+Math.floor(rand()*6))
    return lines
  }
  let X=streets(),Y=streets()
  const id=(x,y)=>y*N+x
  for(let x of X)for(let y=0;y<N;y++)if(dist[id(x,y)]>1)roads[id(x,y)]|=1
  for(let y of Y)for(let x=0;x<N;x++)if(dist[id(x,y)]>1)roads[id(x,y)]|=2
  for(let target of [28,65,101,147,186]){
    const y=Y.reduce((a,b)=>Math.abs(b-target)<Math.abs(a-target)?b:a)
    let l=Math.floor(axis(y)),r=l
    while(dist[id(l,y)]<4)l--
    while(dist[id(r,y)]<4)r++
    bridges.push({x:l,y:y+.5,end:r+1,large:target===101||target===186})
  }
  const occupied=new Uint8Array(size)
  for(let x of X.slice(0,-1))for(let y of Y.slice(0,-1)){
    const w=X[X.indexOf(x)+1]-x, d=Y[Y.indexOf(y)+1]-y
    const center=Math.hypot(x+w/2-108,y+d/2-108)
    const park=rand()<.115||center>94+rand()*18, style=rand()
    blocks.push({x,y,w,d,park,style})
    if(park)continue
    const dense=style<.48, cols=dense?3:2, rows=dense?3:2
    const sx=(w-2.3)/cols,sy=(d-2.3)/rows
    const district=Math.max(0,1-Math.min(Math.hypot(x-126,y-82),Math.hypot(x-78,y-115),Math.hypot(x-155,y-145))/28)
    for(let a=0;a<cols;a++)for(let b=0;b<rows;b++){
      const bx=x+1.65+(a+.5)*sx,by=y+1.65+(b+.5)*sy, i=id(Math.floor(bx),Math.floor(by))
      const bw=sx*(.59+rand()*.32),bd=sy*(.58+rand()*.32)
      if(dist[i]<Math.max(bw,bd)*.73+.65||rand()<.12)continue
      let floors=1+Math.floor(rand()*(dense?3:5)+district*(dense?4:15)*rand())
      if(!dense&&style>.77)floors+=Math.floor(rand()*5)
      const type=rand(), people=Math.max(1,Math.round(bw*bd*100*floors*(.008+rand()*.011)))
      buildings.push({x:bx,y:by,w:bw,d:bd,i,floors,people,type,seed:Math.floor(rand()*1e7)})
      for(let j=Math.floor(bx-bw/2);j<=bx+bw/2;j++)
        for(let k=Math.floor(by-bd/2);k<=by+bd/2;k++)occupied[id(j,k)]=1
    }
  }
  for(let y=1;y<N-1;y++)for(let x=1;x<N-1;x++){
    const i=id(x,y)
    if(occupied[i]||river[i]||roads[i]||rand()>.235)continue
    if(bridges.some(b=>Math.abs(y+.5-b.y)<1.8&&x>b.x-2&&x<b.end+2))continue
    trees.push({x:x+.5,y:y+.5,i,style:rand(),s:.55+rand()*.88})
  }
  const centers=new Uint8Array(size)
  for(const b of buildings)centers[b.i]=1
  return {N,h,river,centers,dist,roads,blocks,buildings,trees,bridges,axis,seed}
}
// Multi-source four-neighbour flood fill. The river is a prescribed boundary.
function flood({N,h,river,buildings=[]},cm,walls){
  const wet=new Uint8Array(h.length), queue=new Int32Array(h.length)
  let head=0,tail=0
  for(let i=0;i<h.length;i++)if(river[i]){wet[i]=1;queue[tail++]=i}
  const sourceCount=tail
  function visit(i){
    if(!wet[i]&&h[i]+(walls?.[i]||0)<cm){wet[i]=1;queue[tail++]=i}
  }
  while(head<tail){
    const i=queue[head++]
    if(i%N)visit(i-1)
    if(i%N!==N-1)visit(i+1)
    if(i>=N)visit(i-N)
    if(i<h.length-N)visit(i+N)
  }
  let count=0, people=0
  for(const b of buildings)if(wet[b.i]){count++;people+=b.people}
  return {wet,cells:tail-sourceCount,count,people}
}
function line(city,walls,a,b,height){
  // Rasterise a continuous stroke, including both endpoints.
  const steps=Math.max(1,Math.abs(b.x-a.x),Math.abs(b.y-a.y))
  for(let t=0;t<=steps;t++){
    let x=Math.round(a.x+(b.x-a.x)*t/steps),y=Math.round(a.y+(b.y-a.y)*t/steps)
    if(x<0||x>=city.N||y<0||y>=city.N)continue
    const i=y*city.N+x
    if(!city.river[i]&&!city.centers?.[i])walls[i]=Math.max(walls[i],height)
  }
}
function protectBank(city,walls){
  const {N,river,axis}=city
  for(let y=0;y<N;y++)for(let x=Math.ceil(axis(y));x<N;x++){
    const i=x+y*N
    if(!river[i]&&!city.centers[i]&&(river[i-1]||river[i+1]||river[i-N]||river[i+N]))
      walls[i]=Math.max(walls[i],300)
  }
}
const api={random,generate,flood,line,protectBank}
if(typeof module==='object')module.exports=api
else root.Model=api
})(globalThis)
