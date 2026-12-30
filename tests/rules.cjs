require('./core.cjs')(()=>{
 const msec=(m,ms,hz=144)=>{for(let left=ms/1000;left>1e-9;left-=1/hz)m.advance(min(left,1/hz))}
 const make=(arena,mode,extra={},emit=()=>{})=>{
  const m=new Match({...defaults,arena,...extra},emit,rng(553))
  m.reset(mode);return m
 }
 for(let arena=0;arena<3;arena++){
  {
   const m=make(arena,'reflex')
   assert(!m.bots.length)
   assert.equal(m.rounds,24)
   m.select(2);assert.equal(m.p.slot,0)
   for(let i=0;i<m.rounds;i++){
    for(let n=0;!m.target&&n<200;n++)m.advance(.02)
    assert(m.target,'no visible target '+arena+' '+i)
    assert.equal(m.target.stage,Math.floor(i/8))
    const p=m.p,o=eyePos(p),first=m.target.at
    assert(barrier(o,sub(first,o))>=1)
    msec(m,240)
    assert(m.target)
    const d=sub(m.target.at,o)
    if(i>=8&&i<16)assert(hypot(...sub(first,m.target.at))>.035)
    const yaw=atan2(-d[0],-d[2]),pitch=atan2(d[1],hypot(d[0],d[2]))
    m.look((p.yaw-yaw)/(.022*rad*defaults.sens),(p.pitch+p.recoil-pitch)/(.022*rad*defaults.sens))
    m.input('Mouse0',true);m.advance(1/144);m.input('Mouse0',false)
    assert.equal(m.trials,i+1)
   }
   assert(m.finished&&m.cleared&&m.stats.hits===m.rounds)
   assert.equal(m.stats.first,24)
   assert(m.results.every(x=>x!==null))
   assert.equal(m.p.ammo,capacity-8)
   const t=m.time;m.advance(.1);assert.equal(m.time,t)
   m.reset('reflex')
   msec(m,52000,60);assert(m.finished&&m.stats.hits===0&&m.results.length===24)
   m.reset('reflex')
   msec(m,610);m.p.pitch=-1.45;m.input('Mouse0',true);msec(m,290)
   assert.equal(m.stats.shots,1);assert.equal(m.trials,0)
   m.input('Mouse0',false)
   m.reset('reflex');m.trials=16;msec(m,610);m.p.pitch=-1.45;m.shoot()
   assert.equal(m.trials,17);assert.equal(m.results[0],null)
   console.log('PASS',arenas[arena].name,'three reflex sets, movement, timeout, correction and single shot')
  }
  const m=make(arena,'survival',{bots:0})
  let total=0
  for(let wave=1;wave<=waveCount;wave++){
   assert.equal(m.wave,wave);assert.equal(m.bots.length,1+wave)
   for(const b of m.bots){
    assert(!cover.some(c=>inside(b,c,.35)))
    // Isolate wave scheduling from the separate hit/respawn checks.
    b.wait=.73;total++
   }
   m.advance(.02)
   if(wave!==waveCount){
    assert(m.nextWave>m.time)
    msec(m,2100);assert(m.bots.every(b=>b.wait))
    msec(m,250)
   }
  }
  assert.equal(total,44);assert(m.cleared&&m.finished)
  m.reset('survival');msec(m,65000,60)
  assert(m.finished&&!m.cleared&&m.stats.deaths===1&&m.wave===1)
  console.log('PASS',arenas[arena].name,'eight waves, defeat and no respawn')
  for(const difficulty of [1,2]){
   const m=make(arena,'warmup',{bots:10,difficulty,intelligence:0})
   const phases=new Set()
   for(let n=0;n<20*60;n++){
    if(n%100===0)m.input(n%200?'KeyA':'KeyD',true)
    if(n%100===34)m.release()
    m.advance(1/60)
    for(const b of m.bots){
     phases.add(b.stage)
     assert(!cover.some(c=>inside(b,c,.349)))
     assert(Number.isFinite(b.x+b.z+b.yaw))
    }
   }
   assert.equal(m.p.hp,100)
   assert.equal(phases.has('peek'),true)
   assert.equal(phases.has('hold'),true)
  }
  console.log('PASS',arenas[arena].name,'intelligence, sight and collisions')
 }
 const cues=[],m=make(0,'warmup',{},(...a)=>cues.push(a))
 soundAt(m,'botStep',4,11);soundAt(m,'botStep',-4,11);soundAt(m,'botStep',8,11);soundAt(m,'botStep',4,11,true)
 assert(cues[0][1]>.9&&cues[1][1]<-.9&&cues[2][2]<cues[0][2]&&cues[3][2]<cues[0][2])
 for(const hz of [60,144,240,280]){
  for(const reverse of [false,true]){
   const m=make(0,'warmup',{bots:0}),p=m.p
   p.vx=6.64;p.instability=.64
   if(reverse)m.input('KeyA',true)
   let t=0
   while(p.vx>.1&&t<.25){m.advance(1/hz);t+=1/hz}
   assert(reverse?t<.06:t>.08)
   if(reverse){m.input('KeyA',false);msec(m,15,hz);assert(spreadRadius(p)<.002)}
   m.queueJump();msec(m,310,hz)
   assert(spreadRadius(p)>.065)
   msec(m,343,hz);assert(p.ground&&p.landing>.4)
   msec(m,240,hz);assert(spreadRadius(p)<.002)
  }
 }
 console.log('PASS stereo, falloff, occlusion, counter braking, jump and recovery')
})

require('./core.cjs')(()=>{
 const m=new Match({...defaults,bots:0,duration:60},()=>{},rng(78))
 function hit(time){
  m.time=time;m.p=player();m.p.pitch=-.10
  const b=bot(0,8,0);b.hp=1;m.bots=[b]
  m.shoot();assert(b.wait)
 }
 hit(1);hit(2);hit(3)
 assert.equal(m.stats.score,100+125+150+100)
 assert.equal(m.stats.bonus,100)
 m.bots=[]
 for(let i=0;i<30;i++)m.advance(.1)
 hit(49.99)
 assert.equal(m.stats.chain,1);assert.equal(m.stats.bonus,100)
 hit(50.2);hit(51)
 assert.equal(m.stats.bonus,300)
 assert.equal(m.stats.score,1050)
 console.log('PASS Akın streak milestones, timeout and stacking finale bonus')
 const pressure=[]
 for(const difficulty of [1,2]){
  const m=new Match({...defaults,bots:0,difficulty},()=>{},rng(215))
  const p=m.p
  let landed=0,damage=0
  for(let i=0;i<200;i++){
   const b=bot(0,1,1)
   Object.assign(b,{cool:0,sees:true,nextThink:100,change:1})
   m.bots=[b];p.hp=100
   m.enemy(b,.001,eyePos(p))
   assert(b.wind>0)
   b.wind=.0001
   m.enemy(b,.001,eyePos(p))
   if(p.hp<100)landed++
   damage+=100-p.hp
  }
  pressure.push({landed,damage})
 }
 for(let i=0;i<pressure.length-1;i++){
  assert(pressure[i].landed<pressure[i+1].landed)
  assert(pressure[i].damage<pressure[i+1].damage)
 }
 console.log('PASS fixed open sight line, landed shots per 200 across difficulties',pressure.map(q=>q.landed))
})
