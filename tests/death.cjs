// Test the same transition through lethal enemy fire and explicit poses.
require('./core.cjs')(()=>{
 const near=(a,b)=>assert(abs(a-b)<1e-7,[a,b].join(' != '))
 for(const arena of [0,1,2]){
  const sounds=[]
  const m=new Match({...defaults,arena,bots:2},name=>sounds.push(name),rng(123))
  m.reset('survival')
  for(let i=0;i<1800&&!m.finished;i++)m.advance(1/30)
  assert(m.death&&m.finished&&!m.cleared)
  const fall=m.death,p=m.p,stats=JSON.stringify(m.stats),time=m.time
  const before=m.bots.map(b=>({x:b.x,z:b.z,step:b.step}))
  assert.equal(p.hp,0);assert.equal(m.stats.deaths,1)
  assert.deepEqual(fall.cam,cameraOf(p))
  const saved=[p.x,p.z,p.yaw,p.pitch,p.ammo,p.slot]
  sounds.length=0
  for(const k of ['Mouse0','Mouse2','Space','KeyW','KeyT','KeyF','KeyR','Digit3'])m.input(k,true)
  m.look(350,-33);m.shoot();m.select(1);m.inspect();m.eliminate()
  assert(!m.keys.size&&!m.aim&&!m.fire&&!p.spin&&!p.check)
  for(let i=0;i<300;i++)m.advance(1/30)
  assert.deepEqual([p.x,p.z,p.yaw,p.pitch,p.ammo,p.slot],saved)
  assert.equal(m.p.hp,0)
  assert.deepEqual(sounds,['bodyFall'])
  assert.equal(JSON.stringify(m.stats),stats);assert.equal(m.time,time)
  assert(m.bots.some((b,i)=>gap(b,before[i])>1&&b.step>before[i].step))
  assert(m.bots.every(b=>!b.sees&&!b.wind))
  assert(!m.fx.length)
  assert(fall.age>9.9)
  near(fall.cam[3][1],fall.end[1])
  const cam=fall.cam
  m.advance(.1);assert.equal(fall.cam,cam)
  m.reset('survival',true)
  assert(!m.death&&!m.finished&&m.countdown===3&&m.p.hp===100&&!m.stats.deaths)
  console.log('PASS',arenas[arena].name,'lethal hit, locked input and score, ongoing patrols, restart')

  // Facing straight into a perimeter wall should leave a view of the arena.
  for(const side of [-1,1]){
   const p=Object.assign(player(),{x:side*(limits[0]-.32),z:0,yaw:-side*PI/2})
   const f=beginFall(p,0)
   f.age=f.duration
   assert(abs(f.end[0])<abs(p.x))
   assert(side*fallCamera(f)[2][0]>-.4)
  }
  m.reset('survival');m.p.hp=0;m.advance(.01)
  assert(m.finished&&m.death&&m.stats.deaths===1)
  const random=rng(86)
  const clear=([x,y,z])=>y>.08&&abs(x)<limits[0]-.075&&abs(z)<limits[1]-.075&&
   !solids.some(w=>inside({x,z},w,.075)&&y>(w[8]||0)-.075&&y<w[4]+.075)
  let count=0
  for(let i=0;i<600;i++){
   const w=solids[i%solids.length],a=spawnFloor[i%spawnFloor.length]
   const p=Object.assign(player(),{x:i%2?a.x:w[0],z:i%2?a.z:w[1],y:i%2?0:w[4],
    yaw:random()*2*PI,pitch:random()*2.9-1.45,crouch:random(),peek:random()*2-1,
    ads:i%2,attacker:random()*2*PI,vx:random()*12-6,vz:random()*12-6,vy:random()*12-6})
   const f=beginFall(p,0)
   if(!clear(f.eye))continue
   count++
   assert(f.duration<respawnDelay)
   const actual=fallCamera(f).flat()
   cameraOf(p).flat().forEach((v,k)=>near(v,actual[k]))
   for(let t=0;t<=40;t++){
    f.age=f.duration*t/40
    const cam=fallCamera(f)
    assert(cam.flat().every(Number.isFinite))
    assert(clear(cam[3]),JSON.stringify([arena,i,t,cam[3]]))
    near(dot(cam[0],cam[1]),0);near(dot(cam[2],cam[2]),1)
   }
   near(f.end[1],supportBelow(f.end)+.158)
  }
  assert(count>250)
  console.log('PASS',count,'sweeps across ground, raised surfaces, lean and crouch')
 }
 for(const hz of [30,60,144,280]){
  const m=new Match({...defaults,arena:0,bots:2},()=>{},rng(966))
  m.reset('blitz')
  m.p.ads=1;m.p.recoil=.09;m.p.peek=.63
  m.input('Mouse0',true);m.eliminate()
  const old=m.p
  assert(!m.finished&&!m.fire&&old.down)
  const fall=m.death
  assert(fall.end[2]>fall.eye[2]+.7)
  while(m.time<1)m.advance(1/hz)
  assert(m.death&&m.p===old&&m.p.hp===0)
  near(fall.cam[3][1],.158)
  assert.equal(respawnDelay,3)
  while(m.time<3-1.5/hz)m.advance(1/hz)
  assert(m.p===old&&m.p.down>0)
  while(m.time<3+1/hz)m.advance(1/hz)
  assert(!m.death&&!m.finished&&m.p!==old&&m.p.hp===100&&m.p.guard>0)
  m.input('Mouse0',true);assert(m.fire)
  assert.equal(m.stats.deaths,1)
  m.time=m.duration-.2;m.eliminate()
  for(let n=0;n<hz*2;n++)m.advance(1/hz)
  assert(m.finished&&m.time===m.duration&&m.death.age>m.death.duration)
  assert.equal(m.stats.deaths,2)
 }
 console.log('PASS Assault at 30/60/144/280 Hz, automatic respawn and final-second timeout')
})

// Match results stay immutable while background motion continues.
require('./core.cjs')(()=>{
 const options={...defaults}
 for(const mode of ['blitz','reflex','parkour','survival']){
 const m=new Match({...options,bots:4},()=>{},rng(67));m.reset(mode)
 m.finished=true;m.release()
 const frozen=JSON.stringify([m.time,m.stats,m.splits,m.results,m.wave])
 for(let i=0;i<120;i++)m.advanceOutro(1/30)
 assert.equal(frozen,JSON.stringify([m.time,m.stats,m.splits,m.results,m.wave]))
 assert(m.outro.clock>1&&m.outro.age>3.9)
 console.log(mode,'scores frozen, scene moving')
 }
})
