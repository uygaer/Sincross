// node tests/simulation.cjs
const fs=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const source=['geometry','arena','landscape','aretias','dock','boztepe','models','armory-data','armory','loadout-data','karambit-data','loadout','modes','tactics','simulation','death','controls'].map(f=>require('./source.cjs').read('src/'+f+'.js')).join('\n')
const api=new Function(source+'\nreturn {Match,sprintSpeed,defaults,trace,rayBox,movement,cover,limits,rng,capacity,roundTime,spawns,grid,inside,barrier,player,slideMove,gear,eyePos,cameraOf,remap,actionFor,factoryKeys}')()
const {Match,sprintSpeed,defaults,trace,movement,cover,limits,rng,capacity,spawns,inside,player,slideMove}=api
const match=new Match({...defaults},()=>{},rng(22))
let passed=0
function test(name,fn){fn();console.log('PASS',name);passed++}
function step(t){for(let i=0;i<Math.round(t*240);i++)match.tick(1/240)}
test('all spawn points clear',()=>{
 for(const [x,z] of spawns)assert(!cover.some(wall=>inside({x,z},wall,.35)))
})
test('head, torso, miss and occlusion',()=>{
 const b={x:0,z:4,step:0,pace:0,yaw:0}
 const fire=(x,y)=>trace([x,y,10],[0,0,-1],[{...b,x}])
 assert(fire(0,1.68).critical);assert(fire(0,1.2).target&&!fire(0,1.2).critical)
 assert(!fire(0,2.2).target);assert(!fire(-7,1.68).target)
})
test('diagonal cap and ground braking',()=>{
 const p=player(),keys=new Set(['KeyW','KeyD'])
 for(let i=0;i<72;i++)movement(p,keys,false,1/240)
 assert(Math.hypot(p.vx,p.vz)<=6.65)
 keys.clear()
 for(let i=0;i<24;i++)movement(p,keys,false,1/240)
 assert(Math.hypot(p.vx,p.vz)<.3)
})
test('sprint, slide, jump, land',()=>{
 const p=player(),k=new Set(['KeyW','ShiftLeft'])
 p.x=-.55 // Open lane beside the short crate
 for(let i=0;i<80;i++)movement(p,k,false,1/240)
 k.add('KeyC');movement(p,k,false,1/240);assert(p.slide>0&&p.vz< -9)
 p.jump=.1;k.clear()
 for(let i=0;i<80;i++)movement(p,k,false,1/240)
 assert(p.y>1.16)
 for(let i=0;i<160;i++)movement(p,k,false,1/240)
 assert(p.ground&&p.y===0)
})
test('solid wall and low cover clearance',()=>{
 const a={x:-7,y:0,z:10}
 for(let i=0;i<45;i++)slideMove(a,0,-.08,.315)
 assert(a.z>=8.564)
 const b={x:6,y:1.2,z:10}
 for(let i=0;i<45;i++)slideMove(b,0,-.08,.315)
 assert(b.z<7)
})
test('one critical hit and energy refund',()=>{
 match.reset('warmup')
 match.bots=match.bots.slice(0,1)
 Object.assign(match.bots[0],{x:0,z:5})
 match.p.pitch=.015;match.p.slide=.4;match.keys.add('KeyC');match.p.ammo=11
 match.tap=true;step(1/240)
 assert.equal(match.stats.kills,1);assert.equal(match.stats.heads,1);assert.equal(match.p.ammo,16)
 step(3);assert.equal(match.stats.chain,1);assert.equal(match.chain,0);assert.equal(match.bots[0].wait,0)
})
test('three normal hits and elimination chain',()=>{
 match.reset('warmup')
 match.bots=match.bots.slice(0,1)
 for(let i=0;i<2;i++){
  const b=match.bots[0]
  Object.assign(b,{wait:0,hp:100,x:0,z:5})
  for(let j=0;j<3;j++){
   match.p.pitch=-.062;match.p.recoil=0;match.shoot()
  }
 }
 assert.equal(match.stats.kills,2);assert.equal(match.stats.peak,2);assert.equal(match.stats.score,225)
})
test('energy depletion, auto reload and ADS',()=>{
 match.reset('warmup')
 match.p.ammo=1;match.tap=true;step(.2)
 assert(match.p.reload>0)
 step(2.9);assert.equal(match.p.ammo,capacity)
 match.aim=true;step(.22);assert(match.p.ads>.99)
})
test('warm-up is untimed, all bots stay on navigable ground',()=>{
 match.reset('warmup')
 for(let i=0;i<96;i++){
  step(1)
  for(const b of match.bots)assert(!cover.some(wall=>inside(b,wall,.349)))
 }
 assert(!match.finished&&match.p.hp===100)
})
test('90-second run, counterfire, respawn and finish',()=>{
 match.reset('blitz');step(90.1)
 assert(match.finished&&match.stats.deaths>0)
 const time=match.time;step(1);assert(match.time===time)
})
const {gear,eyePos,cameraOf,remap,actionFor,factoryKeys}=api
test('peek left/right, hold and reset',()=>{
 match.reset('warmup');match.input('KeyQ',true);step(.24)
 assert(eyePos(match.p)[0]<-.31&&eyePos(match.p)[0]>=-.321&&match.p.x===0)
 match.input('KeyQ',false);match.input('KeyE',true);step(.24)
 assert(eyePos(match.p)[0]>.31&&eyePos(match.p)[0]<=.321)
 match.input('KeyE',false);step(.27)
 assert(Math.abs(eyePos(match.p)[0])<.01)
})
test('peek cannot enter wall or exit court',()=>{
 const p=player()
 Object.assign(p,{x:-4.68,z:7,peek:-1})
 assert(eyePos(p)[0]>=-4.876)
 Object.assign(p,{x:limits[0]-.32,z:7,peek:1})
 assert(eyePos(p)[0]<=limits[0]-.14)
})
test('toggle direction and pause reset',()=>{
 match.reset('warmup');match.options.togglePeek=true
 const tap=k=>{match.input(k,true);match.input(k,false);step(.25)}
 tap('KeyQ');assert(match.p.peek<-.98)
 tap('KeyE');assert(match.p.peek>.98)
 tap('KeyE');assert(Math.abs(match.p.peek)<.01)
 tap('KeyQ');match.release();step(.25);assert(Math.abs(match.p.peek)<.01)
 match.options.togglePeek=false
})
test('all controls rebind, swap conflict and restore',()=>{
 const local={...factoryKeys}
 for(const key of Object.keys(local)){
  remap(local,key,'KeyB');assert.equal(actionFor(local,'KeyB'),key)
  remap(local,key,key)
 }
 remap(local,'KeyW','Mouse0')
 assert.equal(actionFor(local,'KeyW'),'Mouse0')
 assert.equal(actionFor(local,'Mouse0'),'KeyW')
 assert.equal(new Set(Object.values(local)).size,Object.keys(local).length)
 assert.equal(factoryKeys.KeyW,'KeyW')
})
test('independent energy and reload cancel during switch',()=>{
 match.reset('warmup')
 match.p.ammo=7;match.reload();step(.2);match.input('Digit2',true);step(gear[1].draw+.01)
 assert.equal(match.p.ammo,12);assert.equal(match.p.reload,0)
 match.input('Mouse0',true);step(.55);match.input('Mouse0',false)
 assert.equal(match.p.ammo,11);assert.equal(match.stats.shots,1)
 match.input('Digit1',true);step(.4);assert.equal(match.p.ammo,7)
 match.input('Digit2',true);step(gear[1].draw+.01);assert.equal(match.p.ammo,11)
 match.reload();step(1.6);assert.equal(match.p.ammo,gear[1].max)
})
test('pistol damage, ADS and rapid selection',()=>{
 match.reset('warmup')
 match.select(2);match.select(0);match.select(1)
 match.input('Mouse2',true);step(gear[1].draw+.17)
 assert(match.p.ads>.98&&match.p.slot===1)
 const b=match.bots[0];b.x=0;b.z=6;match.p.pitch=-.074
 match.shoot();assert.equal(b.hp,44)
 match.p.recoil=0;match.shoot();assert.equal(match.stats.kills,1)
})
test('knife draw, spin, no reload, and no long-range hits',()=>{
 match.reset('warmup');match.input('Digit3',true)
 assert(match.p.equip>0);step(.34);match.input('KeyF',true)
 assert(match.p.spin>0&&match.p.equip>0);step(.31);match.input('KeyF',true)
 assert(match.p.spin>0);match.reload();assert(!match.p.reload)
 const b=match.bots[0];b.x=0;b.z=6
 match.shoot();assert(!match.p.spin&&match.p.slash>0&&b.hp===100)
 assert.equal(match.fx.filter(f=>f.end).length,0)
})
test('knife reach respects cover and proximity',()=>{
 match.reset('warmup');match.options.stationary=true;match.select(2);step(.65)
 const b=match.bots[0]
 Object.assign(match.p,{x:-4.68,z:7,yaw:.43,crouch:0,pitch:0})
 Object.assign(b,{x:-5.41,z:5.38})
 match.p.pitch=-.17
 match.shoot();step(.45);assert.equal(b.hp,100)
 match.p.x=0;match.p.yaw=0;b.x=0;b.z=5.45;match.p.pitch=-.14
 match.shoot();step(.1);assert.equal(b.hp,100);step(.35);assert.equal(b.hp,50)
 match.shoot();step(.14);assert(b.wait>0&&match.stats.kills===1);match.options.stationary=false
})
test('oval hit shape rejects empty space above shoulder',()=>{
 const b={x:0,z:5,step:0,pace:0,yaw:0}
 assert.equal(trace([.19,1.7,10],[0,0,-1],[b]).target,null)
 assert(trace([0,1.7,10],[0,0,-1],[b]).critical)
})
test('slide hop reaches the low crate without holding W',()=>{
 const p=player(),k=new Set(['KeyW','ShiftLeft'])
 for(let i=0;i<80;i++)movement(p,k,false,1/240)
 k.add('KeyC');movement(p,k,false,1/240);k.clear();p.jump=.1
 for(let i=0;i<240;i++)movement(p,k,false,1/240)
 assert(p.ground&&p.y===.94&&Math.abs(p.z-2.835)<.04)
})
test('release W mid-air and keep velocity through a buffered hop',()=>{
 for(const rate of [60,144,240,280]){
  const p=Object.assign(player(),{x:-.55,vz:-6.64,jump:.125})
  const k=new Set()
  for(let i=0;i<Math.ceil(rate*.74);i++){
   if(i===Math.round(.63*rate))p.jump=.125
   movement(p,k,false,1/rate)
   assert.equal(p.vz,-6.64)
  }
  assert(!p.ground&&p.vy>0)
 }
})
test('strafe with A/D steers without killing forward motion',()=>{
 for(const dir of [-1,1]){
  const p=Object.assign(player(),{jump:.125,vz:-6.64})
  const keys=new Set([dir===1?'KeyD':'KeyA'])
  for(let i=0;i<35;i++)movement(p,keys,false,1/240)
  assert(Math.abs(p.vx*dir-1.18)<1e-6&&p.vz===-6.64)
  for(let i=0;i<75;i++){
   p.yaw-=dir*.012;movement(p,keys,false,1/240)
  }
  assert(p.vx*dir>6&&Math.hypot(p.vx,p.vz)<=10.560001)
 }
})
test('a wall removes only the blocked component in flight',()=>{
 const p=Object.assign(player(),{x:limits[0]-.33,y:.6,vx:4,vz:-6,ground:false})
 movement(p,new Set(),false,1/120)
 assert.equal(p.vx,0);assert.equal(p.vz,-6)
})
test('5.5 degree peek, including ADS, fixed roll and rapid reversal',()=>{
 const p=player(),keys=new Set(['KeyE'])
 const degrees=()=>Math.asin(cameraOf(p)[1][0])*180/Math.PI
 for(let i=0;i<80;i++)movement(p,keys,false,1/240)
 assert(Math.abs(degrees()-5.5)<.02)
 for(let i=0;i<80;i++)movement(p,keys,true,1/240)
 assert(Math.abs(degrees()-5.5)<.02)
 movement(p,keys,true,1/240);assert(Math.abs(degrees()-5.5)<.02&&eyePos(p)[0]>.31)
 keys.clear();keys.add('KeyQ')
 for(let i=0;i<90;i++){movement(p,keys,false,1/240);assert(Math.abs(degrees())<=5.501)}
 assert(degrees()<-5.49)
})
test('unlimited ammo cancels reload, survives switching and turns off',()=>{
 match.reset('warmup');match.p.ammo=0;match.reload();assert(match.p.reload>0)
 match.options.unlimited=true;match.syncAmmo()
 assert(!match.p.reload&&match.usedUnlimited)
 match.input('Mouse0',true);step(3);match.input('Mouse0',false)
 assert(match.stats.shots>30&&match.p.ammo===30&&!match.p.reload)
 match.select(1);step(gear[1].draw+.01)
 for(let i=0;i<14;i++){match.input('Mouse0',true);match.input('Mouse0',false);step(.19)}
 assert.equal(match.p.ammo,12)
 match.select(2);step(.65);assert(!match.p.equip&&!match.p.ammo)
 match.select(1);step(gear[1].draw+.01);match.options.unlimited=false;match.shoot()
 assert.equal(match.p.ammo,11);assert(match.usedUnlimited)
 match.reset('blitz');assert(!match.usedUnlimited)
})
test('counter-strafing stops faster than releasing movement',()=>{
 function stop(reverse){
  const p=Object.assign(player(),{vx:6.64}),keys=new Set(reverse?['KeyA']:[])
  let i=0
  while(p.vx>0&&i<64){movement(p,keys,false,1/240);i++}
  return i
 }
 assert(stop(true)<stop(false)&&stop(false)<30)
})
test('consistent hop and strafe path at different render intervals',()=>{
 // Run the simulation with the same substep limit as the game loop.
 const results=[]
 for(const hz of [60,144,240,280]){
  const trial=new Match({...defaults},()=>{},rng(31))
  trial.reset('warmup')
  const p=Object.assign(trial.p,{x:-3.5,z:12,vz:-6.64})
  trial.queueJump();trial.input('KeyD',true)
  let armed=false,hops=0
  for(let frame=0;frame<hz;frame++){
   trial.look(1.5/(hz*.022*defaults.sens*Math.PI/180),0)
   assert(Math.abs(p.yaw+1.5*(frame+1)/hz)<1e-8)
   if(!armed&&frame/hz>=.59){trial.queueJump();armed=true}
   const vy=p.vy
   trial.advance(1/hz)
   if(vy<=0&&p.vy>0)hops++
   assert(p.land===0&&p.impact===0)
  }
  assert.equal(hops,2)
  const speed=Math.hypot(p.vx,p.vz)
  assert(speed>7.6&&speed<9.1)
  results.push({hz,speed,x:p.x,z:p.z,y:p.y})
 }
 for(const r of results){
  const a=results[0]
  assert(Math.abs(r.speed-a.speed)<.06)
  assert(Math.hypot(r.x-a.x,r.y-a.y,r.z-a.z)<.07)
 }
 console.log('Simulated horizontal speed (60/144/240/280 Hz)',results.map(a=>a.speed.toFixed(3)))
})
test('scroll pulse must fall within the landing window',()=>{
 for(const [time,success] of [[.48,false],[.58,true]]){
  match.reset('warmup')
  match.queueJump();step(time);match.queueJump();step(.105+(success?0:.1))
  assert.equal(match.p.vy>0,success)
 }
})
test('sensitivity 1.2 translates mouse deltas directly',()=>{
 assert.equal(defaults.sens,1.2)
 match.reset('warmup');match.look(100,0)
 assert(Math.abs(match.p.yaw*180/Math.PI+2.64)<1e-7)
})
test('only MP7A1 among the first three eliminates a fresh bot in one head hit, knife body hits take two',()=>{
 for(const [slot,body,head] of [[0,36,100],[1,56,88],[2,50,80]]){
  for(const critical of [true,false]){
   const m=new Match({...defaults,bots:1},()=>{},rng(17))
   if(slot===2){m.options.stationary=true;m.reset('warmup')}
   Object.assign(m.p,{slot,pitch:critical?.054:-.28})
   const b=m.bots[0]
   Object.assign(b,{x:0,z:9.4})
   m.shoot()
   if(slot===2)m.advance(.14)
   assert.equal(m.critical,critical)
   assert.equal(b.hp,100-(critical?head:body))
   assert.equal(m.stats.kills,+(slot===0&&critical))
   if(slot===2){m.p.fireCD=0;m.shoot();m.advance(.14);assert.equal(m.stats.kills,1)}
  }
 }
})
test('crouch jump allows slow approaches and leaves eye height continuous at all three lips',()=>{
 const marked=cover.filter(w=>w[5])
 assert.equal(marked.length,3)
 for(const [x,z,w,depth,h] of marked)for(const hz of [60,144,240,280]){
  for(const [speed,duck,success] of [[6.64,true,true],[9.845,true,true],[6.64,false,false],[5.35,true,true]]){
   const m=new Match({...defaults,bots:0})
   const p=m.p
   Object.assign(p,{x:x-w/2-.315-speed*.307,z,vx:speed,jump:.1})
   let climbed=false
   for(let i=0;i<hz*.55;i++){
    if(i/hz>.08&&duck)m.keys.add('KeyC')
    const prev=api.eyePos(p)[1]
    m.advance(1/hz)
    if(p.ground&&p.y===h){
     if(!climbed)assert(Math.abs(api.eyePos(p)[1]-prev)<.092)
     climbed=true
    }
   }
   assert.equal(climbed,success,[x,z,speed,hz,duck,p.x,p.y].join('/'))
  }
 }
})
test('bhop cap applies on launch, in air and on a queued re-jump',()=>{
 for(const hz of [60,144,240,280]){
  const m=new Match({...defaults,bots:0}),p=m.p
  Object.assign(p,{x:-.8,z:13,vz:-11.55,jump:.1})
  for(let i=0;i<hz*.74;i++){
   if(i===Math.floor(.615*hz))m.queueJump()
   m.advance(1/hz)
   assert(Math.abs(Math.hypot(p.vx,p.vz)-10.56)<1e-7)
  }
  assert(!p.ground&&p.vy>0)
 }
})
test('ten bots spread on spawn, resolve overlap and stay clear of cover for 60s',()=>{
 const m=new Match({...defaults,bots:10},()=>{},rng(71))
 m.reset('warmup')
 let nearest=Infinity
 for(const b of m.bots){
  for(const a of m.bots)if(a!==b)assert(Math.hypot(a.x-b.x,a.z-b.z)>3)
 }
 const [a,b]=m.bots
 b.x=a.x;b.z=a.z
 for(let n=0;n<60*240;n++){
  if(n%480===90)m.bots[Math.floor(n/480)%10].wait=.05
  m.tick(1/240)
  for(const bot of m.bots){
   if(bot.wait)continue
   assert(!cover.some(c=>inside(bot,c,.3499)))
   for(const k of m.bots)if(k.id<bot.id&&!k.wait)
    nearest=Math.min(nearest,Math.hypot(bot.x-k.x,bot.z-k.z))
  }
 }
 console.log('Smallest center gap',nearest.toFixed(3))
 assert(nearest>1)
})
test('crouch-only avoids a slide at sprint speed, even when rebound',()=>{
 const bindings={...factoryKeys}
 remap(bindings,'ControlLeft','KeyX');remap(bindings,'KeyC','KeyG')
 for(const hz of [60,144,240,280]){
  const sprint=()=>{
   const m=new Match({...defaults,bots:0})
   m.input('KeyW',true);m.input('ShiftLeft',true)
   for(let i=0;i<Math.ceil(.25*hz);i++)m.advance(1/hz)
   assert(Math.abs(m.p.vz+sprintSpeed)<.001)
   return m
  }
  const a=sprint(),b=sprint()
  a.input(actionFor(bindings,'KeyX'),true)
  b.input(actionFor(bindings,'KeyG'),true)
  a.advance(1/hz);b.advance(1/hz)
  assert(!a.p.slide&&!a.p.slideCD&&Math.abs(a.p.vz)<sprintSpeed)
  assert(b.p.slide>0&&-b.p.vz>11&&-b.p.vz<=11.55)
  b.input('ControlLeft',true);b.advance(1/hz)
  assert(!b.p.slide)
  a.advance(.15)
  assert(a.p.crouch>.95&&Math.abs(a.p.vz+3.15)<.01)
 }
})
test('MP7A1 magazine, reload, names and bonus bounds',()=>{
 const m=new Match({...defaults,bots:0})
 assert.deepEqual(gear.map(g=>g.name),['MP7A1','GX-9','KELEBEK','UZO','SHOWGUN'])
 assert.equal(m.p.ammo,30)
 m.input('Mouse0',true)
 for(let i=0;i<28;i++)m.advance(.1)
 m.input('Mouse0',false)
 assert.equal(m.stats.shots,30);assert.equal(m.p.ammo,0)
 for(let i=0;i<29;i++)m.advance(.1)
 assert.equal(m.p.ammo,30);assert.equal(m.p.reload,0)
 m.select(1);assert.equal(m.p.ammo,12)
 m.select(0);assert.equal(m.p.ammo,30)
})
test('per-round 60/90/120 timer is fixed until next reset, warmup stays infinite',()=>{
 for(const n of [60,90,120]){
  const m=new Match({...defaults,bots:0,duration:n})
  m.options.duration=n===60?120:60
  for(let i=1;i<n*60;i++)m.advance(1/60)
  assert(!m.finished);m.advance(1/60)
  assert(m.finished&&m.time===n)
  m.reset('blitz');assert.equal(m.duration,m.options.duration)
  m.reset('warmup');m.time=121;m.advance(.1);assert(!m.finished)
 }
 assert.equal(new Match({...defaults,duration:999}).duration,90)
})
console.log(passed,'tests passed')
