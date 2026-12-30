// Keep both halves of the MP7 stride moving and lock both wrists to the gun.
require('./core.cjs')(()=>{
 globalThis.options={...defaults,bots:0}
 const d=loadout.mp,g=new Mesh()
 g.hands=new InstanceSet()
 const p=Object.assign(player(),{rigRun:1,rigWalk:1,pace:1})
 let anchor
 function sample(angle){
  p.stride=angle
  g.reset();g.hands.reset();firstPerson(g,p,0)
  const pose=rigPose(p,0),b=blockFrame(d.mesh.pose)
  const f=pose.f
  const axes=b.slice(0,3).map(v=>vec(f,v)),origin=pos(f,b[3])
  const now=[6,31].flatMap(k=>{
   const wrist=pos(f,pos(blockFrame(sharedArms.pose,k*12),loadout.bind[k]))
   return axes.map(a=>dot(a,sub(wrist,origin)))
  })
  if(!anchor)anchor=now
  assert(now.every((v,i)=>abs(v-anchor[i])<1e-5))
  assert(abs(hypot(...pose.dir)-1)<1e-6)
  assert(pose.tip[1]/-pose.tip[2]>-tan(handLens(0)*.5))
  return pose.tip
 }
 const t=Array.from({length:241},(_,i)=>sample(i*PI/120))
 assert(hypot(...sub(t[240],t[0]))<1e-6)
 for(let i=0;i<240;i++){
  assert(hypot(...sub(t[(i+1)%240],t[i]))<.003)
  let travel=0
  for(let n=0;n<24;n++)travel+=hypot(...sub(t[(i+n+1)%240],t[(i+n)%240]))
  assert(travel>.004,'stationary interval at '+i)
 }
 for(const hz of [60,144,280]){
  for(const action of ['stop','Mouse2','Mouse0','KeyR','Space','KeyC','KeyF']){
   const m=new Match(options,()=>{},rng(28));m.reset('warmup')
   const a=m.p
   a.ammo=21
   m.input('KeyW',true);m.input('ShiftLeft',true)
   for(let i=0;i<hz*.72;i++)m.advance(1/hz)
   assert(a.rigRun>.96)
   if(action==='stop'){m.input('ShiftLeft',false);m.input('KeyW',false)}
   else m.input(action,true)
   for(let i=0;i<hz*.29;i++){
    m.advance(1/hz)
    const pose=rigPose(a,m.time)
    assert(pose.tip.every(Number.isFinite))
    if(action==='Mouse0'&&!i)assert.equal(a.ammo,20)
   }
   assert(a.rigRun<.04,action+' at '+hz)
   if(action==='Mouse2')assert(a.ads>.99&&abs(rigPose(a,m.time).dir[0])<.002)
   if(action==='KeyR')assert(a.reload>0)
   if(action==='KeyF')assert(a.check>0)
  }
 }
 console.log('PASS MP7 periodic stride, wrist contacts, stop, ADS, shot, reload, hop, slide and inspect at 60/144/280 Hz')
})
