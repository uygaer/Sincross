// Empty entries deliberately suppress the generic synthesized cue.
const reloadSounds={
 0:{open:'',releaseCell:'mpOut',insert:'mpSeat',ready:'mpBolt'},
 1:{open:'',releaseCell:'magOut',insert:'magIn',ready:'slideClose'},
 3:{open:'',releaseCell:'smgOut',insert:'smgSeat',ready:'smgBolt'},
 4:{open:'',insert:'',ready:'',shellFeed:'shell'}
}
const shotSounds={shot:'mpShot',uzo:'uzoShot',pistol:'gxShot',showgun:'sgShot'}
const mechanicalSounds={uzoRack:'uzoRack',pumpCycle:'pumpCycle',safety:'selector',slideCycle:'slideCycle',slideBack:'slideBack',smgPull:'smgPull',mpLift:'mpLift',gxLift:'gxLift'}
// Background tracks are crossfaded offline, so a single looping source is enough.
// Decode only the active track, and ignore results of stale async requests.
class SceneAudio{
 constructor(ac,effects,ambient){
  this.ac=ac
  this.effects=effects
  this.ambient=ambient
  this.rooms=new Map()
  this.cues={}
  // An early Play click need not decode every weapon and UI clip.
  for(const [name,data] of Object.entries({...weaponPCM,...cuePCM})){
   let buffer
   Object.defineProperty(this.cues,name,{enumerable:true,get:()=>buffer??=decodePCM(ac,data)})
  }
 }
 voice(buffer,dest,level,loop=false){
  const src=this.ac.createBufferSource(),amp=this.ac.createGain()
  src.buffer=buffer;src.loop=loop
  amp.gain.value=level
  src.connect(amp);amp.connect(dest)
  return {src,gain:amp.gain}
 }
 ramp(v,level,duration){
  const t=this.ac.currentTime,g=v.gain
  if(g.cancelAndHoldAtTime)g.cancelAndHoldAtTime(t)
  else{
   const value=g.value
   g.cancelScheduledValues(t);g.setValueAtTime(value,t)
  }
  g.linearRampToValueAtTime(level,t+duration)
 }
 release(v,duration){
  if(!v)return
  this.ramp(v,0,duration)
  v.src.stop(this.ac.currentTime+duration+.003)
 }
 async room(name){
  if(name===this.roomName)return
  this.roomName=name
  const request=this.request={}
  if(!name){
   this.release(this.bed,.38);this.bed=null
   return
  }
  try{
   if(!this.rooms.has(name)){
    this.rooms.set(name,this.ac.decodeAudioData(decodeAsset(roomFLAC[name])))
   }
   const buffer=await this.rooms.get(name)
   if(request!==this.request)return
   const level={atmosphere:.085,shore:.036,yard:.043,hill:.038}[name]
   const v=this.voice(buffer,this.ambient,0,true)
   // Cyclic guard samples keep resampling transients outside the audible loop.
   v.src.loopStart=.1;v.src.loopEnd=buffer.duration-.1
   v.src.start(0,.1)
   this.release(this.bed,.75)
   this.bed=v
   this.ramp(v,level,1.1)
  }catch(err){
   this.rooms.delete(name)
   if(this.request===request){
    this.room(null)
    console.warn('Ambient audio unavailable',name,err)
   }
  }
 }
 heartbeat(low){
  if(low===!!this.heart)return
  if(low){
   // Reuse a fading pulse on a quick threshold reversal.
   if(this.fading&&this.ac.currentTime<this.fading.until)this.heart=this.fading
   else{
    this.heart=this.voice(this.cues.heart,this.effects,0,true)
    this.heart.src.start()
   }
   this.fading=null
   this.ramp(this.heart,1.5,1)
  }else{
   const v=this.heart
   this.ramp(v,0,1)
   this.fading=v;v.until=this.ac.currentTime+1
   this.heart=null
   // Cleanup only. The audio clock, not the timer, controls the envelope.
   const cleanup=()=>{
    if(this.fading!==v)return
    if(this.ac.currentTime<v.until){setTimeout(cleanup,200);return}
    v.src.stop();this.fading=null
   }
   setTimeout(cleanup,1020)
  }
 }
 cue(name){
  const prev=this[name]
  if(prev&&prev.end>this.ac.currentTime)this.release(prev,.008)
  const v=this[name]=this.voice(this.cues[name],this.effects,1)
  v.end=this.ac.currentTime+v.src.buffer.duration
  v.src.start()
 }
 stopMechanical(fade=.012){
  if(this.mech&&this.mech.end>this.ac.currentTime)this.release(this.mech,fade)
  this.mech=null
 }
 stopAim(){
  if(this.aim&&this.aim.end>this.ac.currentTime)this.release(this.aim,.026)
  this.aim=null
 }
 weapon(event,slot){
  if(event==='aimIn'||event==='aimOut'){
   this.stopAim()
   const v=this.aim=this.voice(this.cues[event],this.effects,1)
   v.end=this.ac.currentTime+v.src.buffer.duration
   v.src.start()
   return true
  }
  if(event==='switch'||event==='drawKnife'||event==='mpLift'||event==='gxLift')this.stopAim()
  if(slot===2&&event==='karTurn'){
   this.stopMechanical()
   const v=this.mech=this.voice(this.cues.Knife_Swing,this.effects,.46)
   v.end=this.ac.currentTime+v.src.buffer.duration
   v.src.start()
   return true
  }
  if(slot===2&&event==='swipe'){
   this.stopMechanical()
   const swing=this.voice(this.cues.Knife_Swing,this.effects,1)
   swing.src.playbackRate.value=1
   swing.src.start()
   return true
  }
  if(shotSounds[event]){
   this.stopMechanical()
   // Independent short voices allow the natural decay between shots.
   const shot=this.voice(this.cues[shotSounds[event]],this.effects,1.44)
   shot.src.start()
   return true
  }
  if(event==='mpLift'||event==='gxLift')this.stopBlade()
  if(event==='switch'||event==='drawKnife'){
   this.stopMechanical()
   return false
  }
  const flip=event.startsWith('bf')
  const clip=flip?event:reloadSounds[slot]?.[event]??mechanicalSounds[event]
  if(clip===undefined)return false
  if(!clip)return true
  this.stopMechanical(flip?.06:.012)
  const v=this.mech=this.voice(this.cues[clip],this.effects,.92)
  const rate=flip?butterflySpeed:clip==='pumpCycle'||clip==='uzoRack'||clip.endsWith('Lift')?1:.99+Math.random()*.02
  v.src.playbackRate.value=rate
  v.end=this.ac.currentTime+v.src.buffer.duration/rate
  v.src.start()
  return true
 }
 stopBlade(){
  if(this.blade&&this.blade.end>this.ac.currentTime)this.release(this.blade,.012)
  this.blade=null
 }
 knife(p){
  if(p.slot!==2||!p.equip||p.down){if(this.blade)this.stopBlade();return}
  if(this.blade&&this.blade.owner===p&&p.equip<=this.blade.remaining){
   this.blade.remaining=p.equip;return
  }
  this.stopBlade()
  // Align the dominant scrape, 154 ms into the trimmed take, with the
  // butterfly hinge reversal.
  const length=drawTime(2),rate=.92
  const start=(p.karambit?.345:length*butterflyStop/butterflySpeed)-.154/rate
  const delta=start-(length-p.equip)
  const v=this.blade=this.voice(this.cues.knife,this.effects,1)
  v.owner=p;v.remaining=p.equip
  const offset=max(0,-delta)*rate
  if(offset>=v.src.buffer.duration)return
  const now=this.ac.currentTime
  v.src.playbackRate.value=rate
  if(offset>0){
   v.gain.setValueAtTime(0,now)
   v.gain.linearRampToValueAtTime(1,now+.005)
  }
  v.src.start(now+max(0,delta),offset)
  v.end=now+delta+v.src.buffer.duration/rate
 }
}
