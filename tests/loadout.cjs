require('./core.cjs')(()=>{
 globalThis.options={...defaults,combatGloves:false,bots:0}
 for(const mesh of [combatMesh(),tacticalMesh()]){
  assert(mesh.indices.every(i=>i<mesh.length/10))
  assert.notEqual(mesh.buffer,uzoMesh.buffer)
 }
 const g=new Mesh();g.hands=new InstanceSet()
 let tracks=0,frames=0,steps=0
 for(const d of rigs125){
  if(!d)continue
  if(d.mesh){
   assert(d.mesh.indices.every(i=>i<d.mesh.length/10))
   assert(d.mesh.every(Number.isFinite))
   assert.equal(d.credit.license.split(' ')[0],'CC-BY-4.0')
  }
  for(const [key,[first,last,duration]] of Object.entries(d.clips)){
   tracks++
   for(let n=0;n<=last;n++){
    sampleRig(d,key,n/last*duration)
    matrices125(d)
    assert(sharedArms.pose.every(Number.isFinite))
    if(d.mesh)assert(d.mesh.pose.every(Number.isFinite))
    for(let k of [0,25]){
     const at=i=>pos(blockFrame(sharedArms.pose,(i+k)*12),loadout.bind[i+k])
     for(const i of [7,10,14,18,22]){
      assert(hypot(...sub(at(i),at(6)))<.19,key+' wrist')
      for(const j of [i,i+1])assert(hypot(...sub(at(j),at(j+1)))<.11,key+' fingertip')
     }
    }
    frames++
   }
  }
 }
 function view(m){
  const p=m.p
  g.hands.reset();g.reset()
  firstPerson(g,p,m.time)
  // The gun takes input immediately. For the first 108 ms of its
  // raise the only visible model is the outgoing butterfly.
  const slot=p.bfExit&&gear[p.slot].draw-p.equip<.108?2:p.slot
  assert.equal(g.hands.parts.get(slot===3?uzoMesh:activeHands()).count,1)
  if(slot!==3){
   assert(sharedArms.pose.every(Number.isFinite))
   assert.equal(g.hands.parts.get(rigs125[slot].mesh).count,1)
  }
  assert.equal([...g.hands.parts.values()].filter(v=>v.count).length,slot===3?1:2)
  for(const v of g.hands.parts.values())assert(v.frames.subarray(0,v.count*12).every(Number.isFinite))
  steps++
 }
 for(const hz of [60,144,280]){
  const events=[]
  const m=new Match(options,e=>events.push(e),rng(hz))
  m.reset('warmup')
  const p=m.p,step=t=>{for(let i=0;i<t-1e-8;i+=1/hz){m.advance(min(t-i,1/hz));view(m)}}
  const press=key=>{m.input(key,true);m.input(key,false)}
  for(const i of [1,0,4]){
   press('Digit'+(i+1));step(gear[i].draw+.03);assert.equal(p.slot,i)
   press('KeyF');step(.6);assert(p.check>0)
   press('Mouse0');step(.04)
   assert(!p.check&&p.ammo===gear[i].max-1)
   step(.68);m.input('Mouse2',true);step(.45);assert(p.ads>.98)
   m.input('Mouse2',false);step(.28)
   press('KeyR');step(loadTime(p)+.03);assert.equal(p.ammo,gear[i].max)
   p.ammo=1;press('Mouse0');step(i===4?.62:.64);assert(p.reload>0)
   events.length=0
   step(p.reload+.05)
   assert.equal(p.ammo,gear[i].max)
   assert.equal(events.filter(x=>x==='insert').length,i===4?7:1)
  }
  p.ammo=3;press('KeyR');step(.62);assert.equal(p.ammo,4)
  press('Mouse0');step(.04);assert(!p.reload&&p.ammo===3)
  step(.7);p.ammo=0;press('KeyR');step(.61);assert.equal(p.ammo,1)
  press('Digit3');step(.5);assert.equal(p.stored[4],1)
  m.select(0);m.select(2);step(.85);press('KeyF');step(.42);assert(p.spin>0)
  press('Mouse0');step(.05);assert(p.slash&&!p.spin);step(.4)
  m.select(4);step(.67);m.bots=[bot(p.x,p.z-2,0)]
  p.pitch=-.19;p.ammo=7
  const kills=m.stats.kills,hits=m.stats.hits
  m.shoot();assert.equal(m.stats.hits,hits+1);assert.equal(m.stats.kills,kills+1)
  assert.equal(p.ammo,6)
 }
 console.log('PASS',tracks,'tracks',frames,'sample frames',steps,'live rig steps at 60, 144 and 280 Hz')
})
