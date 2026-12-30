// Draw each imported model in one indexed batch. Only the 63 weighted
// joints are sampled at runtime. The scene, camera and control rig stay offline.
function decodeAsset(s){
 if(typeof Uint8Array.fromBase64==='function')return Uint8Array.fromBase64(s).buffer
 const a=new Uint8Array(Math.floor(s.replace(/=+$/,'').length*3/4))
 if(typeof atob==='function'){
  const bytes=atob(s)
  for(let i=0;i<a.length;i++)a[i]=bytes.charCodeAt(i)
 }else{
  const abc='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
  let bits=0,v=0,k=0
  for(let i=0;k<a.length;i++){
   v=(v<<6)|abc.indexOf(s[i]);bits+=6
   if(bits>=8){bits-=8;a[k++]=v>>bits}
  }
 }
 return a.buffer
}
function unpackModel(data,material){
 const v=new Int16Array(decodeAsset(data.v)),mesh=new Float32Array(v.length/8*10)
 mesh.indices=new Uint16Array(decodeAsset(data.i))
 for(let i=0,k=0;i<v.length;i+=8,k+=10){
  for(let j=0;j<8;j++)mesh[k+j]=v[i+j]/(j<3?15000:32000)
  mesh[k+9]=material
 }
 if(data.weights){
  const w=new Uint8Array(decodeAsset(data.weights))
  mesh.skin=new Float32Array(w.length)
  for(let i=0;i<w.length;i+=8){
   const sum=w[i+4]+w[i+5]+w[i+6]+w[i+7]
   for(let j=0;j<4;j++){
    mesh.skin[i+j]=w[i+j]
    mesh.skin[i+4+j]=w[i+4+j]/sum
    // The FBX bind conversion changes handedness.
    if(j<3)mesh[i/8*10+3+j]*=-1
   }
  }
 }
 return mesh
}
const uzoMesh=unpackModel(armory.uzo,20)
const uzoPose=new Float32Array(63*12)
const uzoKeys=(()=>{
 const raw=new Int16Array(decodeAsset(armory.uzo.frames))
 return Float32Array.from(raw,(v,i)=>v*armory.uzo.factors[i%4])
})()
// Linear interpolation at the render timestamp, independent of simulation rate.
// The additive fire track preserves the aligned sights during a burst.
function uzoSample(clip,phase,amount=1,additive=false){
 if(amount<=0)return
 const [first,last]=armory.uzo.clips[clip],x=clamp(phase)*last
 const lo=Math.floor(x),f=x-lo,N=uzoPose.length
 const start=N*(first+lo),next=N*(first+min(last,lo+1)),base=N*first
 for(let i=0;i<N;i++){
  const v=mix(uzoKeys[start+i],uzoKeys[next+i],f)
  uzoPose[i]=additive?uzoPose[i]+amount*(v-uzoKeys[base+i]):mix(uzoPose[i],v,amount)
 }
}
function uzoFrame(p){
 const t=p.uzoCycle,a=p.uzoAim
 const stride=carryPhase(p)/(2*PI)
 // The idle, aim and stride layers keep moving underneath the first
 // 105 ms of an action. This avoids snapping back to neutral mid-sprint.
 let track=-1,elapsed=0,length=1
 if(p.equip){track=0;length=gear[3].draw;elapsed=length-p.equip}
 else if(p.reload){track=p.ammo?9:10;length=loadTime(p);elapsed=length-p.reload}
 else if(p.check){track=11;length=inspectTime(3);elapsed=length-p.check}
 else if(p.stow){track=12;length=.18;elapsed=length-p.stow}
 else if(p.selector){track=8;length=11/30;elapsed=length-p.selector}
 const loading=track===9||track===10
 const rate=track===10?uzoEmptyRate:1
 const weight=track<0?0:track===0?phase(p.equip,0,.19+.16*p.uzoRun):phase(elapsed,0,track===12?.058:.105/rate)*
  (loading?phase(p.reload,0,.21/rate):track===11?phase(p.check,.22,.68):1)
 if(weight<1){
  const age=(t*30)%183
  if(age<74)uzoSample(1,age/74)
  else uzoSample(2,(age-74)/109)
  uzoSample(3,stride%1,p.uzoWalk*(1-p.uzoRun))
  uzoSample(4,stride%1,p.uzoRun)
  if(a>0){
   // Crossfade on reversal so a quick aim tap never jumps between tracks.
   const fade=phase(a,0,.33)
   uzoSample(5,a,fade)
   uzoSample(6,1-a,fade*p.uzoOut)
  }
  if(track<0&&p.fireCD>0)uzoSample(7,1-p.fireCD/gear[3].delay,.68-.39*a,true)
 }
 if(track>=0){
  const progress=track===0?uzoDrawFrame(elapsed/length)/armory.uzo.clips[0][1]:
   loading?elapsed*rate*30/armory.uzo.clips[track][1]:elapsed/length
  uzoSample(track,progress,weight)
 }
 // Ease the authored centre-framed hip pose away from the reticle.
 // Return with the authored lowering motion before the clip holds its final pose.
 const ads=phase(a,0,1)
 const inspect=track===11?phase(elapsed,0,.24)*phase(p.check,.38,1.13):0
 const show=loading?phase(elapsed,0,.24/rate)*phase(p.reload,0,.39/rate):inspect
 const free=(1-ads)*(1-show)
 const frameOffset=[(.048+p.swayX*.42)*free-.00033*ads,(-.039+p.swayY*.44-.022*p.land)*free+.0091*ads,.006*p.kick]
 // Enter from below the screen instead of cutting directly to frame zero.
 if(track===0)frameOffset[1]-=.035*(1-phase(elapsed,0,.297))
 const f=frame(I,frameOffset)
 const k=armory.uzo.body*12,point=armory.uzo.tip
 const axis=[[],[],[],[]]
 for(let i=0;i<3;i++)for(let j=0;j<4;j++)axis[j][i]=uzoPose[k+i*4+j]
 axis[3]=add(axis[3],frameOffset)
 return {f,axis,tip:pos(axis,point)}
}
function uzoView(g,p,t){
 const {f,axis,tip}=uzoFrame(p)
 g.hands.part(f,uzoMesh)
 {
  sharedArms.pose.set(uzoPose.subarray(0,sharedArms.pose.length))
  finishArms(g,f,.65,3)
  if(p.reload&&!p.ammo&&!p.equip){
   // Use the same 30 Hz source clock as the empty reload track.
   const key=(uzoEmpty-p.reload)*uzoEmptyRate*30
   const grip=phase(key,59,63.5)*(1-phase(key,75.8,78.6))
   if(grip)(useCombat()?combatRack:tacticalRack)(f,grip)
  }
 }
 if(p.flash>0){
  const end=add(tip,mul(axis[2],.131))
  g.rod(I,tip,end,.032,0xffdf93,6,.002,3)
  for(let i=0;i<4;i++){
   const phi=i*PI/2+t*13
   g.bar(I,tip,add(tip,vec(axis,[.043*cos(phi),.043*sin(phi),.058])),.012,.009,0xffae42,0,3)
  }
 }
}
