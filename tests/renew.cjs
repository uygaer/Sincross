// Regression checks for the renewed first-person models and action clocks.
require('./core.cjs')(()=>{
 globalThis.options={...defaults,combatGloves:false,bots:0}
 const g=new Mesh();g.hands=new InstanceSet()
 const display=p=>{
  g.reset();g.hands.reset()
  firstPerson(g,p,12)
  return g.hands.parts.get(activeHands())
 }
 const point=(i)=>pos(blockFrame(sharedArms.pose,12*i),loadout.bind[i])
 const dist=(a,b)=>hypot(...sub(a,b))
 const close=(a,b,epsilon=1e-5)=>assert(abs(a-b)<epsilon,a+' vs '+b)
 const p=Object.assign(player(),{slot:1,ammo:12})
 assert(!('cant' in defaults))
 const project=(p,t)=>{
  const f=rigPose(p,t).f
  return pos(f,blockFrame(loadout.x4.mesh.pose)[3])
 }
 p.equip=gear[1].draw
 let prev=project(p,0)
 assert(prev[1]<prev[2]*tan(handLens(1)/2))
 for(let i=1;i<=132;i++){
  p.equip=gear[1].draw*(1-i/132)
  const x=project(p,i/240)
  assert(dist(prev,x)<.019)
  prev=x
 }
 const ready=rigPose(p,0)
 assert.deepEqual(ready.f,I)
 assert.equal(ready.dir[2]<-.999,true)
 const m4=blockFrame(loadout.x4.mesh.pose)
 for(const t of [.2,.5,.8]){
  p.equip=t*gear[1].draw
  const {f}=rigPose(p,0)
  for(const j of [6,31])close(dist(pos(f,point(j)),pos(f,m4[3])),dist(point(j),m4[3]))
 }
 console.log('PASS X4 offscreen start, continuous lift, unmodified ready pose and rigid grip')
 p.slot=2;p.equip=0
 const start=Object.assign(player(),{slot:2,equip:butterflyDraw})
 let last
 for(let n=0;n<=Math.ceil(butterflyIntro*240);n++){
  start.equip=max(0,butterflyDraw-n/240)
  start.bfIntro=max(0,butterflyIntro-n/240)
  start.bfIdle=max(0,n/240-butterflyDraw)
  rigPose(start,107+n/240)
  const now=point(31)
  if(last)assert(dist(now,last)<.011)
  last=now
 }
 rigPose(start,1)
 const idle=loadout.bf.tmp.slice()
 rigPose(start,582.91)
 assert.deepEqual(idle,loadout.bf.tmp)
 const events=[]
 const m=new Match(options,e=>events.push(e),rng(7))
 const step=t=>{while(t>1e-8){const dt=min(1/240,t);m.advance(dt);t-=dt}}
 m.reset('warmup');m.select(2);step(.63);m.inspect();close(m.p.spin,butterflyDisplay)
 step(7.9416-.005);assert(m.p.spin>0);step(.01);assert(!m.p.spin)
 // The latch must stay pinned during the return to an open grip.
 const knife=loadout.bf.mesh
 for(const remaining of [.67,.55,.43,.31,.24,.11,.001,0]){
  rigPose({...start,equip:0,spin:remaining},0)
  const pin=[0,-.16044,-.00794]
  const point=j=>pos(blockFrame(knife.pose,12*j),pin)
  assert(hypot(...sub(point(1),point(2)))<1e-6)
 }
 console.log('PASS Butterfly uninterrupted draw and catch independent of match time, progressive display and catch')
 m.select(4);step(.65)
 assert.equal(display(m.p).indexCount,undefined)
 assert(activeHands().indices.length>0)
 m.input('Mouse0',true);step(.555);assert.equal(m.p.ammo,6)
 step(.012);assert.equal(m.p.ammo,5);m.input('Mouse0',false);step(.57)
 m.p.ammo=0;m.reload()
 close(m.p.reload,sgDuration(7))
 let lastTime=0
 for(let i=0;i<7;i++){
  const at=shellAt(i)
  step(at-lastTime-.006);assert.equal(m.p.ammo,i)
  step(.012);assert.equal(m.p.ammo,i+1);lastTime=at+.006
 }
 step(.75);assert(!m.p.reload)
 m.select(0);assert.equal(display(m.p).indexCount,undefined)
 console.log('PASS Showgun both sleeves, cadence, seven timed insertions, switch reset')
 for(const hz of [60,144,280]){
  for(const empty of [false,true]){
   m.reset('warmup');m.select(3);step(gear[3].draw+.02)
   const p=m.p;p.ammo=empty?0:6
   events.length=0;m.reload()
   const duration=empty?106/36:53/30
   close(p.reload,duration)
   m.input('Mouse0',true)
   let t=0
   while(t+1/hz<duration-1e-8){
    m.advance(1/hz);t+=1/hz
    assert(p.reload>0&&m.stats.shots===0)
   }
   m.advance(1/hz)
   assert(!p.reload&&m.stats.shots===1&&p.ammo===31)
   assert.equal(events.filter(e=>e==='insert').length,1)
   assert.equal(events.filter(e=>e==='ready').length,empty?1:0)
   assert(events.indexOf('uzo')>events.indexOf('insert'))
   for(let j=0;j<Math.ceil(hz*.85);j++){
    m.advance(1/hz);uzoFrame(p)
    assert(uzoPose.every(Number.isFinite))
   }
   assert(m.stats.shots>1)
   m.input('Mouse0',false)
  }
 }
 console.log('PASS UZO tactical and empty reload unlock on first possible trigger tick at 60, 144 and 280 Hz')
})
