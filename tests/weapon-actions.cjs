// Input, animation and contact timings on the same clock as the offline build.
require('./core.cjs')(()=>{
 globalThis.options={...defaults,bots:0}
 const events=[]
 const m=new Match(options,name=>name!=='ricochet'&&events.push([name,m.time]),rng(28))
 const times=kind=>events.filter(([k])=>k===kind).map(([,t])=>t)
 const tap=k=>{m.input(k,true);m.input(k,false)}
 const near=(a,b)=>assert(abs(a-b)<.0043,a+' vs '+b)
 for(const hz of [60,144,280]){
  const step=t=>{while(t>1e-8){const dt=min(t,1/hz);m.advance(dt);t-=dt}}
  const equip=slot=>{
   m.reset('warmup');m.select(slot);step(1.1)
   events.length=0
   return m.p
  }
  for(const slot of [0,1,2,3,4]){
   equip(slot)
   m.input('Mouse2',true);step(.3)
   m.input('Mouse2',false);step(.3)
   assert.equal(times('aimIn').length,+(slot!==2))
   assert.equal(times('aimOut').length,+(slot!==2))
   if(slot===2)continue
   m.input('Mouse2',true);step(.1)
   m.release();step(.2)
   assert.equal(times('aimOut').length,1)
   m.input('Mouse2',true);step(.1);m.select(2);step(.8)
   assert.equal(times('aimOut').length,1)
   assert.equal(times('aimIn').length,3)
  }
  equip(3)
  m.input('Mouse0',true);step(.74);m.input('Mouse0',false)
  const burst=times('uzo')
  assert.equal(burst.length,10)
  burst.forEach((t,i)=>near(t-burst[0],i*.075))
  for(const held of [true,false]){
   for(const slot of [0,1,3,4]){
    const p=equip(slot)
    p.ammo=1
    m.input('Mouse0',true)
    if(!held)m.input('Mouse0',false)
    step(.65)
    assert.equal(m.stats.shots,1)
    const report=times(['shot','pistol','','uzo','showgun'][slot])
    near(times('open')[0]-report[0],gear[slot].delay)
    if(slot===1){
     step(1.5)
     assert.equal(p.ammo,12);assert.equal(m.stats.shots,1)
     assert.deepEqual(events.map(e=>e[0]),['pistol','slideBack','open','releaseCell','insert','ready'])
     near(times('ready')[0]-times('open')[0],1.095)
    }
    m.input('Mouse0',false)
   }
  }
  for(const slot of [0,3]){
   const p=equip(slot)
   tap('Mouse0')
   for(let i=0;i<1.3*hz;i++){m.advance(1/hz);assert(!p.settle&&!p.selector)}
   assert(!times('safety').length)
   tap('KeyB');step(.108)
   assert(p.semi&&p.selector)
   if(!slot){
    assert(p.settle>0)
    rigPose(p,m.time)
    const arm=sharedArms.pose.slice()
    const remain=p.settle
    p.settle=0;rigPose(p,m.time);p.settle=remain
    assert(arm.some((x,k)=>abs(x-sharedArms.pose[k])>.001))
   }
   step(.96);assert(!p.settle&&!p.selector)
   assert.equal(times('safety').length,1)
  }
  for(const slot of [0,1,3]){
   for(const dry of [false,true]){
    const p=equip(slot)
    p.ammo=dry?0:5
    const started=m.time
    tap('KeyR');step(p.reload+.1)
    const cues=['open','releaseCell','insert']
    if(dry&&slot===3)cues.push('smgPull')
    if(dry)cues.push('ready')
    assert.deepEqual(events.map(e=>e[0]),cues)
    if(slot===0){
     near(times('insert')[0]-started+.05,(dry?66:86)/(60*mpReloadRate))
     if(dry)near(times('ready')[0]-started+.11,99/(60*mpReloadRate))
    }
   }
  }
  for(const slot of [0,1,4]){equip(slot);tap("KeyF");step(3);assert.deepEqual(events,[])}
  equip(3);const startF=m.time;tap('KeyF');step(6.7)
  assert.deepEqual(events.map(e=>e[0]),["releaseCell","insert"])
  near(times('releaseCell')[0]-startF,90*6.6/168)
  near(times('insert')[0]-startF,130*6.6/168-.02)
  equip(3);tap('KeyF');step(2);m.select(4);step(5)
  assert.equal(times('insert').length+times('releaseCell').length,0)
  assert.equal(times('pumpCycle').length,1)
  const p=equip(4)
  tap('KeyB');assert(!p.selector&&!p.semi&&!events.length)
  m.input('Mouse0',true);step(3.91);m.input('Mouse0',false)
  assert.equal(times('showgun').length,7)
  for(const [i,t] of times('showgun').entries()){
   if(i)near(t-times('showgun')[0],i*.56)
   near(times('pumpCycle')[i]-t,.17)
  }
  step(gear[4].empty+.1)
  assert.equal(times('shellFeed').length,7)
  assert.equal(times('insert').length,7)
  times('insert').forEach((t,i)=>near(t-times('shellFeed')[i],.214))
  assert.equal(p.ammo,7)
  p.ammo=2;events.length=0;tap('KeyR');step(.44)
  tap('Mouse0');step(.071);m.select(1);step(.9)
  assert.deepEqual(events.map(e=>e[0]),['open','shellFeed','showgun','gxLift'])
  const run=equip(4)
  m.input('KeyW',true);m.input('ShiftLeft',true);step(.39)
  assert(run.rigRun>.75)
  const x=rigPose(run,m.time).tip
  step(.11);assert(hypot(...sub(x,rigPose(run,m.time).tip))>.005)
  m.input('Mouse2',true);step(.32);assert(run.rigRun<.001)
  {
   const blade=equip(2)
   const inspectStart=m.time
   tap('KeyF');assert(blade.spin>0);step(7.90);assert(blade.spin>0);step(.06);assert(!blade.spin)
   assert.deepEqual(events.map(e=>e[0]),butterflyContacts.map(([,cue])=>cue))
   const seconds=butterflyContacts.map(([at])=>at)
   seconds.splice(-2,2,6.661,7.320)
   events.forEach(([,t],i)=>near(t-inspectStart,seconds[i]))
  }
  equip(2);tap('KeyF');step(.4);m.select(0);step(6)
  assert.deepEqual(events.map(e=>e[0]),['bfOpen','mpLift'])
  equip(2);tap('KeyF');step(.4);tap('Mouse0');step(6)
  assert.deepEqual(events.map(e=>e[0]),['bfOpen','swipe'])
  m.reset('reflex');m.select(4);assert(!m.p.semi)
  console.log('PASS',hz,'Hz, fire, empty and tactical reloads, selectors, pump, sprint, interruption and knife inspection')
 }
})
