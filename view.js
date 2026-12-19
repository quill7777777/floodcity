'use strict'
function makeView(canvas){
  const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true}), base=document.createElement('canvas')
  let bx,by,pad,margin=0
  let c,city,W,H,dpr,scale=1,zoom=1,fx=0,fy=0,dirty=true,objects,terrain=false
  const cache=new Map(), pixels=document.createElement('canvas')
  function project(x,y,z=0){return [(x-y)*10,(x+y)*5-z]}
  const fill=(color,points,stroke,width=1)=>{
    c.beginPath()
    for(const p of points)c.lineTo(...p)
    c.closePath();c.fillStyle=color;c.fill()
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
  }
  function path(color,width,...points){
    c.beginPath()
    for(let p of points)c.lineTo(...p)
    c.strokeStyle=color;c.lineWidth=width;c.stroke()
  }
  function rect(color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h)}
  function glow(x,y,r,color){
    let g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,color);g.addColorStop(1,'transparent')
    rect(g,x-r,y-r,r*2,r*2)
  }
  function flat(x,y,w,d,z,color,edge){
    fill(color,[project(x,y,z),project(x+w,y,z),project(x+w,y+d,z),project(x,y+d,z)],edge,.85)
  }
  function box(x,y,w,d,z,h,colors,edge){
    let p=project(x,y+d,z),q=project(x+w,y+d,z),r=project(x+w,y,z)
    const up=([x,y])=>[x,y-h]
    fill(colors[0],[p,q,up(q),up(p)])
    fill(colors[1],[q,r,up(r),up(q)])
    flat(x,y,w,d,z+h,colors[2],edge)
  }
  const palettes=[
    ['#536892','#283e65','#98b1ce'],['#3d567b','#213356','#7792aa'],
    ['#685f83','#353959','#ac9eb1'],['#637698','#394868','#bcc7d5'],
    ['#355b76','#1e344f','#7aa3b8'],['#495883','#282e53','#8d90b4']]
  function building(o,wet){
    let {w,d,floors:f,type,seed}=o
    const rand=Model.random(seed), x=-w/2,y=-d/2,h=f*5.8+3
    const colors=wet?['#c65453','#833b51','#ff8b70']:palettes[Math.floor(type*palettes.length)]
    const edge=wet?'#ffb091':'#c8e6ff99'
    box(x-.09,y-.09,w+.18,d+.18,0,2,wet?['#773049','#512940','#a74850']:['#1c304e','#12213b','#33405d'])
    box(x,y,w,d,2,h-2,colors,edge)
    for(let side=0;side<2;side++){
      c.save()
      let [u,v]=project(side?w/2:x,d/2)
      c.transform(1,side?-.5:.5,0,1,u,v)
      let width=(side?d:w)*10,n=Math.floor(width/(f>6?4.1:5.8)),step=(width-3)/n
      const glass=f>5&&type<.55
      if(glass)rect(wet?'#522b4166':'#0e244670',1,-h+1,width-2,h-4)
      for(let j=0;j<f;j++){
        const by=-h+2+j*5.8
        if(glass||type>.7)rect(wet?'#57293a55':'#0d214c88',.4,by,width-.8,3.5)
        for(let k=0;k<n;k++){
          const a=rand(),wx=2+k*step,ww=step*(glass?.76:.61)
          const lit=!wet&&a<(f>7?.45:.52)
          let col=lit?(a<.14?'#fff3ac':a<.32?'#ffbf68':type<.4?'#8ddcfe':'#ff9957'):
            wet?(side?'#56273e':'#8d3846'):(side?'#11233f':'#243756')
          rect(col,wx,by,ww,glass?3.6:2.9)
          if(lit&&a<.22)rect('#ffd57827',wx-1,by-1,ww+2,4.9)
        }
      }
      if(f>=6)for(let k=0;k<width;k+=width/3)rect('#d7e7ff44',k,-h,1.1,h-2)
      rect(side?'#02091c38':'#eefaff36',0,-h,width,1.5)
      c.restore()
    }
    if(f<=3&&type<.5){
      const a=project(x,y,h),b=project(w/2,y,h),e=project(w/2,d/2,h)
      const u=project(x,0,h+6),v=project(w/2,0,h+6)
      fill(wet?'#ffa080':'#7692b7',[project(x,d/2,h),e,v,u])
      fill(wet?'#dc6558':'#425577',[a,b,v,u])
      fill(colors[1],[b,v,e])
      path(edge,1,u,v)
    }else{
      flat(x+.18,y+.18,w-.36,d-.36,h,wet?'#df6a5c':'#24345244')
      box(x+.38,y+.4,w*.4,d*.41,h,f>6?6:3,colors,edge)
      if(w>3)box(.27,0,.73,.68,h,2,colors,edge)
      if(f>9||rand()<.105){
        let [u,v]=project(x+.57,y+.67,h+5)
        path('#20344a',1.7,[u,v],[u,v-14]);path('#c2cde0',.7,[u-.5,v],[u-.5,v-14])
        if(!wet){glow(u,v-14,6,'#ff452caa');rect('#ff5a42',u-1.1,v-15,2.2,2)}
      }
    }
  }
  function tree(o){
    c.scale(o.s,o.s)
    const leaf=o.style<.35?['#114150','#0a293d','#247064']:o.style<.79?['#18455a','#102e43','#2c6372']:['#225664','#103c4e','#468379']
    rect('#182638',-.75,-8,1.5,8)
    if(o.style<.3){
      for(let i=0;i<2;i++){
        const y=-4-i*5,r=6-i*2
        fill(leaf[0],[[-r,y],[0,y+3],[0,y-11]])
        fill(leaf[1],[[r,y],[0,y+3],[0,y-11]])
        path(leaf[2],.8,[-r,y],[0,y-11])
      }
    }else{
      box(-.34,-.34,.68,.68,3,6,leaf)
      box(-.23,-.24,.46,.48,9,2.4,leaf)
    }
  }
  function bridge(o){
    const length=o.end-o.x, high=o.large
    const p=(x,y,z)=>project(x,y,z)
    for(let t=2;t<length-1;t+=4)box(t,-.56,.55,1.12,0,8,['#435576','#273d5b','#5e7292'])
    box(0,-.94,length,1.88,5,4,['#8593ac','#4a536c','#2e4058'])
    for(let i=.2;i<length;i+=.94)path('#ffcd84',1,p(i,0,9),p(i+.47,0,9))
    for(let y of [-.94,.94]){
      path('#ece3bc',1.8,p(0,y,10),p(length,y,10))
      for(let i=.35;i<length;i+=1.6){
        const [x,v]=p(i,y,15)
        path('#a1a9b9',1,[x,v],[x,v+5]);glow(x,v,9,'#ffb33dcc');rect('#ffedac',x-1.1,v-1.1,2.2,2.2)
      }
      if(!high)continue
      const a=length*.24,b=length-a
      for(let x of [a,b]){
        box(x-.22,y-.2,.44,.4,0,52,['#ffe2a4','#ba7652','#fff8d4'])
        if(y>0)box(x-.22,-.88,.44,1.76,44,4,['#febf75','#b67b55','#fff1c5'])
        glow(...p(x,y,52),8,'#ff9648aa')
      }
      for(let [l,r,up,down] of [[0,a,12,50],[a,b,50,50],[b,length,50,12]]){
        let points=[]
        for(let i=0;i<=20;i++){
          const t=i/20,x=l+t*(r-l),z=up+(down-up)*t-t*(1-t)*(up===down?122:72)
          points.push(p(x,y,z))
          if(i%2===0)path('#f9ce9899',.8,p(x,y,z),p(x,y,10))
        }
        path('#ffc273',1.6,...points)
      }
    }
  }
  function sprite(o,wet){
    const key=o.kind==='tree'?'t'+Math.floor(o.style*20)+':'+Math.floor(o.s*6):o.id*2+Number(wet)
    let s=cache.get(key)
    if(!s){
      const cv=document.createElement('canvas')
      const r=o.kind==='tree'?12:Math.ceil((o.w+o.d)*5+3),t=o.kind==='tree'?33:Math.ceil(r*.5+o.floors*5.8+32)
      cv.width=r*4;cv.height=(t+r)*2
      const old=c;c=cv.getContext('2d',{willReadFrequently:true});c.setTransform(2,0,0,2,r*2,t*2)
      if(o.kind==='tree')tree(o)
      else building(o,wet)
      c=old
      s={cv,r,t};cache.set(key,s)
    }
    c.drawImage(s.cv,o.u-s.r,o.v-s.t,s.r*2,s.t+s.r)
  }
  function setCity(m){
    city=m;cache.clear()
    objects=[]
    for(let [list,kind] of [[m.buildings,'building'],[m.trees,'tree'],[m.bridges,'bridge']]){
      for(const o of list){
        const [u,v]=project(o.x,o.y)
        objects.push({...o,u,v,kind,id:objects.length,depth:v+(kind==='bridge'?45:kind==='building'?(o.w+o.d)*1.55:0)})
      }
    }
    objects.sort((a,b)=>a.depth-b.depth)
    reset()
  }
  function reset(){fx=0;fy=1065;zoom=1;resize()}
  function resize(){
    W=canvas.clientWidth;H=canvas.clientHeight;dpr=Math.min(2,devicePixelRatio)
    scale=zoom*Math.max(.55,Math.min(1.35,Math.max(W/1370,H/(W<741?1100:810))))
    pad=Math.round(180*dpr)
    canvas.width=W*dpr;canvas.height=H*dpr
    base.width=canvas.width+2*pad;base.height=canvas.height+2*pad;dirty=true
  }
  function transform(context){
    c=context
    c.setTransform(dpr*scale,0,0,dpr*scale,(W/2-fx*scale)*dpr,(H/2-fy*scale)*dpr)
  }
  function visible(u,v,r=95){return Math.abs(u-fx)<W/scale/2+r+margin&&Math.abs(v-fy)<H/scale/2+r+margin}
  function ground(){
    transform(base.getContext('2d',{willReadFrequently:true}))
    margin=pad/dpr/scale;bx=fx;by=fy;c.translate(margin,margin)
    const {N,river,h,roads,dist}=city
    const rand=Model.random(city.seed)
    rect('#101d30',-5000,-5000,10000,10000)
    const ramp=['#275062','#2e5b65','#346c69','#547769','#88815e','#a68b68','#b5947e','#d5bda3','#eee3cb']
    flat(0,0,N,N,0,'#244156')
    for(let b of city.blocks)flat(b.x+.5,b.y+.5,b.w,b.d,0,b.park?'#174451':b.style>.52?'#354963':'#34435d','#50647d')
    for(let i=0;i<h.length;i++){
      const x=i%N,y=Math.floor(i/N),[u,v]=project(x,y),t=rand()
      if(!visible(u,v,20))continue
      if(terrain){flat(x,y,1,1,0,ramp[Math.min(8,Math.floor(h[i]/100))]||'#19385b');continue}
      if(dist[i]<=1.6)flat(x,y,1,1,0,t<.5?'#467581':'#385e68')
      else if(t<.38)flat(x,y,1,1,0,t<.2?'#08142c13':'#9bdbef0b')
    }
    for(let pass=0;pass<2;pass++)for(let i=0;i<h.length;i++){
      if(!roads[i])continue
      const x=i%N,y=Math.floor(i/N),[u,v]=project(x,y)
      let t=rand()
      if(!visible(u,v,24))continue
      for(let mask of [1,2])if(roads[i]&mask){
        let ax=mask===1?0:1,ay=1-ax
        if(!pass)flat(x+.5-ax*.57-ay*.73,y+.5-ay*.57-ax*.73,ax*1.14+ay*1.46,ay*1.14+ax*1.46,0,'#63718a')
        else{
          flat(x+.5-ax*.56-ay*.58,y+.5-ay*.56-ax*.58,1.15,1.15,0,'#18263e')
          path('#cbb89088',.82,project(x+.5,y+.5),project(x+.5+ax*.45,y+.5+ay*.45))
          if((x+y)%5===0){
            const [px,py]=project(x+.5+ay*.64,y+.5+ax*.64,4)
            path('#10182f',1,[px,py],[px,py+5]);glow(px,py,13,'#ffb44ba6');rect('#ffda84',px-1.1,py-1,2.2,2)
          }
          if(t<.086){
            const off=t<.04?.23:-.23,px=x+.34+off*ay,py=y+.34+off*ax
            box(px,py,.23+ax*.36,.23+ay*.36,0,1.7,['#4e6889','#223a56',t<.025?'#dd7752':'#93a5bd'])
            glow(...project(px,py,1),4,t<.04?'#ffe1a9':'#ff432c')
          }
        }
      }
    }
    for(let o of objects)if(visible(o.u,o.v)&&o.kind!=='bridge'){
      const len=o.floors?o.floors*.58:1.1,w=(o.w||.92)/2,d=(o.d||.85)/2
      fill('#09112c66',[[w,-d],[w,d],[-w,d],[-w-len,d-len*.16],[-w-len,-d-len*.16],[w-len,-d-len*.16]].map(([a,b])=>project(o.x+a,o.y+b)))
    }
    margin=0;dirty=false
  }
  function render(result,level,walls,brush,hover){
    if(dirty||Math.max(Math.abs(fx-bx),Math.abs(fy-by))*scale*dpr>=pad)ground()
    ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(base,Math.round((bx-fx)*scale*dpr)-pad,Math.round((by-fy)*scale*dpr)-pad)
    transform(ctx)
    const {N,river,h,dist}=city,{wet}=result
    // A nearest-neighbour texture prevents seams between contiguous wet cells.
    if(pixels.width!==N)pixels.width=pixels.height=N
    const pc=pixels.getContext('2d',{willReadFrequently:true}), layer=pc.createImageData(N,N)
    for(let i=0;i<wet.length;i++)if(wet[i]){
      const x=i%N,y=Math.floor(i/N),a=i*4
      const sparkle=(Math.sin(x*164+y*39)*.5+.5)*12+Math.sin(y*.42+x*.73)*4
      let t=river[i]?Math.min(1,-dist[i]/7):Math.min(1,(level-h[i])/250)
      layer.data[a]=river[i]?19:55-35*t
      layer.data[a+1]=(river[i]?135-55*t:201-54*t)+sparkle
      layer.data[a+2]=(river[i]?187-43*t:225-19*t)+sparkle
      layer.data[a+3]=river[i]?255:165+54*t
    }
    pc.putImageData(layer,0,0)
    c.save();c.transform(10,5,-10,5,0,0);c.imageSmoothingEnabled=false;c.drawImage(pixels,0,0);c.restore()
    for(let i=0;i<wet.length;i++)if(wet[i]){
      const x=i%N,y=Math.floor(i/N),[u,v]=project(x,y)
      if(!visible(u,v,20))continue
      const t=Math.abs(Math.sin(i*173.378)*997)%1
      if(t<.28)rect(t<.045?'#b4faff9c':'#8ee6ff55',u-5+10*t,v+3+t*18,2+t*22,.65+t*1.6)
      for(let [j,a,b] of [[i+1,[10,5],[0,10]],[i-1,[-10,5],[0,0]],[i+N,[-10,5],[0,10]],[i-N,[10,5],[0,0]]]){
        if(!wet[j]||(river[i]&&!river[j]))
          path(!wet[j]?'#94fcffc9':'#59cdf5ad',!wet[j]?1.35:.98,[u+a[0],v+a[1]],[u+b[0],v+b[1]])
      }
    }
    if(terrain||brush)c.globalAlpha=terrain?.24:.49
    for(let o of objects){
      if(!visible(o.u,o.v,o.kind==='bridge'?370:o.kind==='tree'?30:165))continue
      if(o.kind==='bridge'){
        c.save();c.translate(o.u,o.v);bridge(o);c.restore()
      }else if(o.kind!=='tree'||!wet[o.i]){
        if(o.kind==='building'&&wet[o.i]){
          const [u,v]=project(o.x,o.y)
          fill('#2d3f6880',[[u-9*o.d,v+2],[u+9*o.w,v+1],[u+4,v+9*o.w],[u-7,v+9*o.w]])
        }
        sprite(o,!!wet[o.i])
      }
    }
    c.globalAlpha=1
    for(let i=0;i<walls.length;i++)if(walls[i]){
      const x=i%N,y=Math.floor(i/N)
      const tall=walls[i]>100
      box(x,y,1,1,0,tall?7:4,wet[i]?['#3e6b84','#416180','#5bb0cd']:tall?['#9e6c2a','#b87d22','#ffcb4d']:['#945c38','#ad784a','#ffe3a1'],'#fff2c6')
    }
    if(brush&&hover){
      const {x,y}=hover
      flat(x,y,1,1,1,(river[y*N+x]||city.centers[y*N+x])?'#ff786b88':'#ffdc5799','#fff')
    }
  }
  function point(px,py){
    const a=((px-W/2)/scale+fx)/20,b=((py-H/2)/scale+fy)/10
    return {x:Math.floor(b+a),y:Math.floor(b-a)}
  }
  function pan(dx,dy){
    fx=Math.max(-1650,Math.min(1650,fx-dx/scale))
    fy=Math.max(60,Math.min(2100,fy-dy/scale))
    const edge=2*Math.min(fy,2160-fy)
    fx=Math.max(-edge,Math.min(edge,fx))
  }
  function magnify(f,x=W/2,y=H/2){
    const s=scale;zoom=Math.max(.56,Math.min(3.2,zoom*f))
    resize();pan((x-W/2)*(1-scale/s),(y-H/2)*(1-scale/s))
  }
  return {setCity,pan,point,render,magnify,reset,resize,
    toggle(){terrain=!terrain;dirty=true;return terrain},get scale(){return scale}}
}
