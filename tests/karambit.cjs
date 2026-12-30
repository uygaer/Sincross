// Exercise the optional rig with the same scene, simulation and audio clocks.
require('./core.cjs')(()=>{
 globalThis.options={...defaults,combatGloves:false,bots:0,karambit:true}
 assert(!defaults.karambit&&!karambitData.mesh)
 const d=karambitRig(),g=new Mesh()
 g.hands=new InstanceSet()
 assert.equal(karambitRig(),d)
 assert.equal(d.samples.length,572*54*8)
 assert(!d.clips.sprint)
 assert(!d.v&&!d.q&&!d.i)
 assert.equal(d.clips.inspect[2],290/60)
 // Foot travel moves the entire grip instead of swapping animation clips.
 const jog={...player(),slot:2,karambit:true,rigWalk:1,rigRun:1,carryAngle:0}
 const hold=rigPose({...jog,rigRun:0,rigWalk:0},0).f[3],grip=d.tmp.slice()
 let lastOffset
 for(let i=0;i<=120;i++){
  jog.carryAngle=i*PI/60
  const offset=sub(rigPose(jog,0).f[3],hold)
  assert.deepEqual(d.tmp,grip)
  assert(offset[1]<-.017&&offset[1]>-.031&&abs(offset[0])<.015)
  if(lastOffset)assert(hypot(...sub(offset,lastOffset))<.001)
  lastOffset=offset
 }
 const sample=p=>{
  g.reset();g.hands.reset();firstPerson(g,p,0)
  assert.equal(g.hands.parts.get(d.mesh)?.count,1)
  assert.equal(g.hands.parts.get(activeHands())?.count,1)
  assert(sharedArms.pose.every(Number.isFinite)&&d.mesh.pose.every(Number.isFinite))
  const ring=blockFrame(d.mesh.pose)[3],finger=pos(blockFrame(sharedArms.pose,33*12),loadout.bind[33])
  assert(hypot(...sub(add(g.hands.parts.get(d.mesh).frames.subarray(9,12),ring),finger))<.024)
 }
 for(const hz of [60,144,280]){
  const events=[],m=new Match(options,e=>events.push(e),rng(4))
  const step=(t,check=true)=>{
   while(t>1e-9){
    const dt=min(t,1/hz)
    m.advance(dt);t-=dt
    if(check)sample(m.p)
   }
  }
  m.reset('warmup');m.select(2)
  const p=m.p
  assert(p.karambit&&p.kDraw===1&&!p.bfIntro)
  step(.619);m.inspect();assert(!p.spin)
  step(.002);m.inspect();assert.equal(p.spin,karambitInspect)
  step(karambitInspect+.01)
  assert(!p.spin&&!p.kDraw)
  assert.equal(events.filter(x=>x==='karTurn').length,4)
  assert(!events.some(x=>x.startsWith('bf')))
  m.input('KeyW',true);m.input('ShiftLeft',true);step(.37)
  assert(p.rigRun>.5)
  m.input('ShiftLeft',false);m.input('KeyW',false)
  m.inspect();step(1.46)
  for(const stroke of [0,1,2,1,3]){
   m.shoot();assert.equal(p.kStroke,stroke)
   assert(!p.spin&&p.contact===.128&&p.fireCD===.436)
   step(.12);assert(p.contact>0);step(.01);assert(!p.contact)
   step(.307);assert(!p.slash&&p.kRecover>0)
  }
  step(.22);assert(!p.kRecover)
  m.shoot();step(.04);m.select(1)
  assert(!p.contact&&p.bfExit?.karambit)
  step(.045);step(.08,false);assert(p.slot===1)
  m.select(2);step(.11)
  assert(p.karambit&&p.kDraw>0)
  p.down=.01;step(.02,false);assert(m.p.karambit)
  m.reset('parkour');assert(m.p.karambit&&m.p.kDraw===1)
  step(1.1)
  console.log('PASS',hz,'Hz draw, inspection, sound, sprint, grip, chained slashes, switch, respawn and parkour')
 }
 // No long inspection hold or hemisphere flips before the first turn.
 {
  let last,travel=0
  for(let ms=0;ms<=Math.round(karambitInspect*1000);ms+=2){
   rigPose({...player(),slot:2,karambit:true,spin:max(0,karambitInspect-ms/1000)},0)
   if(last)for(let j=32;j<d.stride;j+=8){
    let c=0
    for(let k=j;k<j+4;k++)c+=last[k]*d.tmp[k]
    assert(abs(c)>.995,'inspect discontinuity '+ms+' ms, bone '+j/8)
    if(j===53*8&&ms<=350)travel+=2*Math.acos(min(1,abs(c)))
   }
   last=d.tmp.slice()
  }
  assert(travel>PI&&karambitCues[0]<.4)
 }
 // Detect direction changes of the quaternion blend during a cancelled spin.
 const p={...player(),slot:2,karambit:true}
 for(let t=0;t<karambitInspect;t+=.035){
  p.cutFrom=karambitInspect-t
  let last
  for(let ms=0;ms<=80;ms+=2){
   p.slash=butterflySwing-ms/1000
   rigPose(p,0)
   if(last)for(let i=4*8;i<d.stride;i+=8){
    let agreement=0
    for(let j=i;j<i+4;j++)agreement+=last[j]*d.tmp[j]
    assert(abs(agreement)>.98,'rotation jump at '+t+' / '+ms)
   }
   last=d.tmp.slice()
  }
 }
 console.log('PASS interrupted inspection continuity')
 // The left-to-right return must not flip quaternion hemispheres.
 for(const prev of [0,2,3]){
  let last
  for(let ms=0;ms<142;ms++){
   rigPose({...player(),slot:2,karambit:true,kStroke:1,kPrev:prev,kCarry:1,slash:butterflySwing-ms/1000},0)
   if(last)for(let j=4*8;j<d.stride;j+=8){
    let c=0
    for(let k=j;k<j+4;k++)c+=last[k]*d.tmp[k]
    assert(abs(c)>.998,'return arc flipped at '+ms)
   }
   last=d.tmp.slice()
  }
 }
 let tip=0,ring=0
 for(let i=0;i<d.mesh.length;i+=10){
  tip=min(tip,d.mesh[i]);ring=max(ring,d.mesh[i])
 }
 assert(abs((ring-tip)-.273043*.90)<.0001&&abs(ring-.02107)<.0001)
 console.log('PASS three chained returns, blade extent and unchanged ring')
})
