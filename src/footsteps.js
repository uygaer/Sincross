// Deinterleave once, at the recording's own sample rate. Positional voices
// are spatialized separately by their Web Audio panners.
const warmPCM=new WeakMap()
function decodePCM(ac,clip){
 const cached=warmPCM.get(clip)
 if(cached){warmPCM.delete(clip);return cached}
 const [rate,channels,data]=clip
 const bytes=atob(data),frames=bytes.length/(2*channels)
 const buf=ac?ac.createBuffer(channels,frames,rate):
  new AudioBuffer({numberOfChannels:channels,length:frames,sampleRate:rate})
 for(let c=0;c<channels;c++){
  const pcm=buf.getChannelData(c)
  for(let i=0,k=c*2;i<frames;i++,k+=channels*2)
   pcm[i]=((bytes.charCodeAt(k)|bytes.charCodeAt(k+1)<<8)<<16>>16)/32768
 }
 return buf
}

// Audio follows displacement after collision resolution. Never feed audio state
// or random sample choices back into movement, AI, or the animation clocks.
class Footsteps{
 constructor(ac,out){
  this.ac=ac
  // One trim for the whole movement mix, including the two positional voices.
  this.out=ac.createGain()
  this.out.gain.value=.60
  this.stepGain=.224 // Player and bot strides only. Keep landing and slide levels.
  this.walkGain=this.stepGain*.175
  this.out.connect(out)
  const buffers=movementPCM.map(data=>decodePCM(ac,data))
  this.slide=buffers.pop()
  this.clips=buffers
  this.last=-1
  this.foot=0
  this.slots=Array.from({length:2},()=>{
   const pan=ac.createPanner()
   pan.panningModel='HRTF'
   pan.rolloffFactor=0 // explicit attenuation and occlusion below
   pan.connect(this.out)
   return {pan}
  })
  this.reset()
 }
 fade(v){
  const now=this.ac.currentTime
  if(!v||now>=v.end)return
  // Smoothly release the current envelope, even halfway through a slide.
  const tau=v.src.buffer===this.slide?.056:.014
  v.gain.setTargetAtTime(0,now,tau)
  v.src.stop(min(v.end,now+7*tau))
 }
 reset(){
  this.fade(this.local)
  this.local=null
  for(const s of this.slots){this.fade(s.voice);s.voice=null}
  this.player=null
  this.speed=0
  this.idle=0
  this.nextBot=0
  this.contact=0
  this.sliding=false
  this.tracks=new WeakMap()
 }
 voice(level,rate,pan=null,slide=false){
  const ac=this.ac,src=ac.createBufferSource(),amp=ac.createGain()
  if(slide)src.buffer=this.slide
  else{
   // Source clips are grouped in left/right pairs. Only player steps advance the pair.
   const side=pan?Math.floor(Math.random()*2):this.foot
   if(!pan)this.foot=1-side
   let i=side+2*Math.floor(Math.random()*(this.clips.length/2))
   if(i===this.last)i=(i+2)%this.clips.length
   this.last=i
   src.buffer=this.clips[i]
  }
  src.playbackRate.value=rate*(.989+.022*Math.random())
  // Preserve the mix while allowing the stereo heel transients more
  // headroom in the PCM bank. The slide has its own envelope.
  const trim=slide?1:.071/.031
  amp.gain.value=level*trim*(.96+.08*Math.random())
  src.connect(amp);amp.connect(pan||this.out)
  src.start()
  return {src,gain:amp.gain,end:ac.currentTime+src.buffer.duration/src.playbackRate.value}
 }
 // Listener-relative coordinates, including height when standing on a roof.
 locate(s,p,cam){
  if(cam){
   const v=sub([s.x,.08,s.z],cam[3])
   s.pan.setPosition(dot(v,cam[0]),dot(v,cam[1]),dot(v,cam[2]))
   return
  }
  const x=s.x-p.x,z=s.z-p.z
  s.pan.setPosition(x*cos(p.yaw)-z*sin(p.yaw),.08-p.y-1.62+.625*p.crouch,x*sin(p.yaw)+z*cos(p.yaw))
 }
 update(game,dt){
  if(!(dt>0))return
  const p=game.p,now=this.ac.currentTime
  if(!options.volume||((game.finished||p.down)&&!game.death)){
   if(this.player)this.reset()
   return
  }
  if(this.player!==p){
   this.reset()
   this.player=p;this.stride=p.stride;this.phase=.53
  }
  if(game.death){
   if(this.local)this.fade(this.local)
   this.local=null;this.contact=0;this.sliding=false
   this.bots(game,dt,now,game.death.cam)
   return
  }
  const dist=max(0,(p.stride-this.stride)/1.87),speed=dist/dt
  this.stride=p.stride
  // Track distance exactly, but smooth force and gait through changes of speed.
  this.speed+=(speed-this.speed)*(1-exp(-dt/.038))
  this.idle=speed<.35?this.idle+dt:0
  const sliding=p.ground&&p.slide>0&&speed>.35&&!p.mantle
  if(this.local&&this.local.end<=now)this.local=null
  if(this.sliding!==sliding||(!p.ground&&!this.contact&&this.local&&!this.local.landing)){
   this.fade(this.local);this.local=null
  }
  if(sliding){
   const level=.16*clamp(speed/10)*sqrt(clamp(p.slide/.45))
   // Let the recorded tail decay past the last movement tick. Interrupts
   // use fade() from the current gain, including slide-to-jump transitions.
   if(!this.sliding)this.local=this.voice(level,.89,null,true)
   else if(this.local)this.local.gain.setTargetAtTime(level,now,.048)
   this.phase=.08
  }else if(this.contact){
   this.fade(this.local)
   this.local=this.voice(this.walkGain*1.10,.91)
   this.local.landing=true
   this.phase=0
  }else if(!p.ground||p.mantle){
   this.phase=0
  }else if(speed<.35){
   // Let the last contact decay. Brief counter-strafes keep stride progress.
   if(this.idle>.12)this.phase=.53
  }else{
   const u=clamp((this.speed-walkSpeed)/(sprintSpeed-walkSpeed))
   const sprint=u*u*(3-2*u),low=p.crouch
   // Count actual metres travelled. Carry fractional contacts across gait changes.
   const metres=stepMetres(sprint,low)
   this.phase+=min(dist/metres,dt*3.72)
   if(this.phase>=1){
    this.phase%=1
    const level=(this.walkGain+this.stepGain*.105*sprint)*(1-.72*low)*clamp(this.speed/3)
    this.fade(this.local)
    this.local=this.voice(level,1-.028*low+.008*sprint)
   }
  }
  this.sliding=sliding;this.contact=0
  this.bots(game,dt,now)
 }
 bots(game,dt,now,cam=null){
  const p=game.p
  let free=null,best=null,level=0
  for(const s of this.slots){
   if(s.voice&&s.voice.end>now)this.locate(s,p,cam)
   else free=s
  }
  for(const b of game.bots){
   if(b.wait||b.pending){this.tracks.delete(b);continue}
   let t=this.tracks.get(b)
   if(!t){this.tracks.set(b,{step:b.step,phase:(b.id*.382)%1});continue}
   const travel=(b.step-t.step)/3.82
   t.step=b.step
   if(travel<dt*.4||travel>dt*12){t.phase=.25;continue}
   t.phase+=min(travel/1.58,dt*2.65)
   if(t.phase<1)continue
   t.phase%=1
   if(!free||now<this.nextBot)continue
   const d=cam?hypot(b.x-cam[3][0],b.z-cam[3][2],cam[3][1]-.08):hypot(b.x-p.x,b.z-p.z,p.y+1.54-p.crouch*.625)
   if(d>=19)continue
   const gain=.22*clamp(travel/(dt*2.6))*(b.sees?1:.48)*clamp((19-d)/6)/(1+.024*d*d)
   if(gain>level){best=b;level=gain}
  }
  if(best){
   free.x=best.x;free.z=best.z
   this.locate(free,p,cam)
   free.voice=this.voice(this.stepGain*level,1,free.pan)
   this.nextBot=now+.135
  }
 }
}
