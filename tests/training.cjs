require('./core.cjs')(()=>{
 const opts={...defaults,bots:3,stationary:true,unlimited:true}
 globalThis.options=opts
 const m=new Match(opts,()=>{},rng(723))
 const advance=t=>{for(let n=0;n<Math.round(t*120);n++)m.advance(1/120)}
 const poses=()=>m.bots.map(b=>[b.x,b.z,b.step,b.yaw])
 for(const arena of [0,1,2]){
  opts.arena=arena
  for(const mode of ['warmup','survival','blitz','reflex','parkour','warmup']){
   m.reset(mode,true)
   if(m.countdown)m.advance(3.01)
   const training=mode==='warmup'
   assert.equal(m.unlimited,training)
   assert.equal(m.stationary,training)
   assert.equal(m.usedUnlimited,training)
   const p=m.p
   if(m.race)m.select(0)
   advance(.9)
   if(m.practice&&!m.target)advance(.65)
   const before=poses(),ammo=p.ammo,shots=m.stats.shots
   m.input('Mouse0',true);m.advance(.02);m.input('Mouse0',false)
   assert.equal(m.stats.shots,shots+1,mode)
   m.syncAmmo()
   assert.equal(p.ammo,ammo-(training?0:1),mode)
   m.reload()
   assert.equal(!!p.reload,!training)
   advance(.7)
   if(training){
    assert.deepEqual(poses(),before)
    const b=m.bots[0]
    m.applyHit(b,false,[b.x,1,b.z],100)
    assert(b.wait>0);advance(1.3);assert(!b.wait&&b.hp===100)
    const after=poses()
    advance(.5);assert.deepEqual(poses(),after)
    opts.stationary=false;advance(1);assert.notDeepEqual(poses(),after)
    opts.stationary=true;const stopped=poses();advance(.75);assert.deepEqual(poses(),stopped)
   }else if(mode==='blitz'||mode==='survival')assert.notDeepEqual(poses(),before)
  }
 }
 console.log('PASS Warmup-only settings on three arenas, respawn, pause changes, ammo, reload and four other modes')
 for(const hz of [60,144,280])for(const slot of [0,1,3,4]){
  opts.arena=0;m.reset('warmup');m.bots=[]
  const p=m.p,weight=()=>slot===3?p.uzoRun:p.rigRun
  Object.assign(p,{slot,semi:true,x:22.2,z:18,ammo:gear[slot].max})
  m.input('KeyW',true);m.input('ShiftLeft',true)
  for(let i=0;i<hz*.64;i++)m.advance(1/hz)
  assert(weight()>.94)
  const spacing=slot===4?.59:.31,interval=Math.round(hz*spacing)
  let prior=weight()
  for(let i=0;i<3*interval;i++){
   if(i%interval===0)m.input('Mouse0',true)
   m.advance(1/hz)
   if(i%interval===0)m.input('Mouse0',false)
   assert(abs(weight()-prior)<.28)
   if(i/hz>.26)assert(weight()<.03,slot+' raised between taps')
   assert(hypot(p.vx,p.vz)>sprintSpeed*.94)
   prior=weight()
  }
  assert.equal(m.stats.shots,3)
  for(let n=0;n<hz*.79;n++)m.advance(1/hz)
  assert(weight()>.92)
 }
 console.log('PASS single taps at sprint speed and carry recovery on four guns at 60/144/280 Hz')
 m.reset('warmup');m.select(2);advance(.7)
 const b=m.bots[0],p=m.p
 Object.assign(b,{x:p.x,z:p.z-1.5})
 m.shoot();assert(p.contact);m.select(0);advance(.2)
 assert.equal(b.hp,100);assert.equal(m.stats.hits,0)
 console.log('PASS cancelling butterfly contact on switch')
})
