// Source-clock and input regressions specific to the 0.12.6 loadout.
require('./core.cjs')(()=>{
 globalThis.options={...defaults,bots:0}
 const close=(x,y,e=1e-5)=>assert(abs(x-y)<e,x+' vs '+y)
 const events=[],m=new Match(options,name=>events.push(name),rng(713))
 const input=(key,on=true)=>m.input(key,on)
 const tap=key=>{input(key);input(key,false)}
 const step=(t,hz=240)=>{while(t>1e-8){const dt=min(t,1/hz);m.advance(dt);t-=dt}}
 function equip(slot){
  m.reset('warmup');m.select(slot);step(max(1,drawTime(slot,options))+.002)
  assert.equal(m.p.equip,0)
  events.length=0
  return m.p
 }
 const d=loadout.sg
 assert.deepEqual(Object.keys(d.clips).sort(),['Hide','Reload','ReloadEnd','ReloadStart','Shoot','Take','Watch'])
 assert.deepEqual(d.bones,[99,101,103])
 for(const [a,b] of [['Take','Shoot'],['Shoot','Shoot'],['Shoot','Watch'],['Watch','Shoot'],['Shoot','ReloadStart'],['ReloadStart','Reload'],['Reload','Reload'],['Reload','ReloadEnd'],['ReloadEnd','Shoot']]){
  sampleRig(d,a,d.clips[a][2]);matrices125(d)
  const arm=sharedArms.pose.slice(),gun=d.mesh.pose.slice(0,24)
  sampleRig(d,b,0);matrices125(d)
  for(const [x,y] of [[arm,sharedArms.pose],[gun,d.mesh.pose]])
   for(let i=0;i<x.length;i++)close(x[i],y[i],.001)
 }
 m.reset('warmup');tap('Digit5')
 for(const clip of ['Take','Watch']){
  if(clip==='Watch')tap('KeyF')
  step(.27);const p=m.p
  rigPose(p,m.time)
  const pose=d.mesh.pose.slice(0,24)
  if(clip==='Take')sampleRig(d,clip,d.clips.Take[2]-p.equip)
  else pumpWatch(d,d.clips.Watch[2]-p.check)
  matrices125(d)
  assert.deepEqual(pose,d.mesh.pose.slice(0,24))
  step(d.clips[clip][2]-.26)
 }
 console.log('PASS Take on 5, Watch on F, continuous receiver, pump and arms at nine clip boundaries')
 for(const hz of [60,144,280]){
  for(const slot of [0,1,3,4]){
   const p=equip(slot),delay=gear[slot].delay
   if(slot===4){
    tap('KeyB');assert(!p.selector&&!p.semi)
    input('Mouse0');step(delay*2.45,hz);input('Mouse0',false)
    assert.equal(m.stats.shots,3)
    continue
   }
   if(!p.semi){tap('KeyB');step(.4)}
   assert(p.semi)
   input('Mouse0');step(delay*1.1,hz);input('Mouse0');step(delay,hz)
   assert.equal(m.stats.shots,1);input('Mouse0',false)
   tap('Mouse0');step(delay+.04,hz);assert.equal(m.stats.shots,2)
   tap('KeyB')
   if(slot===1){
    assert(p.semi&&!p.selector)
    input('Mouse0');step(delay*3.2,hz);input('Mouse0',false)
    assert.equal(m.stats.shots,3)
    continue
   }
   step(.4);assert(!p.semi)
   input('Mouse0');step(delay*2.45,hz);input('Mouse0',false)
   assert.equal(m.stats.shots,5);assert.equal(p.ammo,gear[slot].max-5)
   step(delay,hz);tap('KeyB');step(.4)
   tap('Digit3');step(.9);tap('Digit'+(slot+1));step(drawTime(slot,options)+.002)
   assert.equal(p.slot,slot);assert.equal(p.equip,0)
   assert(p.semi)
  }
  for(const delta of [-.008,.008]){
   const p=equip(4);p.ammo=3;tap('KeyR')
   step(shellAt(1)+delta,hz)
   rigPose(p,m.time)
   assert.equal(d.tmp[55*8+7]>0,delta<0)
   tap('Mouse0');step(1/hz,hz)
   assert(!p.reload&&p.rigShot>0&&m.stats.shots===1)
   assert.equal(p.ammo,delta<0?3:4)
   rigPose(p,m.time);assert.equal(d.tmp[55*8+7],0)
   step(2,hz)
   assert.equal(events.filter(e=>e==='insert').length,delta<0?1:2)
  }
  const shotgun=equip(4)
  shotgun.ammo=0;tap('KeyR');input('Mouse0')
  step(shellAt(0)-.01,hz);assert.equal(m.stats.shots,0)
  step(.025,hz);assert.equal(m.stats.shots,1);assert.equal(shotgun.ammo,0)
  assert(!shotgun.reload);input('Mouse0',false)
  assert(events.indexOf('insert')<events.indexOf('showgun'))
  for(const dry of [0,1]){
   const p=equip(3);p.ammo=dry?0:7;tap('KeyR')
   const clip=dry?10:9,rate=dry?36:30
   const elapsedEnd=p.reload
   for(let t=1/hz;t<elapsedEnd-1e-8;t+=1/hz){
    m.advance(1/hz)
    uzoFrame(p)
    if(t>.14&&t<elapsedEnd-.22){
     const sampled=uzoPose.slice()
     uzoSample(clip,t*rate/armory.uzo.clips[clip][1])
     for(let i=0;i<sampled.length;i++)close(sampled[i],uzoPose[i],.00003)
    }
   }
   assert(p.reload>0&&p.reload<=1/hz+1e-7&&p.ammo===(dry?0:7))
   m.advance(p.reload)
   assert.equal(p.ammo,32)
   const mp=equip(0);mp.ammo=dry?0:1;tap('KeyR')
   const fullTime=(dry?155:130)/60/1.16
   close(mp.reload,fullTime)
   step(fullTime-.01,hz);assert(mp.reload>0&&mp.ammo<30)
   step(.02,hz);assert.equal(mp.ammo,30)
  }
 }
 console.log('PASS per-slot B, semi/hold, shell cancellation on either side of seat, empty auto, UZO source matrices, MP7 clocks at 60/144/280 Hz')
 assert(9*pelletPower(5,false)>200&&pelletPower(14,false)>pelletPower(24,false)&&9*pelletPower(28,false)<50)
 assert.equal(gear[2].name,"KELEBEK");close(butterflyRate/1.5,1.2)
 close(walkSpeed,6.05);close(sprintSpeed,8.8)
 console.log('PASS damage falloff, default Kelebek, inspection speed and movement settings')
})
