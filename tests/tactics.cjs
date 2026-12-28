// Black-box spawn checks project independent samples of the bot into the camera.
require('./core.cjs')(()=>{
 let groups=0,total=0
 function check(m,b){
  const cam=cameraOf(m.p),o=cam[3]
  const half=tan((m.options.fov+3.2*m.p.boost)*rad/2)*mix(1,.57,m.p.ads)
  assert(!b.pending&&gap(m.p,b)>=max(10,.39*hypot(...limits)))
  assert(!groundCover.some(w=>inside(b,w,.35)))
  for(const h of [.1,1.37,1.92])for(const shift of [-.37,0,.37]){
   const ray=add(sub([b.x,h,b.z],o),mul(cam[0],shift))
   if(abs(dot(ray,cam[0]))<=-dot(ray,cam[2])*half)
    assert(barrier(o,ray)<1,JSON.stringify([m.map,m.mode,m.level,o,b.x,b.z,h,shift]))
  }
  total++
 }
 for(const arena of [0,1,2])for(const difficulty of [1,2]){
  const events=[]
  const m=new Match({...defaults,bots:10,difficulty,arena},name=>{
   if(name==='enemy')events.push(m.time)
  },rng(128+arena))
  for(const mode of ['blitz','warmup','survival']){
   m.reset(mode,true)
   if(m.countdown)m.advance(.1)
   if(m.countdown){assert.equal(m.bots.length,0);m.countdown=0;activateRound(m)}
   for(const b of m.bots)check(m,b)
   for(let i=0;i<16;i++){
    const a=spawnFloor[(i*131)%spawnFloor.length]
    Object.assign(m.p,{x:a.x,z:a.z,y:i%4===0?3:0,peek:(i%3)-1,yaw:i*1.654,pitch:i%4===0?-.58:.02,crouch:i%2})
    m.options.fov=i%2?120:85
    m.bots=[]
    if(m.survival){m.wave=7;beginWave(m)}
    else{m.resizeBots(3);m.resizeBots(10)}
    assert.equal(m.bots.length,m.survival?9:10)
    for(const b of m.bots){
     check(m,b)
     for(const other of m.bots)if(other!==b)assert(gap(b,other)>=3.5)
    }
    if(!m.survival){
     const b=m.bots[2];b.wait=.001
     m.enemy(b,.002,eyePos(m.p));check(m,b)
    }
    groups++
   }
   m.options.fov=100
   m.reset(mode);events.length=0
   if(m.survival){m.wave=7;beginWave(m)}
   let pressure=0,flanks=0
   for(let i=0;i<60*11&&!m.finished;i++){
    if(i%90===0){m.release();m.input(i%180?'KeyD':'KeyA',true)}
    m.advance(1/60)
    // Assault keeps simulating patrols during the three-second fall. They
    // must not track the fallen camera. Measure crowding only in combat.
    if(m.death){
     for(const b of m.bots)assert(!b.sees&&!b.wind)
    }else if(m.bots.filter(b=>gap(b,m.p)<5).length>=2)pressure++
    if(m.bots.some(b=>b.stage==='flank'))flanks++
    for(const b of m.bots)assert(Number.isFinite(b.x+b.z+b.yaw))
   }
   if(mode==='warmup')assert(!events.length&&m.p.hp===100)
   else{
    assert(events.length,JSON.stringify([arena,difficulty,mode]))
    for(let i=1;i<events.length;i++)assert(events[i]-events[i-1]>.32)
   }
   assert(pressure<60)
   console.log('PASS',arenas[arena].name,mode,difficulty,'shots',events.length,'flank frames',flanks,'crowd frames',pressure)
  }
  for(const mode of ['reflex','parkour']){
   m.reset(mode);m.advance(.1);assert(!m.bots.length)
  }
  // Two different concealed motions must produce the same search and yaw.
  const start=spawnFloor.find(a=>!visibleFrom(a,eyePos(player())))
  const hidden=spawnFloor.filter(a=>!visibleFrom(start,[a.x,1.62,a.z]))
  function blind(point){
   const game=new Match({...defaults,arena,difficulty,bots:0},()=>{},rng(333))
   const b=bot(start.x,start.z,0)
   game.bots=[b];b.lastSeen={x:1,y:1.62,z:9,time:0}
   Object.assign(game.p,{x:point.x,z:point.z})
   game.enemy(b,.004,eyePos(game.p))
   assert(!b.sees&&!b.wind)
   const state=[b.yaw,b.vx,b.vz,b.path,b.lastSeen]
   game.time=game.skill.memory+.01;think(game,b,eyePos(game.p));assert(!b.lastSeen)
   return state
  }
  assert.deepEqual(blind(hidden[0]),blind(hidden.at(-1)))
  m.reset('warmup');m.bots=[bot(0,7,0)]
  m.advance(.1);assert.equal(m.bots[0].stage,'retreat')
  assert(m.bots[0].vz<0)
 }
 console.log('PASS',groups,'spawn groups,',total,'placements, memory expiry and retreats')
})

// A blocked wind-up cannot survive until the next peek. The observer must
// investigate the old contact and take fresh reaction time after reacquisition.
require('./core.cjs')(()=>{
 assert.deepEqual([0,1,2].map(botLevel),[1,1,2])
 for(let wave=2;wave<=8;wave++){
  const prev=profileFor(2,'survival',wave-1),now=profileFor(2,'survival',wave)
  assert(now.error<prev.error&&now.wind<prev.wind&&now.reportDelay<prev.reportDelay)
  assert(now.decision<prev.decision&&now.ready<prev.ready&&now.interval<prev.interval)
  assert(profileFor(1,'survival',wave)===normalBots)
 }
 for(const arena of [0,1,2])for(const difficulty of [1,2]){
  const fire=[]
  const m=new Match({...defaults,arena,difficulty,bots:0},event=>{
   if(event==='enemy')fire.push(m.time)
  },rng(389))
  m.reset('survival');m.wave=7;beginWave(m)
  const place=spawnFloor.find(a=>gap(a,m.p)>10&&gap(a,m.p)<14&&visibleFrom(a,eyePos(m.p)))
  const b=bot(place.x,place.z,0)
  m.bots=[b];m.p.guard=0;b.cool=0;b.planAt=10
  const step=()=>{m.time+=1/240;m.enemy(b,1/240,eyePos(m.p))}
  for(let i=0;i<240&&!b.wind;i++)step()
  assert(b.wind>0)
  const seen=b.lastSeen,spot=spawnFloor.find(a=>!visibleFrom(b,[a.x,1.62,a.z]))
  m.p.x=spot.x;m.p.z=spot.z
  for(let i=0;i<24;i++)step()
  assert(!b.sees&&!b.mark&&!b.wind&&!fire.length)
  assert.equal(b.lastSeen,seen)
  assert(['search','flank'].includes(b.stage))
  const reappear=m.time
  m.p=player()
  for(let i=0;i<240&&!fire.length;i++)step()
  assert(fire.length===1&&fire[0]-reappear>=.20)
  assert(m.p.hp>=83)
  console.log('PASS',arenas[arena].name,difficulty,'interrupted shot, re-peek delay',Math.round((fire[0]-reappear)*1000),'ms')
  const bands=[0,0,0]
  for(let i=0;i<20;i++)for(const site of wavePositions(m,9)){
   const range=gap(m.p,site)/safeRange
   bands[range<1.35?0:range<1.88?1:2]++
  }
  assert(bands.every(n=>n>10))
  console.log('PASS near, middle and far spawns',bands)
 }
})
