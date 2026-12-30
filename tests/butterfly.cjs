// Regression checks against the actual skin matrices and the recorded draw.
require('./core.cjs')(()=>{
 globalThis.options={...defaults,bots:0}
 const d=loadout.bf,g=new Mesh(),p={...player(),slot:2}
 g.hands=new InstanceSet()
 const distance=(a,b)=>hypot(...sub(a,b))
 const joint=i=>pos(blockFrame(sharedArms.pose,12*i),loadout.bind[i])
 const blade=(i,x)=>pos(blockFrame(d.mesh.pose,12*i),x)
 const checkPin=(a,b,x)=>assert(distance(blade(a,x),blade(b,x))<1e-6)
 function sample(key,t){
  p.equip=p.spin=p.slash=0
  p.bfIntro=key==='equip'?max(0,butterflyIntro-t):0
  p.bfIdle=key==='equip'?max(0,t-butterflyDraw):0
  p[key]=max(0,({equip:butterflyDraw,spin:butterflyDisplay,slash:butterflySwing})[key]-t)
  const {f}=rigPose(p,t)
  checkPin(0,1,[0,-.00810,-.00814])
  checkPin(0,3,[0,-.00812,.00822])
  checkPin(1,2,[0,-.16044,-.00794])
  assert(d.mesh.pose.every(Number.isFinite)&&sharedArms.pose.every(Number.isFinite))
  return [joint(31),blade(0,O),blade(0,[0,.128,0]),blade(3,[0,-.16,.00822])].map(x=>pos(f,x))
 }
 for(const [k,duration] of [['equip',1.56],['spin',butterflyDisplay],['slash',.436]]){
  let last
  for(let i=0;i<=Math.ceil(duration*500);i++){
   const frame=sample(k,min(duration,i/500))
   if(last){
    assert(distance(frame[0],last[0])<.015,k+' wrist jump at '+i)
    assert(distance(frame[1],last[1])<.024,k+' hinge jump at '+i)
   }
   last=frame
  }
 }
 // Bound screen-space speed at the free end and detect sudden changes
 // of direction on the wrist. Use the actual 1080p hand projection.
 const optics=viewOptics(p,16/9),focal=540/tan(optics.fov*.5)
 function screen(point){
  const [x,y,z]=sub(point,optics.cam[3])
  return [-focal*x/z,-focal*y/z,0]
 }
 for(const [key,lo,hi] of [['equip',0,1560],['spin',Math.ceil(7370/butterflySpeed),Math.floor(7790/butterflySpeed)]]){
  let before,previous
  for(let ms=lo;ms<=hi;ms++){
   const frame=sample(key,ms/1000).map(screen)
   if(previous){
    assert(distance(frame[3],previous[3])<14,key+' handle surge at '+ms)
    if(before){
     const change=distance(sub(frame[0],previous[0]),sub(previous[0],before[0]))
     assert(change<.25,key+' wrist jerk at '+ms)
    }
   }
   before=previous;previous=frame
  }
 }
 // The input boundary and the end of the visual tail are both seamless.
 for(const at of [.62,butterflyIntro]){
  const next=sample('equip',at)
  assert(sample('equip',at-.00001).every((v,i)=>distance(v,next[i])<.0001))
 }
 // Check the wrist, finger and prop rotations against the recorded F
 // take, independently of the draw's translation and idle hand.
 for(const [time,key] of [[.14,9.60],[.245,9.78],[.53,10.295],[.82,10.817],[1.075,11.276]]){
  sample('equip',time/butterflySpeed)
  const pose=d.tmp.slice()
  smoothButterfly(d,key)
  for(let j=31;j<(time>.92?53:57);j++){
   let agreement=0
   for(let k=j*8;k<j*8+4;k++)agreement+=pose[k]*d.tmp[k]
   assert(abs(agreement)>.99999,'F mismatch at '+time+' on joint '+j)
  }
 }
 const alignment=()=>dot(blockFrame(d.mesh.pose,12)[1],blockFrame(d.mesh.pose,36)[1])
 for(let i=0;i<=1520;i++){
  const [wrist,,,end]=sample('equip',i/1000)
  const pin=blade(3,[0,-.00812,.00822])
  const a=add(pin,[0,0,-.028]),dir=sub(end,a)
  const nearest=add(a,mul(dir,clamp(dot(sub(wrist,a),dir)/dot(dir,dir))))
  assert(distance(wrist,nearest)>.048,'handle crossed the wrist at '+i)
 }
 const audio=Object.create(SceneAudio.prototype)
 let when,source
 audio.ac={currentTime:0};audio.cues={knife:{}}
 audio.voice=()=>({src:source={buffer:{duration:.29},playbackRate:{},start(t){when=t}}})
 audio.knife({...p,equip:.62})
 const peak=when+.154/source.playbackRate.value
 assert(abs(peak-.3658/1.05)<1e-6)
 sample('equip',peak)
 const closest=alignment()
 assert(closest>.93)
 for(const dt of [-.004,.004]){
  sample('equip',peak+dt);assert(alignment()<closest,'first hinge reversal out of sync')
 }
 sample('equip',butterflyIntro);assert(alignment()>.9999)
 // No second roll after the grip closes. Compare the blade flat with
 // its final frame and check latch continuity across the entire blend.
 const flat=blockFrame(d.mesh.pose)[0]
 let latch
 for(let ms=1080;ms<1450;ms++){
  sample('equip',ms/1000)
  assert(dot(flat,blockFrame(d.mesh.pose)[0])>.83,'late grip twist at '+ms)
  const next=blockFrame(d.mesh.pose,24)[1]
  if(latch)assert(dot(next,latch)>.99,'latch flipped at '+ms)
  latch=next
 }
 // Stress the near-antipodal rotations during immediate F and attack.
 for(const action of ['spin','slash']){
  for(let start=620;start<1000*butterflyIntro;start+=15){
   sample('equip',start/1000)
   const prev=d.tmp.slice()
   for(let ms=0;ms<=(action==='spin'?210:90);ms+=2){
    p.bfIdle=(start+ms)/1000-butterflyDraw
    p[action]=(action==='spin'?butterflyDisplay:butterflySwing)-ms/1000
    rigPose(p,0)
    for(let i=31*8;i<d.stride;i+=8){
     let agreement=0
     for(let k=i;k<i+4;k++)agreement+=prev[k]*d.tmp[k]
     assert(abs(agreement)>.994,action+' rotation jump at '+start+' + '+ms)
    }
    prev.set(d.tmp)
   }
  }
 }
 console.log('PASS inspection rolls, idle blend and interrupted draw rotations')
 sample('spin',6.46/butterflySpeed)
 assert(distance(joint(31),blade(0,O))>.38)
 sample('spin',6.61/butterflySpeed)
 assert(distance(joint(31),blade(0,O))<.116&&alignment()>.999)
 sample('spin',7.02/butterflySpeed)
 assert(distance(joint(6),joint(31))<.18)
 const last=sample('spin',7.78999/butterflySpeed),idle=sample('spin',7.79/butterflySpeed)
 assert(last.every((x,i)=>distance(x,idle[i])<.0001))
 console.log('PASS hinge and latch constraints, wrist clearance, draw peak, toss, catch, two-hand close and idle')
 for(const hz of [60,144,280]){
  const m=new Match(options,()=>{},rng(7))
  function step(t){
   while(t>1e-9){const dt=min(t,1/hz);m.advance(dt);t-=dt}
  }
  const visible=mesh=>{
   g.reset();g.hands.reset();firstPerson(g,m.p,m.time)
   return g.hands.parts.get(mesh)?.count===1
  }
  for(const action of ['inspect','shoot']){
   m.reset('warmup');m.select(2);step(.62001)
   assert(!m.p.equip&&m.p.bfIntro>0)
   m[action]();assert(action==='inspect'?m.p.spin:m.p.slash)
   step(.25);assert.equal(m.p.bfIntro,0)
  }
  m.reset('parkour');step(.77);assert(abs(m.p.bfIntro-(butterflyIntro-.77))<1e-6)
  step(.751);assert.equal(m.p.bfIntro,0)
  for(const slot of [0,1,3,4]){
   for(const at of [0,6.43,7.03,7.31]){
    m.reset('warmup');m.select(2);step(.7)
    if(at){m.inspect();step(at/butterflySpeed)}
    m.select(slot)
    assert.equal(m.p.slot,slot)
    assert(!m.p.spin&&!m.p.contact)
    step(.055);assert(visible(d.mesh))
    step(.06);assert(visible(slot===3?uzoMesh:rigs125[slot].mesh))
    step(gear[slot].draw-.115+.00001)
    assert(!m.p.equip&&!m.p.bfExit)
   }
  }
  m.reset('warmup');m.select(2);step(.7);m.inspect();step(6.42/butterflySpeed)
  m.shoot();assert(!m.p.spin&&m.p.slash&&m.p.contact)
  step(.032);assert(visible(d.mesh))
  m.select(0);step(.045);m.select(2)
  assert(!m.p.contact&&!m.p.bfExit&&m.p.equip===.62)
  console.log('PASS',hz,'Hz, instant selection, lowering, interrupted catch, rapid re-equip')
 }
})
