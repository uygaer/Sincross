'use strict'
let draw,launch=null,previous=0,frameCount=0,windowStart=0,menuFrame=0
const actors=new Mesh(99000),view=new Mesh(230000),robots=new InstanceSet()
view.hands=new InstanceSet()
// Keep a rolling frame-time sample without capturing menu or paused time.
// Refresh the slowest-percent average at most once a second.
const timing={
 intervals:new Float32Array(512),work:new Float32Array(512),count:0,low:0,last:0,
 reset(now){this.count=this.low=0;this.last=now;windowStart=now;frameCount=0},
 sample(ms,now){
  if(ms<=0)return
  this.intervals[this.count++%512]=ms
  if(now-this.last<1000||this.count<100)return
  this.last=now
  const n=min(512,this.count),k=Math.ceil(n*.01)
  this.work.set(this.intervals)
  this.work.subarray(0,n).sort()
  let sum=0
  for(let i=n-k;i<n;i++)sum+=this.work[i]
  this.low=Math.round(1000*k/sum)
 }
}
// Menu-only gaze. Compute pointer displacement relative to the projected
// head rather than the window center, including ultrawide aspect ratios.
const gaze={target:null,yaw:0,pitch:0,time:null,breath:0,drift:0}
const displayX=()=>arenaId===1?2.43:arenaId===2?3.72:4.85
function trackHead(cam,fov,aspect,time){
 const dt=gaze.time===null?0:clamp(time-gaze.time,0,.1)
 gaze.time=time
 gaze.breath=sin(time*1.62)
 gaze.drift=sin(time*.73+.45)
 const rel=sub([displayX(),1.699,-12.18],cam[3])
 const half=-dot(rel,cam[2])*tan(fov/2)
 const x=.5+dot(rel,cam[0])/(2*half*aspect),y=.5-dot(rel,cam[1])/(2*half)
 const mouse=panel?null:gaze.target
 const yaw=mouse ? .76*Math.tanh((mouse.x-x)*aspect*2.2):0
 const pitch=mouse ? .42*Math.tanh((mouse.y-y)*3.4):.035
 gaze.yaw=chase(gaze.yaw,yaw,12,dt)
 gaze.pitch=chase(gaze.pitch,pitch,12,dt)
 return gaze
}
let warningSource=''
function warn(message){
 warningSource=message
 $('warning').textContent=uiText(message)
 $('warning').hidden=false
}
function lockChanged(){
 if(document.pointerLockElement===world){
  if(!launch){document.exitPointerLock();return}
  if(launch==='start'){
   game.reset(mode,true)
   if(game.race)game.bestSplits=read(recordKey()+'.splits',[])
  }
  launch=null
  $('warning').hidden=true
  previous=performance.now();timing.reset(previous)
  show('play')
 }else if(state==='play')summary()
}
let autoFullDenied=false
async function enter(fresh){
 if(launch)return
 autoFullDenied=false
 launch=fresh?'start':'resume'
 audio.start()
 try{
  if(!world.requestPointerLock)throw Error()
  // Both requests need the click. Fullscreen may consume transient activation,
  // so request pointer lock first and start fullscreen before awaiting either.
  let captured
  try{captured=world.requestPointerLock({unadjustedMovement:true})}
  catch{captured=world.requestPointerLock()}
  if(options.autoFull&&!document.fullscreenElement){
   const failed=()=>{
    if(state!=='play'&&!launch||document.fullscreenElement)return
    autoFullDenied=true
    if(state==='play')playKeyboard.sync()
   }
   try{Promise.resolve(document.documentElement.requestFullscreen()).catch(failed)}
   catch{failed()}
  }
  try{await captured}catch{await world.requestPointerLock()}
 }catch{
  launch=null
  warn('Fare kilidi açılamadı. Dosyayı Chrome veya Edge’de doğrudan açıp tekrar tıkla.')
 }
}
function connect(){
 // Use the first gesture to unlock Web Audio. Capture clicks before a button
 // changes the panel or requests pointer lock, including keyboard activation.
 const unlock=()=>{if(!audio.ac||audio.ac.state!=='running')audio.start()}
 window.addEventListener('pointerdown',unlock,{once:true,capture:true})
 window.addEventListener('keydown',unlock,{once:true,capture:true})
 document.addEventListener('click',e=>{
  if(state==='play'||!e.target.closest?.('button,summary,input[type=checkbox],select'))return
  unlock();audio.play('menu')
 },true)
 for(const dir of [-1,1])$(dir===1?'nextMap':'prevMap').onclick=()=>{
  options.arena=(options.arena+dir+arenas.length)%arenas.length
  setArena(options.arena);save('options',options)
  selectMode(mode)
 }
 for(const id of Object.keys(modeNames))$(id).onclick=()=>selectMode(id)
 for(const by of [-1,1])$(by<0?'botLess':'botMore').onclick=()=>{
  if(state!=='home'||panel||mode!=='warmup'&&mode!=='blitz')return
  options.bots=clamp(options.bots+by,0,maxBots)
  save('options',options);selectMode(mode)
 }
 for(const seconds of roundChoices)$('time'+seconds).onclick=()=>{
  options.duration=seconds
  save('options',options);selectMode('blitz')
 }
 $('start').onclick=$('again').onclick=()=>enter(true)
 $('resume').onclick=()=>enter(false)
 $('leave').onclick=()=>{show('home');$('warning').hidden=true}
 $('configure').onclick=$('edit').onclick=()=>settings(options)
 $('reset').onclick=()=>{
  if(!$('sight').hidden){setSight(defaults);previewSight()}
  else if(!$('layout').hidden){
   stagedKeys={...factoryKeys};capture=null;$('peekMode').selectedIndex=0;setWheel(defaults);renderKeys('Varsayılan tuşlar seçildi.')
  }else if(!$('skins').hidden)setSkins(defaults)
  else setGeneral(defaults)
 }

 $('motionBlur').onchange=$('blurAmount').oninput=refreshBlur
 $('save').onclick=()=>{
  for(const [key,,lo,hi] of fields){
   const v=Number($(key).value)
   options[key]=Number.isFinite(v)?clamp(v,lo,hi):defaults[key]
  }
  Object.assign(options,readSight())
  options.difficulty=$('difficulty').selectedIndex+1
  options.motionBlur=$('motionBlur').checked
  options.blurAmount=clamp(Math.round(+$('blurAmount').value),0,100)
  options.autoFull=$('autoFull').checked
  options.karambit=$('knifeModel').selectedIndex===1
  if(options.karambit)draw?.prepareKarambit?.()
  game.setKnife(options.karambit)
  options.combatGloves=$('handModel').selectedIndex===0
  options.combatAccent=$('combatAccent').selectedIndex
  draw?.selectArms?.(options.combatGloves)

  options.fps=$('fps').checked
  options.wheelJump=+$('wheelJump').value
  options.wheelWeapon=+$('wheelWeapon').value
  normalizeWheel(options)
  if((state==='pause'?game.mode:mode)==='warmup'){
   options.unlimited=$('unlimited').checked
   options.stationary=$('stationary').checked
  }
  if(state==='pause')game.syncAmmo()
  options.keys={...stagedKeys};options.togglePeek=!!$('peekMode').selectedIndex
  save('options',options);resize();panel=false;show(state)
  if(state==='pause')$('advice').textContent=pauseGuide()
  audio.levels()
 }
 $('pauseFull').onclick=$('full').onclick=async()=>{
  try{
   if(document.fullscreenElement)await document.exitFullscreen()
   else await document.documentElement.requestFullscreen()
  }catch{warn('Tam ekran açılamadı. HTML dosyasını doğrudan Chrome’da açıp tekrar dene.')}
 }
 document.addEventListener('pointerlockchange',lockChanged)
 document.addEventListener('pointerlockerror',()=>{
  setTimeout(()=>{
   if(launch&&document.pointerLockElement!==world){
    launch=null;warn('Fare kilidi için bir saniye bekle ve yeniden tıkla.')
   }
  },350)
 })
 document.addEventListener('mousemove',e=>{
  if(state==='play')game.look(e.movementX,e.movementY)
  else if(state==='home'&&!panel)gaze.target={x:e.clientX/innerWidth,y:e.clientY/innerHeight}
 })
 document.addEventListener('mouseleave',()=>{gaze.target=null})
 wireControls()
 installPlayKeyboard()
 window.addEventListener('blur',()=>{gaze.target=null;if(state==='play')summary()})
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='play')summary();audio.location()})
 let pendingResize=false
 window.addEventListener('resize',()=>{
  if(pendingResize)return
  pendingResize=true
  requestAnimationFrame(()=>{pendingResize=false;resize()})
 })
 world.addEventListener('webglcontextlost',()=>warn('Grafik bağlantısı kesildi. Oyunu yenile.'))
}
function scene(menu,time,aspect){
 const p=game.p,optics=viewOptics(p,aspect),viewFov=optics.fov
 actors.reset();view.reset();robots.reset();view.hands.reset()
 outdoors(actors,time)
 const shadows=[]
 const moving=!menu&&options.motionBlur&&options.blurAmount>0?[]:null
 let cam,fov
 if(menu){
  const x=clamp(aspect/1.778,.68,1.6)
  cam=frame(I,[displayX()-.815*x+.015*sin(time*.25),1.325,-10],0,.033)
  fov=2*Math.atan(tan(43*rad/2)/1.1)
  runner(robots,frame(I,[displayX(),0,-12.18],-.71+.012*sin(time*.65)),.1,0,0,trackHead(cam,fov,aspect,time))
  shadows.push(displayX(),0,-12.18)
 }else{
  const fall=game.death
  cam=fall?fall.cam:cameraOf(p)
  const ending=game.outro
  const ease=ending?phase(ending.age,0,.74):0
  if(ending)cam=frame(cam,O,.022*ease,.024*ease)
  const ready=fall?1-phase(fall.age,0,.29):1
  fov=2*Math.atan(tan((options.fov+3.2*p.boost*ready)*rad/2)*mix(1,.57,p.ads*ready)*(1-.055*ease)/aspect)
  const halfHeight=tan(fov*.5)
  for(const b of game.bots){
   if(b.wait&&!b.fade)continue
   shadows.push(b.x,0,b.z)
   const location=[b.x,0,b.z]
   const diff=sub([b.x,.94,b.z],cam[3]),depth=-dot(diff,cam[2])
   if(depth< -1.3||abs(dot(diff,cam[0]))>max(0,depth)*halfHeight*aspect+2.6||
      abs(dot(diff,cam[1]))>max(0,depth)*halfHeight+2)continue
   const f=frame(I,location,b.yaw)
   if(moving)moving.push(b)
   runner(robots,f,b.step,b.pace,b.hit,false,b)
   if(b.wind||b.firePose>.52){
    const pistol=botWeapon(botTorso(f,b.step,b.pace,b.hit,false,b),b)
    if(b.wind){
     const r=.022+.009*sin(time*33)
     actors.box(pistol,0,.052,-.295,r,r,r,0xff552c,.003,3)
    }else{
     actors.rod(pistol,botTip,[0,.003,-.51],.067,0xffd87b,7,.004,3)
     actors.rod(pistol,botTip,[0,.003,-.41],.044,0xfffeea,6,.002,3)
    }
   }
  }
  if(game.target)drillView(actors,game,cam,time)
  if(game.race&&!game.countdown)gateView(actors,game,time)
  for(const mark of game.marks){
   if(time-mark.time>18 || dot(sub(cam[3],mark.at),mark.n)<=0)continue
   actors.reserve(mark.mesh.length)
   actors.v.set(mark.mesh,actors.n);actors.n+=mark.mesh.length
  }
  for(const e of game.fx){
   if(e.end){
    let source=e.at
    if(e.playerSlot!==undefined){
     if(p.slot!==e.playerSlot)continue
     source=effectOrigin(p,time,cam,fov,optics)
    }
    actors.bar(I,source,e.end,.013,.013,e.c,0,3)
   }
   else{
    const r=e.size*clamp(e.life*9)
    actors.box(frame(I,e.at,e.life*10,e.life*13),0,0,0,r,r*.72,r*.67,e.c,0,3)
   }
  }
  if((!fall||fall.age<.43)&&(!ending||ending.age<.62)){
   if(p.mantle)mantleView(view,p,time,cam,fov,viewFov)
   else firstPerson(view,p,time)
   if(fall)optics.cam=fallingHands(optics,fall)
   if(ending){
    const drop=phase(ending.age,.015,.62)
    optics.cam=frame(optics.cam,[0,.91*drop,.03*drop],0,.19*drop,-.055*drop)
   }
  }
 }
 while(shadows.length<maxBots*3)shadows.push(88,0,88)
 const showHands=!menu&&(!game.death||game.death.age<.43)&&(!game.outro||game.outro.age<.62)
 const grip=showHands&&p.mantle
 const contact=grip?[grip.edgeX,grip.edgeZ,grip.nx,grip.nz,grip.h,grip.t]:null
 return {robots,moving,viewFov,viewCam:optics.cam,hands:view.hands,contact,cam,fov,shadows,time,flash:menu?0:p.flash*21,actors:actors.data(),view:showHands?view.data():null}
}
function loop(now){
 const elapsed=max(0,(now-previous)*.001)
 previous=now
 if(state==='play'){
  if(options.fps)timing.sample(elapsed*1000,now)
  frameCount++
  if(now-windowStart>=450){
   frameMs=(now-windowStart)/frameCount;fps=Math.round(1000/frameMs)
   windowStart=now;frameCount=0
  }
  game.aspect=world.width/world.height
  game.advance(elapsed)
  healthFeedback()
  audio.scene?.knife(game.p)
  audio.feet?.update(game,min(elapsed,.15))
  const fall=game.death
  if(game.finished&&!fall)game.advanceOutro(min(elapsed,.1))
  const end=game.outro
  draw(scene(false,fall?fall.start+fall.age:game.time+(end?.clock||0),world.width/world.height),elapsed)
  if(!end||end.age<.42)drawHud()
  if(end)hud.style.opacity=String(1-phase(end.age,0,.42))
  if(game.finished&&(fall?fall.age>=(fall.flag?1.72:fall.duration):end.age>=.74)){
   menuFrame=now
   summary(true)
  }
 }else{
  windowStart=now;frameCount=0
  if(state==='end'&&(game.death||game.outro)&&!document.hidden&&now-menuFrame>=32){
   const dt=min(.15,(now-menuFrame)*.001)
   menuFrame=now
   if(game.death){
    game.advance(dt)
    audio.feet?.update(game,dt)
   }else game.advanceOutro(dt)
   const t=game.death?game.death.start+game.death.age:game.time+game.outro.clock
   draw(scene(false,t,world.width/world.height))
  }
  if(state==='home'&&now-menuFrame>(gaze.target&&!panel?15:33)){
   draw(scene(true,now*.001,world.width/world.height))
   menuFrame=now
  }
 }
 requestAnimationFrame(loop)
}
// Keep media decoding and shader compilation off the Play gesture.
function prepareLobby(){
 const clips=typeof AudioBuffer==='function'&&window.AudioContext?
  [...movementPCM,...Object.values(weaponPCM),...Object.values(cuePCM)]:[]
 const schedule=fn=>window.requestIdleCallback?window.requestIdleCallback(fn,{timeout:300}):setTimeout(fn,24)
 function batch(){
  if(state!=='home'||launch||audio.ac)return
  const start=performance.now()
  do{
   const clip=clips.pop()
   if(!clip)return
   try{warmPCM.set(clip,decodePCM(null,clip))}catch{return}
  }while(performance.now()-start<3)
  if(clips.length)schedule(batch)
 }
 schedule(batch)
 schedule(()=>{
  if(state==='home'&&!launch)draw.prepareMotion()
 })
}
function launchApp(){
 try{
  initLanguage()
  resize()
  draw=renderer(world,currentArenaMesh())
  connect();show('home')
  draw(scene(true,0,world.width/world.height))
  prepareLobby()
  requestAnimationFrame(loop)
 }catch(e){warn(e.message);console.error(e)}
}
launchApp()
