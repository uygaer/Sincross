require('./core.cjs')(()=>{
 globalThis.options={...defaults,combatGloves:false}
 const step=(m,t,hz=120)=>{while(t>1e-8){const dt=min(t,1/hz);m.advance(dt);t-=dt}}
 const view=p=>{
  const g=new Mesh()
  g.hands=new InstanceSet()
  firstPerson(g,p,0)
  for(const o of g.hands.parts.values())assert(o.frames.subarray(0,o.count*12).every(Number.isFinite))
  return g.hands.parts
 }
 for(const m of [loadout.bf.mesh,uzoMesh]){
  assert(m.every(Number.isFinite)&&m.indices.every(i=>i*10<m.length))
 }
 for(let i=0;i<uzoMesh.skin.length;i+=8){
  const w=uzoMesh.skin.subarray(i,i+8)
  assert(w.slice(0,4).every(k=>k>=0&&k<63))
  assert(abs(w[4]+w[5]+w[6]+w[7]-1)<1e-6)
 }
 assert.equal(armory.uzo.clips.length,13)
 for(let i=0;i<13;i++){
  const last=armory.uzo.clips[i][1]
  for(let k=0;k<=2*last;k++){
   uzoSample(i,k/(2*last))
   assert(uzoPose.every(Number.isFinite))
  }
 }
 const p=player();p.slot=2
 for(const motion of ['equip','spin','slash']){
  for(let i=0;i<=60;i++){
   p[motion]=(1-i/60)*({equip:gear[2].draw,spin:butterflyDisplay,slash:gear[2].delay})[motion]
   const q=view(p)
   assert.equal(q.get(loadout.bf.mesh).count,1)
   assert.equal(q.get(activeHands()).count,1)
   assert(sharedArms.pose.every(Number.isFinite))
   assert(loadout.bf.mesh.pose.every(Number.isFinite))
  }
 }
 console.log('PASS two indexed imports, 13 rig tracks, skin weights, butterfly grips through 183 action samples')
 for(const hz of [60,144,280]){
  const sounds=[]
  const m=new Match({...defaults,bots:0},x=>sounds.push(x),rng(341))
  m.reset('warmup')
  const press=code=>{m.input(code,true);m.input(code,false)}
  press('Digit4');step(m,gear[3].draw+.02,hz)
  const p=m.p
  assert.equal(p.slot,3);assert.equal(p.ammo,32)
  // The final hold must already match the live hip pose, including sway.
  for(const remaining of [.2,.1,1/hz]){
   const normal=uzoFrame(p).tip,pose=uzoPose.slice()
   const tail=uzoFrame({...p,check:remaining}).tip
   assert(hypot(...sub(normal,tail))<1e-6)
   assert(uzoPose.every((v,i)=>abs(v-pose[i])<1e-6))
  }
  press('KeyF');step(m,2,hz);assert(p.check>3)
  assert(view(p).has(uzoMesh))
  m.input('Mouse0',true);step(m,.011,hz);assert.equal(p.check,0)
  step(m,1.16,hz);m.input('Mouse0',false)
  assert.equal(m.stats.shots,16);assert.equal(p.ammo,16)
  assert.equal(sounds.filter(x=>x==='uzo').length,16)
  press('KeyR');step(m,1,hz);assert(abs(p.reload-(53/30-1))<.006)
  step(m,.08,hz);assert.equal(p.ammo,16);assert(p.reload>0)
  step(m,.7,hz);assert.equal(p.ammo,32);assert.equal(p.reload,0)
  step(m,.25,hz)
  press('KeyB');step(m,.4,hz);assert(p.semi)
  m.input('Mouse0',true);step(m,.55,hz);m.input('Mouse0',false)
  assert.equal(p.ammo,31)
  press('KeyB');step(m,.42,hz)
  p.ammo=1;press('Mouse0');step(m,.16,hz)
  assert.equal(p.ammo,0);assert(p.reload>2.84&&p.reload<2.9)
  step(m,2.82,hz);assert.equal(p.ammo,0);step(m,.13,hz);assert.equal(p.ammo,32)
  m.input('Mouse2',true);step(m,.39,hz)
  assert(abs(uzoFrame(p).tip[0])<.001)
  m.input('Mouse2',false);step(m,.26,hz)
  press('Mouse0');step(m,.15,hz)
  press('Digit1');step(m,.3,hz);assert.equal(p.slot,0)
  press('Digit4');assert.equal(p.ammo,31)
  m.options.unlimited=true;step(m,1.2,hz);assert.equal(p.ammo,32)
 }
 console.log('PASS original authored inspect, UZO auto and semi, two reloads, ADS, cancellation and ammo at 60/144/280 Hz')
 for(const difficulty of [1,2]){
  const m=new Match({...defaults,bots:0,difficulty},()=>{},rng(12)),b=bot(0,1,1)
  const goal=eyePos(m.p)
  Object.assign(b,{wind:.001,cool:1,sees:true,nextThink:100,change:1,mark:goal})
  m.bots=[b];m.enemy(b,.002,goal)
  assert.equal(m.p.hp,100-(difficulty===1?15:16))
  assert.deepEqual(m.fx.find(e=>e.at&&e.end).at,botMuzzle(b))
  const robots=new InstanceSet()
  runner(robots,frame(I,[b.x,0,b.z],b.yaw),b.step,b.pace,b.hit,false,b)
  assert(robots.parts.has(robotGrip)&&robots.parts.has(robotSlide))
 }
 console.log('PASS Pulse attachments, shared tracer origin and 15/16 base damage')
})
