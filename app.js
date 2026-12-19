'use strict'
const icons={
  waves:'M2 6q2.5-3 5 0t5 0 5 0 5 0 M2 12q2.5-3 5 0t5 0 5 0 5 0 M2 18q2.5-3 5 0t5 0 5 0 5 0',
  dice:'M8 3Q9 1 11 2L21 7Q23 8 22 10L17 21Q16 23 14 22L3 17Q1 16 2 14ZM10 7h.3M12 12h.3M14 17h.3',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9 9a3 3 0 1 1 4 2.8q-1 .4-1 2.2M12 17h.1',
  link:'M9 15l6-6M10 6l2.5-2.5a5.66 5.66 0 0 1 8 8L18 14M14 18l-2.5 2.5a5.66 5.66 0 0 1-8-8L6 10',
  city:'M2 21h20M4 21V8h6V3h8v9h3v9M10 8v13M14 7h.6M14 11h.6M14 15h.6M7 12v.1M7 16v.1',
  users:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M17 4a3.5 3.5 0 0 1 0 7M18 15q4 1 4 5',
  compare:'M3 5v14h6V5ZM15 5v14h6V5ZM12 2v20',
  arrow:'M9 6l6 6-6 6',plus:'M4 12h16M12 4v16',minus:'M4 12h16',
  target:'M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0M12 2v4M12 18v4M2 12h4M18 12h4M13 12a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
  layers:'M2 7l10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5',
  hand:'M6 13V6a1.8 1.8 0 0 1 3.6 0v5-7.5a1.8 1.8 0 0 1 3.6 0V11 5a1.8 1.8 0 0 1 3.6 0v7-4a1.8 1.8 0 0 1 3.6 0v7q0 7-7 7h-1q-4 0-6-3l-4-6a1.8 1.8 0 0 1 2.8-2Z',
  wall:'M2 4h20v16H2ZM2 9h20M2 15h20M8 4v5M17 4v5M12 9v6M8 15v5M17 15v5',
  bag:'M8 3q4 2 8 0l-2 5q13 13 1 13H9Q-3 21 10 8ZM8 8h8M10 13l-1 2',
  undo:'M9 5l-6 6 6 6M4 11h10q7 0 7 8',
  trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7',
  reset:'M3 4v6h6M3.5 10a9 9 0 1 1 1 7',close:'M5 5l14 14M5 19L19 5',
  play:'M6 4Q6 2 8 3L21 11Q22 12 21 13L8 21Q6 22 6 20Z',
  pause:'M6 4h4v16H6zM14 4h4v16h-4z'
}
const $=q=>document.querySelector(q)
function icon(name){
  return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="'+(['play','pause'].includes(name)?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[name]+'"/></svg>'
}
for(let i of document.querySelectorAll('[data-i]'))i.innerHTML=icon(i.dataset.i)
for(let i=0;i<=8;i++)$('#ticks').insertAdjacentHTML('beforeend','<span>'+i+'</span>')
const map=$('#map'),view=makeView(map),range=$('#range'),tools=document.querySelectorAll('[data-mode]')
let city,walls,historyStack=[],level=220,baseline,result,mode=0,hover,stroke,frame,timer,terrain=false
let speed=1,playing=false,progress=0,last,playFrame
const fmt=n=>n.toLocaleString('en-US'),area=n=>n>0&&n<50?'<0.005':(n/10000).toFixed(2)
function toast(s){
  clearTimeout(timer);$('#toast').textContent=s;$('#toast').hidden=false
  timer=setTimeout(()=>$('#toast').hidden=true,2600)
}
function draw(){
  if(!frame)frame=requestAnimationFrame(()=>{
    frame=0;view.render(result,level,walls,mode,hover)
  })
}
function update(recalculate=true){
  if(recalculate)baseline=Model.flood(city,level)
  const protectedCity=walls.some(Boolean)
  result=protectedCity?Model.flood(city,level,walls):baseline
  $('#area').textContent=area(result.cells)
  $('#count').textContent=fmt(result.count)
  $('#people').textContent=fmt(result.people)
  $('#undo').disabled=!historyStack.length&&!stroke?.before
  $('#clear').disabled=protectedCity===false
  $('#demo').hidden=protectedCity
  if(!$('#delta').hidden){
    $('tbody').innerHTML=[['面积 km²','cells',n=>(n/10000).toFixed(4)],['建筑 栋','count',fmt],['人口估算','people',fmt]].map(([name,k,f])=>
      '<tr><td>'+name+'</td><td>'+f(baseline[k])+'</td><td>'+f(result[k])+'</td><td>'+f(baseline[k]-result[k])+'</td></tr>').join('')
    $('#note').textContent=!protectedCity?'可手动画线布防，或试用示例。':result.cells===baseline.cells?'当前水位下无减灾效果，请检查绕流或越顶。':'同一水位下计算，面积差值按格数换算。'
  }
  draw()
}
function water(value){
  level=value;range.value=value;range.style.setProperty('--pct',value/8+'%')
  $('output').textContent=(value/100).toFixed(2)
  range.setAttribute('aria-valuetext',(value/100).toFixed(2)+' 米')
  update()
}
function seed(value){
  progress=0;stop();stroke=null;hover=null
  city=Model.generate(value);walls=new Uint16Array(city.h.length);historyStack=[]
  $('#code').textContent=value;view.setCity(city)
  let url=new URL(location.href)
  url.searchParams.set('seed',value)
  try{history.replaceState(null,'',url)}catch{}
  water(220)
}
$('#seed').onclick=()=>{$('#seedInput').value=city.seed;$('#edit').showModal();$('#seedInput').select()}
$('#seedForm').onsubmit=e=>{
  e.preventDefault()
  const s=$('#seedInput').value.trim()
  if(s){$('#edit').close();if(s!==city.seed)seed(s)}
}
$('#cancel').onclick=()=>$('#edit').close()
$('#random').onclick=()=>{
  if(walls.some(Boolean)&&!confirm('切换城市会清空防护，继续吗？'))return
  seed(String(1000+Math.floor(Math.random()*9000)))
}
$('#help').onclick=()=>$('#info').showModal()
$('#share').onclick=async()=>{
  const url=new URL(location.href);url.searchParams.set('seed',city.seed)
  try{await navigator.clipboard.writeText(url.href);toast('已复制城市链接，仅包含种子')}
  catch{prompt('复制城市链接（仅包含种子）',url.href)}
}
$('#compare').onclick=()=>{
  const d=$('#delta');d.hidden=!d.hidden
  $('#compare').setAttribute('aria-expanded',!d.hidden);update(false)
}
function select(m){
  mode=m;hover=null;stroke=null;map.classList.toggle('draw',!!mode)
  for(let b of tools)b.setAttribute('aria-pressed',Number(b.dataset.mode)===mode)
  $('#hint').hidden=!mode
  $('#hint').textContent=(m===300?'堤坝 +3 m':'沙袋 +1 m')+' · 在陆地上划线，两端接高地'
  draw()
}
for(let b of tools)b.onclick=()=>select(+b.dataset.mode)
function savePlan(plan){
  historyStack.push(plan)
  if(historyStack.length>80)historyStack.shift()
}
$('#demo').onclick=()=>{
  savePlan(walls.slice());Model.protectBank(city,walls);select(0);update(false)
}
$('#clear').onclick=()=>{savePlan(walls.slice());walls.fill(0);update(false)}
$('#undo').onclick=()=>{
  if(historyStack.length)walls=historyStack.pop()
  update(false)
}
$('#home').onclick=()=>{view.reset();draw()}
$('#plus').onclick=()=>{view.magnify(1.25);draw()}
$('#minus').onclick=()=>{view.magnify(.8);draw()}
$('#layers').onclick=()=>{
  terrain=view.toggle();$('#layers').setAttribute('aria-pressed',terrain)
  $('#elev').hidden=!terrain;$('#key').hidden=terrain;draw()
}
const pointers=new Map()
function pos(e){const r=map.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
function paint(pt){
  let p=view.point(...pt)
  Model.line(city,walls,stroke.previous||p,p,mode)
  hover=stroke.previous=p;update(false)
}
function commit(){
  if(stroke?.before&&walls.some((v,i)=>v!==stroke.before[i])){
    savePlan(stroke.before)
  }
  stroke=null;$('#undo').disabled=!historyStack.length
}
map.onpointerdown=e=>{
  if(e.button!==0)return
  map.setPointerCapture(e.pointerId)
  const pt=pos(e);pointers.set(e.pointerId,pt)
  if(pointers.size===1){
    stroke={start:pt,moved:false,before:mode?walls.slice():null}
    if(mode)paint(pt)
  }else{
    if(stroke?.before){walls=stroke.before;stroke=null;update(false)}
    stroke=null
  }
}
map.onpointermove=e=>{
  let pt=pos(e),prev=pointers.get(e.pointerId)
  if(!prev){
    if(mode){hover=view.point(...pt);draw()}
    return
  }
  pointers.set(e.pointerId,pt)
  if(pointers.size===2){
    let other=[...pointers.values()].find(p=>p!==pt)
    view.magnify(gap(pt,other)/Math.max(1,gap(prev,other)),(other[0]+pt[0])/2,(other[1]+pt[1])/2)
    view.pan((pt[0]-prev[0])/2,(pt[1]-prev[1])/2);draw()
  }else if(stroke){
    if(gap(stroke.start,pt)>4)stroke.moved=true
    if(mode)paint(pt)
    else{view.pan(pt[0]-prev[0],pt[1]-prev[1]);draw()}
  }
}
map.onpointerup=e=>{
  if(stroke){
    const pt=pos(e),{x,y}=view.point(...pt),i=x+y*city.N
    const inside=x>=0&&y>=0&&x<city.N&&y<city.N
    if(mode){
      paint(pt)
      if(!stroke.moved&&city.river[i])toast('河道是水源，请沿岸布防')
      if(!stroke.moved&&city.centers[i])toast('建筑中心不可布防，请沿外围划线')
    }else if(!stroke.moved&&inside){
      const depth=(level-city.h[i]-walls[i])/100
      toast(city.river[i]?'常年河道 · 洪水源':('高程 '+(city.h[i]/100).toFixed(2)+' m'+(walls[i]?' · 防护 +'+walls[i]/100+' m':'')+' · '+(result.wet[i]?'水深 '+depth.toFixed(2)+' m':'未淹没')))
    }
    commit()
  }
  pointers.delete(e.pointerId)
}
map.onpointercancel=e=>{commit();pointers.delete(e.pointerId)}
map.onpointerleave=()=>{hover=null;draw()}
map.addEventListener('wheel',e=>{e.preventDefault();view.magnify(Math.exp(-e.deltaY*.0014),...pos(e));draw()},{passive:false})
window.addEventListener('resize',()=>{view.resize();draw()})
function stop(){
  playing=false;cancelAnimationFrame(playFrame)
  $('#play i').innerHTML=icon('play');$('#play span').textContent=progress?'继续播放':'播放洪峰'
}
function tick(t){
  progress+=Math.min(200,Math.max(0,t-last))*speed/24000;last=t
  const phase=Math.min(progress,1)
  const v=80+Math.round(128*Math.sin(Math.PI*phase)**2)*5
  if(level!==v)water(v)
  if(progress>=1){progress=0;stop();return}
  playFrame=requestAnimationFrame(tick)
}
$('#play').onclick=()=>{
  if(playing){stop();return}
  playing=true;last=performance.now()
  $('#play i').innerHTML=icon('pause');$('#play span').textContent='暂停播放'
  playFrame=requestAnimationFrame(tick)
}
$('#speed').onclick=()=>{speed=speed===4?1:speed*2;$('#speed').textContent=speed+'×'}
$('#reset').onclick=()=>{progress=0;stop();water(220)}
range.oninput=()=>{progress=0;stop();water(+range.value)}
seed(new URLSearchParams(location.search).get('seed')?.trim().slice(0,32)||'2048')
