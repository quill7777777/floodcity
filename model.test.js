'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const {generate,flood,line,protectBank}=require('./model')
function field(N=5){
  const h=new Int16Array(N*N).fill(500)
  const river=new Uint8Array(N*N)
  river[0]=1;h[0]=-100
  return {N,h,river}
}
test('隔离洼地与对角相邻格保持干燥，打开缺口后连通',()=>{
  const c=field()
  c.h[6]=1;c.h[7]=0
  assert.equal(flood(c,200).cells,0)
  c.h[1]=199
  assert.equal(flood(c,200).cells,3)
  assert.equal(flood(c,199).cells,0)
})
test('行尾不会偷连下一行行首，河道本身不计入面积',()=>{
  const c=field()
  c.river[0]=0;c.river[4]=1;c.h[0]=500
  c.h.fill(0,1,6)
  assert.equal(flood(c,100).cells,3)
})
test('同种子生成相同地形、街网、建筑与淹没结果，不同种子改变城市',()=>{
  const a=generate('江岸 06'),b=generate('江岸 06'),c=generate('江岸 07')
  for(const key of ['h','river','roads','buildings','trees','bridges']){
    assert.deepEqual(a[key],b[key])
    assert.notDeepEqual(a[key],c[key])
  }
  assert.deepEqual(flood(a,330),flood(b,330))
})
test('堤坝阻断路径，沙袋被越顶，留缺口时可绕流',()=>{
  const c=field()
  c.h.fill(50);c.buildings=[{i:4,people:37}]
  const w=new Uint16Array(25)
  const wall=(y,h)=>line(c,w,{x:2,y:0},{x:2,y},h)
  wall(4,100)
  assert.equal(flood(c,150,w).people,0)
  assert.equal(flood(c,151,w).people,37)
  wall(3,300)
  assert.equal(flood(c,200,w).count,1)
  wall(4,300)
  assert.equal(flood(c,200,w).cells,9)
  assert.equal(flood(c,200,w).count,0)
  assert.equal(flood(c,351,w).count,1)
})
test('布防不会修改河道和建筑中心，重复施工不叠加',()=>{
  const c=field();c.centers=new Uint8Array(25);c.centers[2]=1
  let w=new Uint16Array(25)
  for(const h of [100,100,300,100])line(c,w,{x:0,y:0},{x:4,y:0},h)
  assert.deepEqual([...w.slice(0,5)],[0,300,0,300,300])
})
test('默认城市单岸长堤减少损失且不改变基线，涨水后出现越顶',()=>{
  const c=generate('2048'),w=new Uint16Array(c.h.length)
  const before=flood(c,220)
  protectBank(c,w)
  const after=flood(c,220,w)
  assert.deepEqual([before.cells,before.count,before.people],[4622,101,3887])
  assert.deepEqual([after.cells,after.count,after.people],[2056,54,1401])
  assert.deepEqual(flood(c,220),before)
  assert.equal(flood(c,400,w).count,flood(c,400).count)
})
test('固定防护时涨水范围不缩小，防护不会扩大淹没范围',()=>{
  const c=generate('洪峰'),w=new Uint16Array(c.h.length)
  protectBank(c,w)
  let prev=flood(c,0,w)
  for(let cm=25;cm<=800;cm+=25){
    const a=flood(c,cm),b=flood(c,cm,w)
    assert.ok(b.wet.every((v,i)=>v>=prev.wet[i]&&v<=a.wet[i]))
    prev=b
  }
})
