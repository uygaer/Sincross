// Browser event integration with a mock Keyboard API. Run with node tests/fullscreen.cjs.
// A separate check in the target browser is needed for OS and browser shortcuts.
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path')
const assert=require('node:assert/strict')
const {read,files}=require('./source.cjs')
const events={},elements={}
const on=(event,f)=>{(events[event]??=[]).push(f)}
const emit=(event,arg)=>events[event].forEach(f=>f(arg))
const element=()=>({hidden:false,classList:{toggle(){}},append(){},replaceChildren(){},getContext(){return {}},addEventListener:on})
const get=id=>elements[id]??=element()
const document={
 getElementById:get,createElement:element,addEventListener:on,hidden:false,hasFocus:()=>true,
 exitPointerLock(){this.pointerLockElement=null;emit('pointerlockchange')},
 exitFullscreen(){this.fullscreenElement=null;emit('fullscreenchange')},
 documentElement:{requestFullscreen(){document.fullscreenElement=this;emit('fullscreenchange')}}
}
let locks=[],unlocks=0,grant=()=>Promise.resolve()
const keyboard={lock(keys){locks.push(keys);return grant()},unlock(){unlocks++}}
const nav={keyboard}
const ctx=vm.createContext({document,window:{addEventListener:on},navigator:nav,console,performance,setTimeout,assert,innerWidth:1280,innerHeight:720,localStorage:{store:new Map(),getItem(k){return this.store.get(k)??null},setItem(k,v){this.store.set(k,v)}}})
const run=s=>vm.runInContext(s,ctx)
for(const name of files){
 vm.runInContext(read(name).replace(/\nlaunchApp\(\)\s*$/,'\n'),ctx,{filename:name})
}
run("connect();show('home')")
const play=()=>{
 run("game.reset('warmup');launch='resume';document.pointerLockElement=world")
 emit('pointerlockchange')
}
const flush=()=>new Promise(resolve=>setImmediate(resolve))
function key(code,down=true,ctrlKey=true){
 let prevented=false
 emit(down?'keydown':'keyup',{code,ctrlKey,preventDefault(){prevented=true}})
 return prevented
}
function crouchJump(){
 const space=(down,params={})=>emit(down?'keydown':'keyup',{code:'Space',ctrlKey:true,preventDefault(){},...params})
 const settle=()=>run('for(let i=0;i<90;i++)game.advance(1/120)')
 for(const input of ['tap','missing code','repeat only','release only','held']){
  run("game.reset('warmup')")
  key('ControlLeft')
  settle()
  assert(run('game.p.ground&&game.p.crouch>.99'))
  const fields=input==='missing code'?{code:'Unidentified',key:' '}:{}
  if(input!=='release only')space(true,{...fields,repeat:input==='repeat only'})
  if(input!=='held')space(false,fields)
  run('game.advance(.09)')
  assert(run('!game.p.ground&&game.p.y>.5&&game.p.crouch>.99'),input)
  if(input==='held'){
   for(let i=0;i<9;i++){space(true,{repeat:true});run('game.advance(.09)')}
   space(false)
  }
  settle()
  assert(run("game.stats.jumps===1&&game.p.ground&&!game.keys.has('Space')"),input)
  key('ControlLeft',false,false)
 }
 run("game.reset('warmup');remap(options.keys,'Space','KeyX')")
 key('ControlLeft');key('Space');key('Space',false)
 assert.equal(run('game.p.jump'),0)
 key('KeyX');key('KeyX',false);run('game.advance(.08)')
 assert(run('game.p.vy>0'))
 key('ControlLeft',false,false)
 run("remap(options.keys,'Space','Space');game.reset('warmup')")
 console.log('PASS Ctrl+Space tap, fallback code, lost keydown, release, repeat suppression and rebind')
}
async function test(){
 play();await flush();assert.equal(locks.length,0)
 crouchJump()
 key('Escape',true,false)
 get('leave').onclick()
 await get('full').onclick();assert.equal(locks.length,0)
 play();await flush();assert.equal(locks.length,1)
 crouchJump()
 assert(locks[0].includes('Space'))
 assert(locks[0].includes('KeyW')&&locks[0].includes('ControlLeft'))
 assert(!locks[0].includes('Escape')&&!locks[0].includes('F11'))
 emit('focus');assert.equal(locks.length,1)
 assert.equal(get('keyStatus').className,'active');assert(get('keyStatus').hidden&&!get('keyStatus').textContent)
 assert(key('ControlLeft'));assert(key('KeyW'))
 run('for(let i=0;i<36;i++)game.tick(1/240)')
 assert(run('game.p.crouch>.9 && game.p.z<11'))
 key('KeyW',false);key('ControlLeft',false,false)
 assert.equal(run('game.keys.size'),0)
 run("remap(options.keys,'KeyW','KeyT')")
 assert(key('KeyT'));assert(run("game.keys.has('KeyW')"))
 key('KeyT',false)
 console.log('PASS fullscreen eligibility, Ctrl+W movement, remapped movement and keyup')
 const wheel=deltaY=>{
  let blocked=false
  emit('wheel',{deltaY,preventDefault(){blocked=true}})
  return blocked
 }
 for(const mode of [0,1,2,3]){
  run('options.wheelJump='+mode)
  for(const delta of [120,-120,0]){
   run('game.p.jump=0')
   const active=!!(mode&(delta>0?1:delta<0?2:0))
   assert.equal(wheel(delta),active)
   assert.equal(run('game.p.jump>0'),active)
  }
 }
 key('Space',true,false);wheel(80);assert(run("game.keys.has('Space')"))
 key('Space',false,false)
 console.log('PASS wheel directions and independent jump key')
 run("game.reset('warmup');options.wheelJump=0;options.wheelWeapon=3")
 for(const [delta,order] of [[120,[1,2,3,4,0]],[-120,[4,3,2,1,0]]]){
  for(const slot of order){
   assert(wheel(delta))
   run('for(let i=0;i<12;i++)game.advance(.1)')
   assert.equal(run('game.p.slot'),slot)
  }
 }
 run("game.reset('reflex');options.wheelJump=1;options.wheelWeapon=2")
 assert(wheel(120));assert(run("game.p.jump>0&&game.p.slot===0"))
 for(const slot of [4,3,1,0]){
  assert(wheel(-100));assert.equal(run('game.p.slot'),slot)
 }
 run("game.reset('warmup');game.select(3);for(let i=0;i<12;i++)game.advance(.1)")
 wheel(-120);wheel(-120)
 run('game.advance(.1);game.advance(.1)')
 assert.equal(run('game.p.slot'),1)
 run("game.reset('blitz',true);game.advance(.1)")
 wheel(-120);assert.equal(run('game.p.slot'),4)
 run("game.reset('warmup');options.wheelJump=3;options.wheelWeapon=0")
 console.log('PASS gear order, wrap, quick UZO stow, Reflex skip, pre-round switching')
 const exits={
  escape:()=>key('Escape',true,false),
  blur:()=>emit('blur'),
  visibility:()=>{document.hidden=true;emit('visibilitychange');document.hidden=false},
  pointer:()=>document.exitPointerLock(),
  finish:()=>run('summary(true)'),
  pagehide:()=>emit('pagehide'),
  fullscreen:()=>document.exitFullscreen()
 }
 for(const [name,leave] of Object.entries(exits)){
  if(run("state!=='play'"))play()
  await flush()
  assert.equal(get('keyStatus').className,'active');assert(get('keyStatus').hidden&&!get('keyStatus').textContent)
  key('KeyD');const before=unlocks
  leave()
  assert.equal(unlocks,before+1,name)
  assert(get('keyStatus').hidden);assert.equal(run('game.keys.size'),0)
  assert(!key('KeyW'));assert(!wheel(80))
  get('leave').onclick()
  assert.equal(unlocks,before+1)
  console.log('PASS release on',name)
 }
 await get('full').onclick()
 let resolve
 grant=()=>new Promise(r=>resolve=r)
 play();assert.equal(get('keyStatus').className,'pending')
 emit('blur');const n=unlocks
 resolve();await flush();assert.equal(unlocks,n+1)
 assert(get('keyStatus').hidden)
 play();const old=resolve;emit('blur');play()
 resolve();await flush();const newer=unlocks
 old();await flush();assert.equal(unlocks,newer)
 assert.equal(get('keyStatus').className,'active');assert(get('keyStatus').hidden&&!get('keyStatus').textContent);emit('blur')
 for(const attempt of [()=>Promise.reject(Error('refused')),()=>{throw Error('unsupported')},null]){
  grant=attempt;nav.keyboard=attempt?keyboard:undefined
  play();await flush()
  assert.equal(get('keyStatus').className,attempt?'denied':'unsupported')
  assert(key('KeyD')&&run("game.keys.has('KeyD')"))
  emit('blur')
 }
 console.log('PASS delayed permission, new session, rejection and missing API')
 // Exercise actual button handlers with the manual fullscreen policy.
 assert(run('defaults.autoFull && options.autoFull'));run('options.autoFull=false')
 document.exitFullscreen()
 run("audio.start=audio.play=()=>{};show('home');options.keys={...factoryKeys}")
 nav.keyboard=keyboard;grant=()=>Promise.resolve()
 let requests=0
 const full=document.documentElement.requestFullscreen
 document.documentElement.requestFullscreen=function(){requests++;full.call(this)}
 const capture=()=>{document.pointerLockElement=get('world');emit('pointerlockchange')}
 get('world').requestPointerLock=()=>Promise.resolve().then(capture)
 const initial=locks.length
 for(const button of ['start','resume','again']){
  await get(button).onclick();await flush()
  assert(run("state==='play'"))
  assert.equal(requests,0);assert.equal(locks.length,initial)
  assert(!document.fullscreenElement&&get('keyStatus').hidden)
  assert(!events.beforeunload?.length)
  key('Escape',true,false)
 }
 get('leave').onclick()
 await get('full').onclick()
 assert.equal(requests,1);assert.equal(locks.length,initial)
 get('world').requestPointerLock=opts=>opts?Promise.reject(Error('raw input unavailable')):capture()
 for(const button of ['start','resume']){
  await get(button).onclick();await flush()
  assert.equal(requests,1);assert.equal(get('keyStatus').className,'active');assert(get('keyStatus').hidden&&!get('keyStatus').textContent)
  assert(key('ControlLeft'));assert(key('KeyW'))
  const z=run('game.p.z')
  if(button==='start')run('game.advance(game.countdown)')
  run('for(let i=0;i<36;i++)game.tick(1/240)')
  assert(run('game.p.crouch>.9')&&run('game.p.z')<z)
  const before=unlocks
  key('Escape',true,false)
  assert.equal(unlocks,before+1)
 }
 document.exitFullscreen()
 await get('pauseFull').onclick()
 assert(run("state==='pause'"));assert(document.fullscreenElement)
 assert.equal(get('pauseFullText').textContent,'TAM EKRANDAN ÇIK')
 await get('resume').onclick();await flush()
 assert.equal(get('keyStatus').className,'active');assert(get('keyStatus').hidden&&!get('keyStatus').textContent)
 key('Escape',true,false)
 await get('pauseFull').onclick()
 assert(!document.fullscreenElement)
 assert.equal(get('pauseFullText').textContent,'TAM EKRAN')
 get('leave').onclick()
 for(const seconds of [60,90,120]){
  get('warmup').onclick()
  assert.match(get('modeLead').textContent,/Aretias/)
  assert.match(get('modeDetail').textContent,/Süre sınırı olmadan/)
  get('time'+seconds).onclick()
  assert(get('modeLead').textContent.startsWith(seconds+' saniyede'))
  assert.match(get('modeDetail').textContent,/2,8 saniye/)
  assert.equal(run('mode'),'blitz')
  assert.equal(run("read('options',{}).duration"),seconds)
  await get('start').onclick()
  assert.equal(run('game.duration'),seconds)
  run('game.advance(game.countdown);game.stats.score=game.duration*10;summary(true)')
  get('leave').onclick()
 }
 for(const n of [60,90,120]){
  get('time'+n).onclick()
  assert(get('record').textContent.includes(String(n*10)))
 }
 for(const [x,y] of [[0,0],[1279,719]]){
  emit('mousemove',{clientX:x,clientY:y})
  run('for(let i=0;i<30;i++)scene(true,'+(x?10:1)+'+i/60,16/9)')
  assert(run(x?'gaze.yaw>.38&&gaze.pitch>.3':'gaze.yaw<-.65&&gaze.pitch<-.21'))
 }
 emit('mouseleave');run('for(let i=0;i<30;i++)scene(true,20+i/60,16/9)')
 assert(run('abs(gaze.yaw)<.005'))
 console.log('PASS pause fullscreen and keyboard release, time selection, score separation, menu tracking')
 assert(run('!options.autoFull'))
 run('options.autoFull=true')
 const baseline=requests
 for(const [i,button] of ['start','resume','again'].entries()){
  document.exitFullscreen()
  await get(button).onclick();await flush()
  assert.equal(requests,baseline+i+1)
  assert(run("state==='play'&&fullscreenPlay()"))
  assert.equal(get('keyStatus').className,'active');assert(get('keyStatus').hidden&&!get('keyStatus').textContent)
  key('Escape',true,false)
 }
 await get('resume').onclick();await flush()
 assert.equal(requests,baseline+3)
 document.exitFullscreen()
 document.documentElement.requestFullscreen=()=>Promise.reject(Error('denied'))
 await get('resume').onclick();await flush()
 assert(run("state==='play'&&!fullscreenPlay()"))
 assert(!get('keyStatus').hidden&&get('keyStatus').textContent.includes('Ctrl+W'))
 key('Escape',true,false)
 run('options.autoFull=false')
 get('leave').onclick()
 document.documentElement.requestFullscreen=full
 console.log('PASS manual and automatic fullscreen, resume, retry, denial and keyboard lock')
 run('('+function(){
  let cases=0
  for(const slot of [0,1,4])for(const ads of [0,.3,1])
  for(const peek of [-1,0,1])for(const pitch of [-1,0,1])for(const fov of [.55,1.05,1.5]){
   const p={...player(),slot,ads,peek,pitch,yaw:1.3,crouch:.75,pace:.7,kick:.68,swayY:.009}
   const cam=cameraOf(p),pose=rigPose(p,1)
   const tip=pose.tip
   if(ads===1&&slot===4){
    // The raised ghost ring sits higher than the front bead. Check the
    // actual sight line, since the bore pitches up relative to that line.
    const body=blockFrame(loadout.sg.mesh.pose)
    const ring=pos(pose.f,pos(body,barrels[4].eye))
    const bead=pos(pose.f,pos(body,[-.00006,.0244,.727]))
    assert(hypot(ring[0],ring[1])<1e-6&&ring[2]<0)
    assert(abs(bead[0])<.0001&&bead[1]<0&&bead[1]>-.0032)
    assert(abs(pose.dir[0])<1e-5&&abs(pose.dir[1]-sin(.0141))<1e-5)
   }else if(ads===1)assert(hypot(pose.dir[0],pose.dir[1])<1e-5)
   const rel=sub(effectOrigin(p,1,cam,fov),cam[3])
   for(let i=0;i<2;i++){
    const actual=dot(rel,cam[i])/(-dot(rel,cam[2])*tan(fov/2))
    const o=viewOptics(p),relative=sub(tip,o.cam[3])
    const expected=relative[i]/(-relative[2]*tan(o.fov/2))
    assert(abs(actual-expected)<1e-7)
   }
   cases++
  }
  // Both palms share the same skinned batch on a ledge.
  game.reset('warmup');game.resizeBots(0)
  game.input('KeyT',true);game.advance(.1)
  const idle=scene(false,0,16/9)
  assert(!idle.contact&&idle.hands.parts.get(loadout.mp.mesh).count)
  Object.assign(game.p,{x:8.2,z:14.2,pitch:-.1})
  game.advance(.15);game.advance(.15)
  const hold=scene(false,.4,16/9)
  assert(hold.contact&&hold.contact.every(Number.isFinite))
  assert.equal(hold.hands.parts.get(combatMesh()).count,1)
  assert(hold.hands.parts.get(combatMesh()).frames.every(Number.isFinite))
  assert(hold.view.every(Number.isFinite))
  for(let i=0;i<6;i++)game.advance(.12)
  const roof=scene(false,1,16/9)
  assert(!roof.contact&&roof.hands.parts.get(loadout.mp.mesh).count)
  assert.equal(game.p.y,1.49)
  console.log('PASS hold T, both hands on the lip, clear on landing')
  assert.notEqual(activeHands().buffer,uzoMesh.buffer)
  for(const mesh of [activeHands(),loadout.mp.mesh,loadout.x4.mesh,loadout.sg.mesh,loadout.bf.mesh]){
   assert(mesh.every(Number.isFinite))
   assert.equal(mesh.length%10,0);assert.equal(mesh.indices.length%3,0)
  }
  const knife={...player(),slot:2}
  for(const [key,length] of [['equip',butterflyDraw],['spin',butterflyDisplay],['slash',butterflySwing]]){
   for(let i=0;i<=60;i++){
    knife[key]=length*(1-i/60)
    view.reset();view.hands.reset()
    firstPerson(view,knife,length*i/60)
    for(const part of [combatMesh(),loadout.bf.mesh]){
     assert.equal(view.hands.parts.get(part).count,1)
     assert(part.pose.every(Number.isFinite))
    }
   }
  }
  game.reset('warmup')
  game.resizeBots(10)
  game.p.z=15
  for(const b of game.bots)b.z=-8
  const full=scene(false,0,16/9)
  assert.equal(full.shadows.length,30)
  assert.equal(full.robots.parts.get(limb).count,80)
  assert.equal(full.robots.parts.get(helmet).count,10)
  for(const g of full.robots.parts.values()){
   assert(g.count*12<=g.frames.length&&g.frames.every(Number.isFinite))
  }
  game.resizeBots(0)
  const empty=scene(false,0,16/9)
  for(const g of empty.robots.parts.values())assert.equal(g.count,0)
  console.log('PASS 10 to 0 bots, instance capacity and spin')
  console.log('PASS butterfly draw, spin and attack visibility')
  console.log('PASS model direction and effect projection in',cases,'poses')
 }.toString()+')()')
}
test().catch(e=>{console.error(e);process.exitCode=1})
