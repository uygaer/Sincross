require('./core.cjs')(()=>{
 globalThis.options={...defaults}
 const m=new Match(options,()=>{},rng(1))
 const step=(time,hz)=>{while(time>1e-9){const dt=min(time,1/hz);m.advance(dt);time-=dt}}
 const press=k=>{m.input(k,true);m.input(k,false)}
 const slide=p=>{
  rigPose(p,m.time)
  const r=loadout.x4.mesh.pose,body=blockFrame(r)
  return dot(sub(blockFrame(r,24)[3],body[3]),body[2])
 }
 for(const hz of [60,144,280]){
  for(const mode of ['blitz','parkour','reflex','survival']){
   m.reset(mode,true)
   assert(!m.bots.length&&!m.wave&&!m.fx.length&&!m.target&&!m.nextTarget&&!m.nextWave&&!m.splits.length&&m.runStart===null)
   const p=m.p,initialZ=p.z,yaw=p.yaw
   const snapshot=()=>JSON.stringify([m.bots,m.stats,m.nextTarget,m.elapsed,m.nextWave,m.splits,m.wave,m.runStart])
   const start=snapshot(),bots=JSON.stringify(m.bots)
   m.input('KeyW',true);m.input('Mouse0',true)
   press('Space');press('KeyF');press('Digit4');m.look(12,12)
   step(.1,hz)
   assert(p.yaw!==yaw&&p.z<initialZ&&!p.ground&&p.y>0)
   assert(p.slot===3&&p.equip>0&&!m.fire&&!m.tap&&!p.check)
   m.input('KeyW',false)
   step(1.14,hz)
   press('Digit5');assert(p.stow>0)
   m.cycleWeapon(1);step(.22,hz)
   assert(p.slot===0&&p.nextSlot===-1&&!p.stow)
   press('Digit3');assert.equal(p.slot,m.practice?0:2)
   step(.85,hz);press('Digit3');assert(!p.spin)
   step(.54,hz)
   press('Digit2');press('Mouse2');press('Mouse0')
   assert(p.slot===1&&!m.aim&&!m.tap&&!p.buffer)
   m.input('KeyD',true);m.queueJump()
   step(.149,hz)
   assert.equal(m.time,0);assert(!m.target)
   assert.equal(snapshot(),start)
   const x=p.x,y=p.y
   assert(!p.ground&&p.vx>0&&p.vy>0)
   m.advance(.008)
   assert(abs(m.time-.007)<1e-7&&p.x>x&&p.y>y)
   assert(!m.stats.shots&&!p.jump&&!p.check&&p.slot===1&&p.equip>0&&p.ammo===gear[1].max)
   if(m.race)assert.equal(m.elapsed,m.time)
   if(m.bots.length)assert.notEqual(JSON.stringify(m.bots),bots)
   m.reset(mode,true)
   step(3,hz)
   assert.equal(m.countdown,0);assert.equal(m.time,0)
   if(m.practice)assert(m.target&&m.target.born===0)
   if(m.survival)assert(m.wave===1&&m.bots.length===2)
   if(m.mode==='blitz')assert(m.bots.length===options.bots)
   if(m.race)assert(m.runStart===0&&!m.splits.length)
   step(.02,hz)
   if(m.race)assert(abs(m.elapsed-.02)<1e-7)
   if(m.practice)assert(m.target&&m.target.born===0)
   if(mode==='blitz'){press('Mouse0');m.advance(.005);assert.equal(m.stats.shots,1)}
  }
  m.reset('warmup',true);assert.equal(m.countdown,0)
  m.select(1);step(.58,hz);const pistol=m.p
  press('Mouse0')
  let minTravel=0
  for(let n=0;n<2*hz;n++){
   m.advance(1/hz)
   const z=slide(pistol)
   minTravel=min(z,minTravel)
   if(n>hz*.24)assert(abs(z)<.0005)
  }
  assert(minTravel<-.025&&pistol.ammo===11)
  pistol.ammo=1;press('Mouse0')
  for(let n=0;n<hz*1.1;n++){
   m.advance(1/hz)
   if(n>hz*.10)assert(slide(pistol)<-.043)
  }
  step(1.4,hz);assert(pistol.ammo===12&&abs(slide(pistol))<.0005)
  for(const dry of [0,1]){
   m.select(3);step(gear[3].draw+.02,hz)
   const p=m.p
   p.ammo=dry?0:3
   press('KeyR')
   const duration=p.reload
   step(duration-.25,hz);press('Mouse0');step(.2499,hz)
   assert(p.reload>0&&!p.flash&&m.stats.shots===2)
   const f=uzoFrame(p)
   const old=uzoPose.slice()
   m.advance(.0002)
   const idle=uzoFrame(p)
   assert(!p.reload&&p.ammo===32&&m.stats.shots===2)
   assert(hypot(...sub(f.tip,idle.tip))<.001)
   assert(old.every((x,i)=>abs(x-uzoPose[i])<.002))
   m.select(1);step(1,hz)
  }
 }
 console.log('PASS free movement, jump continuity, clock and bot gating, GX-9 slide travel and last-shot lock, both UZO release seams at 60/144/280 Hz')
})
