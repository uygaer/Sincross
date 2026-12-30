// Pose scratch only. The weapon tracks drive both fitted glove rigs.
const sharedArms={pose:new Float32Array(53*12)}
function useCombat(){return typeof options==='undefined'||options.combatGloves!==false}
function activeHands(){return useCombat()?combatMesh():tacticalMesh()}
// Lower the MP7 tube by 4.5 mm. Leave the rail clamp fixed and shorten
// only the riser between the clamp and housing. Coordinates are bind-space.
const mpEye=[.00118,.0773,0]
function fitOptic(d){
 const mesh=d.mesh,id=d.bones.indexOf(194)
 for(let n=0;n<mesh.length/10;n++){
  if(mesh.skin[n*8]!==id)continue
  const j=10*n,x=mesh[j],y=mesh[j+1],z=mesh[j+2]
  if(y<=.0513)continue
  // The battery cap sits beside the tube. Reduce its depth and diameter
  // around the mounting face without pulling the tube sideways.
  const cap=(x<-.0165||abs(x+.014733)<.00001)&&abs(z+.00214)<.01356&&y>.0685
  const upper=phase(y,.0513,.0668)
  const scale=1+.24*upper,sx=scale*(cap?.74:1),sy=scale*(cap?.76:1),sz=cap?.82:1
  const cx=cap?-.014733:mpEye[0]
  mesh[j]=mpEye[0]+(cx-mpEye[0])*scale+(x-cx)*sx
  mesh[j+1]=mix(.0818,mpEye[1],upper)+(y-.0818)*sy
  if(cap)mesh[j+2]=-.00214+(z+.00214)*sz
  mesh.set(norm([mesh[j+3]/sx,mesh[j+4]/sy,mesh[j+5]/sz]),j+3)
 }
}
const rigs125=[loadout.mp,loadout.x4,loadout.bf,null,loadout.sg,loadout.ring]
for(const [i,d] of rigs125.entries()){
 if(!d)continue
 if(d.v){
  d.mesh=unpackModel(d,21+i)
  if(i===0)fitOptic(d)
  d.mesh.pose=new Float32Array(d.bones.length*12)
 }
 d.samples=new Int16Array(decodeAsset(d.q))
 d.stride=(53+d.bones.length)*8
 d.tmp=new Float32Array(d.stride)
}
function sampleRig(d,key,t,weight=1,firstBone=0){
 if(weight<=0)return
 const [first,last,duration]=d.clips[key]
 const f=clamp(t/duration)*last,lo=Math.floor(f),u=f-lo
 const a=(first+lo)*d.stride,b=(first+min(lo+1,last))*d.stride
 const src=d.samples,tmp=d.tmp,s=d.scale
 for(let j=firstBone*8;j<d.stride;j+=8){
  const x=a+j,y=b+j
  const flip=src[x]*src[y]+src[x+1]*src[y+1]+src[x+2]*src[y+2]+src[x+3]*src[y+3]<0?-1:1
  let q0=mix(src[x],flip*src[y],u)*s[0],q1=mix(src[x+1],flip*src[y+1],u)*s[1]
  let q2=mix(src[x+2],flip*src[y+2],u)*s[2],q3=mix(src[x+3],flip*src[y+3],u)*s[3]
  if(weight<1){
   const keep=(tmp[j]*q0+tmp[j+1]*q1+tmp[j+2]*q2+tmp[j+3]*q3<0?-1:1)*(1-weight)
   q0=q0*weight+keep*tmp[j];q1=q1*weight+keep*tmp[j+1]
   q2=q2*weight+keep*tmp[j+2];q3=q3*weight+keep*tmp[j+3]
  }
  const inv=1/sqrt(q0*q0+q1*q1+q2*q2+q3*q3)
  tmp[j]=q0*inv;tmp[j+1]=q1*inv;tmp[j+2]=q2*inv;tmp[j+3]=q3*inv
  for(let k=4;k<8;k++)tmp[j+k]=mix(tmp[j+k],mix(src[x+k],src[y+k],u)*s[k],weight)
 }
}
function matrices125(d,from=0,to=d.stride/8){
 const q=d.tmp
 for(let i=from;i<to;i++){
  const r=i<53?sharedArms.pose:d.mesh.pose,k=i<53?i*12:(i-53)*12,j=i*8
  const x=q[j],y=q[j+1],z=q[j+2],w=q[j+3],s=q[j+7]
  r[k]=(1-2*(y*y+z*z))*s;r[k+1]=2*(x*y-w*z)*s;r[k+2]=2*(x*z+w*y)*s
  r[k+4]=2*(x*y+w*z)*s;r[k+5]=(1-2*(x*x+z*z))*s;r[k+6]=2*(y*z-w*x)*s
  r[k+8]=2*(x*z-w*y)*s;r[k+9]=2*(y*z+w*x)*s;r[k+10]=(1-2*(x*x+y*y))*s
  const pivot=loadout.bind[i]||O
  for(let a=0;a<3;a++){
   const n=k+4*a
   r[n+3]=q[j+4+a]-r[n]*pivot[0]-r[n+1]*pivot[1]-r[n+2]*pivot[2]
  }
 }
}
function blockFrame(r,k=0){
 return [[r[k],r[k+4],r[k+8]],[r[k+1],r[k+5],r[k+9]],[r[k+2],r[k+6],r[k+10]],[r[k+3],r[k+7],r[k+11]]]
}
function transformArm(f,start,end,buf=sharedArms.pose){
 for(let i=start;i<end;i++){
  const k=12*i
  for(let j=0;j<4;j++){
   const x=buf[k+j],y=buf[k+4+j],z=buf[k+8+j]
   for(let row=0;row<3;row++)buf[k+j+4*row]=f[0][row]*x+f[1][row]*y+f[2][row]*z+(j===3?f[3][row]:0)
  }
 }
}
// Keep the elbow on the player's side of the camera. Use the imported forearm
// twist and solve the elbow from the final wrist, including sway and ADS.
function sleeveIK(k,blend=1,mode=0){
 const b=sharedArms.pose,bind=loadout.bind
 const wrist=pos(blockFrame(b,(k+6)*12),bind[k+6])
 const source=blockFrame(b,(k+5)*12)
 const toward=norm(vec(source,sub(bind[k+4],bind[k+6])))
 const sign=k?1:-1
 const elbow=mode===4&&!k?[-.33,-.67,.015]:[sign*.40,-.55,-.015]
 const guide=norm(sub(elbow,wrist))
 const dir=norm(add(mul(toward,1-blend),mul(guide,blend)))
 const axis=cross(toward,dir),c=clamp(dot(toward,dir),-1,1)
 function rotate(v){
  const tmp=cross(axis,v)
  return add(add(v,tmp),mul(cross(axis,tmp),1/max(.00001,1+c)))
 }
 const f=[rotate(source[0]),rotate(source[1]),rotate(source[2]),O]
 f[3]=sub(wrist,vec(f,bind[k+6]))
 for(let i=k+1;i<k+6;i++){
  for(let j=0;j<4;j++)for(let r=0;r<3;r++)b[i*12+r*4+j]=f[j][r]
 }
 if(mode===4&&!k){
  // The bare forearm normally ends under the cuff. Keep the elbow cap
  // below the view frustum, moving only the elbow-weighted vertices.
  const slope=tan(showgunLens*.5)
  const reach=(wrist[1]-wrist[2]*slope+.065)/max(.25,-dir[1]+dir[2]*slope)
  const stretch=clamp(reach-.268,0,.47)
  for(let i=1;i<=4;i++)for(let r=0;r<3;r++)b[i*12+4*r+3]+=dir[r]*stretch
 }
}
function finishArms(g,f,blend,mode,ring=false,grip=0,hold=0,pump=null){
 if(f!==I)transformArm(f,1,51)
 sleeveIK(0,blend,mode);sleeveIK(25,blend,mode)
 g.hands.part(I,(useCombat()?combatPose:tacticalPose)(ring,grip,mode===3,hold,pump))
}
const barrels=[
 {tip:[.001,-.006,.447],eye:mpEye},
 {tip:[0,.018,.133],eye:[-.0004,.039,0]},
 null,null,{tip:[0,0,.75],eye:[-.00005,.0368,.05]}
]
// The X4 has no draw clip. Follow the MP7 lift, counter-rotation and catch
// with a shorter two-handed arc about the pistol's own receiver. All offsets
// settle at identity so the GLB supplies the complete ready pose.
const x4Lift=wristTrack([
 [0,   .135,-.428,.247, -.12,-.91,-.13],
 [.145,.096,-.233,.127, -.079,-.64,-.058],
 [.36, .040,-.084,.038, -.032,-.25,.092],
 [.63,-.004,.010,-.009, .007,.032,.044],
 [.825,.002,-.004,.004, -.002,-.012,-.009],
 [1,0,0,0,0,0,0]
])
// Keep the first reversal on the existing draw sound.
const butterflyStop=.59
// Uniform cubic B-spline. Split the four weights into adjacent pairs so
// the regular rig sampler still handles quaternion signs and normalization.
// Filter the rise, inspection rolls and the two ends of the return.
function smoothButterfly(d,time,weight=1,firstBone=0){
 const sample=time*25,i=Math.floor(sample),u=sample-i
 const a=(1-u)**3/6,b=(4-6*u*u+3*u**3)/6,e=u**3/6
 const right=1-a-b,final=weight*right
 sampleRig(d,'scene',(i-1+b/(a+b))/25,weight*(a+b)/(1-final),firstBone)
 sampleRig(d,'scene',(i+1+e/right)/25,final,firstBone)
}
// Play the same opening rolls as F, starting below the screen. Keep
// both handles, the blade and every finger on the same 25 Hz source clock.
// Seconds, scene time, vertical travel, lateral travel, depth offset.
let butterflyRise
function butterflyOpening(t){
 butterflyRise??=wristTrack([
  [-.10,9.44,-.54,.059,-.029],
  [0,9.44,-.36,.047,-.025],
  [.14,9.60,-.050,.022,-.018],
  [.245,9.78,.073,.005,-.011],
  [butterflyDraw*butterflyStop,9.989,.047,0,-.005],
  [.53,10.295,-.030,0,-.030],
  [.82,10.817,.026,0,-.007],
  [1.075,11.276,-.006,0,-.020],
  [1.19,11.48,0,0,0],
  [1.52,11.9,0,0,0]
 ])
 return butterflyRise(t)
}
function drawButterfly(d,age,idle,join=0,clock=0){
 const t=age*butterflySpeed
 const [key,y,x,z]=butterflyOpening(t)
 smoothButterfly(d,mix(key,9.44+clock*butterflyRate,join),1,26)
 // The support hand keeps its own lift. Only translate the working
 // hand and the prop, leaving the tracked pin and finger contacts intact.
 for(let i=26*8;i<d.stride;i+=8){
  d.tmp[i+4]+=x*(1-join);d.tmp[i+5]+=y*(1-join);d.tmp[i+6]+=z*(1-join)
 }
 // The take catches the opposite handle. Align the blade's flat with
 // the ready grip during the turn, before the fingers close. Rotate all
 // four orientations around a common axis and reconstruct the pins below.
 if(t>.92){
  const q=d.tmp,j=53*8
  const half=1.31*phase(t,.92,1.12),s=sin(half),c=cos(half)
  const a=2*(q[j]*q[j+1]-q[j+2]*q[j+3])*s
  const b=(1-2*(q[j]**2+q[j+2]**2))*s
  const h=2*(q[j+1]*q[j+2]+q[j]*q[j+3])*s
  for(let i=j;i<d.stride;i+=8){
   const x=q[i],y=q[i+1],z=q[i+2],w=q[i+3]
   q[i]=c*x+a*w+b*z-h*y
   q[i+1]=c*y+b*w+h*x-a*z
   q[i+2]=c*z+h*w+a*y-b*x
   q[i+3]=c*w-a*x-b*y-h*z
  }
 }
 // Keep the latch on its local X hinge. The reverse catch swings it
 // past 180 degrees relative to idle, which would flip a global blend.
 if(key>11.16){
  const q=d.tmp,k=54*8,l=55*8
  const w=q[k]*q[l]+q[k+1]*q[l+1]+q[k+2]*q[l+2]+q[k+3]*q[l+3]
  const x=q[k+3]*q[l]-q[k]*q[l+3]-q[k+1]*q[l+2]+q[k+2]*q[l+1]
  const a=key>=11.28?-43.5*rad:mix(Math.atan(x/w),-43.5*rad,phase(key,11.16,11.28)),s=sin(a),c=cos(a)
  q[l]=q[k]*c+q[k+3]*s;q[l+1]=q[k+1]*c+q[k+2]*s
  q[l+2]=q[k+2]*c-q[k+1]*s;q[l+3]=q[k+3]*c-q[k]*s
 }
 if(t>1.13)sampleRig(d,'scene',idle,phase(t,1.13,1.52),26)
 return phase(key,11.22,11.67)
}
// Crossing 180 degrees between two moving poses can reverse a quaternion
// blend mid-turn. Start toward a fixed frame of the incoming action, then
// follow its clock once the remaining angle is small.
function bridgeButterfly(d,start,span,u,weight){
 sampleRig(d,'scene',start+span*.60,weight)
 if(u>.5)sampleRig(d,'scene',start+span*u,phase(u,.5,1))
}
// The return includes the throw, closed catch and two-hand latch. Skip
// redundant back-and-forth rolls and the static hold, never the airborne
// samples. The two takes meet below the bottom edge of the view.
const butterflyFinal=wristTrack([
 [4.78,17.936],[5,18.44],[5.22,18.84],[5.44,19.16],[5.82,19.60],
 [6.18,20.24],[6.355,20.48],[6.61,20.80],[6.665,20.96],[6.875,21.70],
 [7.02,22.02],[7.14,22.29],[7.205,22.42],[7.31,22.68],[7.5,23.00]
])
const butterflyReturn=wristTrack([[7.22,26.58],[7.31,26.714],[7.40,26.83],[7.505,26.96],[7.63,27.11],[7.79,27.24]])
// Ease the wrist down before the reversal, then carry the upward
// motion through the lock and decelerate into the existing idle pose.
const butterflyDip=wristTrack([
 [7.025,0],[7.13,.024],[7.21,.064],[7.295,.131],[7.34,.122],
 [7.40,.087],[7.485,.046],[7.575,.016],[7.705,0]
])
function displayButterfly(d,t,weight){
 if(t<=5){
  const key=9.44+t*butterflyRate
  const filter=phase(t,.21,.32)*(1-phase(t,4.84,5))
  if(filter<1)sampleRig(d,'scene',key,weight)
  if(filter)smoothButterfly(d,key,filter)
  return
 }
 if(t>=7.345){
  const key=butterflyReturn(t)[0]
  // Resume the filter after the below-frame grip reversal.
  if(t<7.37)sampleRig(d,'scene',key)
  return smoothButterfly(d,key,weight*phase(t,7.345,7.37))
 }
 const clock=butterflyFinal(t)[0]
 // Crossfade two pairs of matching frames instead of fast-forwarding
 // the repeated rolls. The throw and catch retain the original finger arc.
 if(t<5.29){
  sampleRig(d,'scene',clock)
  if(t>5.18)sampleRig(d,'scene',clock+1.30,phase(t,5.18,5.29))
 }else if(t<5.91){
  sampleRig(d,'scene',clock+1.30)
  if(t>5.69)sampleRig(d,'scene',clock+1.78,phase(t,5.69,5.91))
 }else{
  const key=clock+1.78+.92*phase(t,6.995,7.17)
  if(t<6.56)sampleRig(d,'scene',key)
  if(t>6.49)smoothButterfly(d,key,phase(t,6.49,6.56))
  // Lead only the four knife joints as the palm closes. The contact
  // now lands on the strong transient 290 ms into the roll sound.
  const lead=.051*phase(t,6.45,6.59)*(1-phase(t,6.61,6.69))
  if(lead)sampleRig(d,'scene',key+lead,1-phase(t,6.635,6.69),53)
  if(t>7.275)sampleRig(d,'scene',butterflyReturn(t)[0],phase(t,7.275,7.345))
 }
}
// All three clips meet at the same grip. The shell is its own source
// joint, hidden once it has entered the tube, and outside the feed cycle.
function pumpLoad(d,p,remaining,weight=1){
 const elapsed=p.shellDuration-remaining,feed=elapsed-sgStart
 let clip,phaseTime
 if(feed<0){clip='ReloadStart';phaseTime=elapsed/sgStart}
 else if(feed<sgLoop*p.shellCount){
  clip='Reload';phaseTime=feed/sgLoop%1
 }else{clip='ReloadEnd';phaseTime=1-remaining/sgEnd}
 sampleRig(d,clip,phaseTime*d.clips[clip][2],weight)
 return clip==='Reload'&&phaseTime<8/17
}
// Spread the two pump contacts across the recording, preserving the fire interval.
function pumpProgress(t){
 if(t<.23)return t/.23*42/75
 if(t<.43)return (42+6*(t-.23)/.20)/75
 return (48+27*(t-.43)/(gear[4].delay-.43))/75
}
const pumpZero=(()=>{
 const d=loadout.sg
 sampleRig(d,'Shoot',0)
 matrices125(d,53,54)
 const ring=pos(blockFrame(d.mesh.pose),barrels[4].eye)
 const zero=frame(I,O,.0079961,.0141)
 zero[3]=sub([0,0,-.363],vec(zero,ring))
 return zero
})()
// Receiver-local directions. Keep the trigger finger separate from the stock.
const pumpCurl=[
 [27,-6,35],[20,1,9],[14,6,-9],
 [49,-3,10],[22,17,-9],[2,16,-7],
 [43,3,2],[14,19,-13],[0,16,-6],
 [35,4,-9],[10,15,-12],[-2,14,-5]
].map(v=>norm(v))
function pumpFit(p){
 const time=p.check||p.priorCheck||0
 const wrap=phase(time,0,.18)*phase(inspectTime(4)-time,0,.18)*(p.check?1:phase(p.interrupt,0,.102))
 if(!wrap&&!p.ads)return null
 const body=blockFrame(loadout.sg.mesh.pose)
 // Follow the support hand only while it has moved off the pump onto the receiver.
 const support=wrap*phase(time,.28,.46)*phase(inspectTime(4)-time,.24,.4)
 return {body,wrap:.68*wrap,right:vec(body,[.006*wrap,.004*wrap,0]),
  left:vec(body,[.017*support-.004*p.ads,.005*support+.007*p.ads,-.006*p.ads])}
}
// Symmetric temporal filter on the complete pose, including the receiver.
// Start and finish on the idle sample and retain the interrupted blend.
function pumpWatch(d,t,weight=1){
 const w=weight*phase(t,0,.09)*phase(inspectTime(4)-t,0,.12)
 if(w<weight)sampleRig(d,'Shoot',0,(weight-w)/(1-w))
 if(!w)return
 const step=d.clips.Watch[2]/d.clips.Watch[1]*1.6
 let prior=1-w
 for(let j=-2;j<=2;j++){
  const part=w*(j===0?6:abs(j)===1?4:1)/16
  prior+=part
  sampleRig(d,'Watch',t+j*step,part/prior)
 }
}
function pumpPose(p,t){
 const d=loadout.sg,barrel=barrels[4]
 let visible=false
 if(p.equip)sampleRig(d,'Take',gear[4].draw-p.equip)
 else if(p.reload)visible=pumpLoad(d,p,p.reload)
 else if(p.check)pumpWatch(d,inspectTime(4)-p.check)
 else sampleRig(d,'Shoot',p.rigShot?d.clips.Shoot[2]*pumpProgress(gear[4].delay-p.rigShot):0)
 const fade=phase(p.interrupt,0,.102)
 if(fade){
  if(p.priorShell)visible=pumpLoad(d,p,p.priorShell,fade)
  else if(p.priorCheck)pumpWatch(d,inspectTime(4)-p.priorCheck,fade)
 }
 // No cross-fade through a parked shell behind the camera.
 if(!visible||!p.reload)d.tmp[55*8+7]=0
 matrices125(d)
 const body=blockFrame(d.mesh.pose)
 const stride=carryPhase(p),catchIn=phase(1-p.equip/gear[4].draw,.42,.99)
 const drift=(1-p.ads)*p.rigWalk*catchIn
 const move=sin(stride)*drift
 let f=frame(I,[p.swayX+.007*move,p.swayY-.012*p.land+.0037*drift*cos(2*stride),0],
  .009*move,0,.016*move)
 // Carry the receiver and both grips as one body. Foot travel drives
 // lateral swing once per stride and vertical compression twice.
 const sprint=phase(p.rigRun,0,1)*catchIn
 if(sprint>0){
  // Keep the stock tucked in. The shoulder dips on contact, then
  // the heavier muzzle trails the torso as it changes direction.
  const s=stride,step=cos(2*s-.52)
  const carry=frame(I,[.158+.014*sin(s-.18),.019+.0038*step,.031+.005*sin(2*s-.8)],
   .452+.021*sin(s-.6),-.145+.005*cos(2*s-.88),-.139+.026*sin(s+.21))
  f=blendGrip(f,carry,sprint)
 }
 // Fixed zero from the idle ghost ring and front bead. Never counteract
 // the animated receiver during recoil or the pump stroke.
 const ads=p.ads*phase(gear[4].draw-p.equip,.41,.625)
 if(ads>0)f=blendGrip(f,pumpZero,ads)
 return {f,tip:pos(f,pos(body,barrel.tip)),dir:norm(vec(f,body[2]))}
}
// MC_MP7_run_loop closes at sample 20. Samples 20..40 hold that pose.
// The hands and mechanical parts have constant receiver-local grips, so
// cache the moving root only. Interpolate cyclically across both footfalls.
function makeSprint(d,slot){
 const period=20,step=d.clips.run[2]/d.clips.run[1]
 function readRoot(key,t){
  sampleRig(d,key,t)
  matrices125(d,53,54)
  return blockFrame(d.mesh.pose)
 }
 const base=readRoot('idle',0)
 const frames=Array.from({length:period},(_,i)=>readRoot('run',i*step))
 const center=frames[0].map((v,j)=>v.map((_,k)=>frames.reduce((sum,b)=>sum+b[j][k],0)/period))
 const axis=blendGrip(base,center,slot===0?.70:.88)
 // Raise the resting point of the sprint without changing the camera.
 axis[3]=slot===0?[.070,-.143,-.430]:[.043,-.181,-.485]
 const keys=frames.map(b=>axis.map((v,j)=>add(v,mul(sub(b[j],center[j]),j===3?.33:.31))))
 // Dampen the double-frequency rise without flattening lateral travel.
 for(let i=0;i<period;i++){
  const u=2*PI*i/period
  keys[i][3][1]=axis[3][1]+.22*(frames[i][3][1]-center[3][1])+.0023*sin(u-.48)
  keys[i][3][0]+=.005*sin(u-.34)
  keys[i][3][2]+=.009*sin(u+.18)
 }
 const inverse=[0,1,2].map(i=>[base[0][i],base[1][i],base[2][i]])
 return function(around,stride,weight){
  const u=stride/(2*PI)%1*period,i=Math.floor(u),t=u-i
  const a=keys[(i+period-1)%period],b=keys[i],c=keys[(i+1)%period],d=keys[(i+2)%period]
  const t2=t*t,t3=t2*t
  const w0=t2-.5*(t+t3),w1=1-2.5*t2+1.5*t3,w2=.5*t+2*t2-1.5*t3,w3=.5*(t3-t2)
  function row(j){
   const v=[]
   for(let k=0;k<3;k++)v[k]=mix(base[j][k],a[j][k]*w0+b[j][k]*w1+c[j][k]*w2+d[j][k]*w3,weight)
   return v
  }
  // Apply one rigid delta to the receiver, sights, wrists and muzzle.
  const z=norm(row(2)),x=norm(cross(row(1),z))
  const target=[x,cross(z,x),z]
  const f=[vec(target,inverse[0]),vec(target,inverse[1]),vec(target,inverse[2])]
  f[3]=add(around[3],sub(row(3),vec(f,base[3])))
  return f
 }
}
// Both authored run loops close at key 20. Keep each model's own grip.
const carryLoops=[makeSprint(loadout.mp,0),makeSprint(loadout.x4,1)]

// Seat the closed pair against the palm side of the middle and ring fingers.
// Work in the held handle's frame, since inspection reverses the grip.
// Move the entire knife together without editing the glove or hinge rotations.
function seatButterfly(d,amount){
 matrices125(d,54,55)
 const handle=blockFrame(d.mesh.pose,12)
 const center=pos(handle,[0,-.0845,0])
 const palm=[0,0,0],grip=[0,0,0]
 for(let j=38;j<=45;j++)for(let i=0;i<3;i++){
  const v=d.tmp[8*j+4+i]
  grip[i]+=v/8
  if((j-38)%4<2)palm[i]+=v/4
 }
 const [normal,axis,width]=handle.slice(0,3).map(norm)
 const toward=sub(palm,center)
 const depth=clamp(.39*dot(toward,normal),-.009,.009)
 const across=clamp(.87*dot(toward,width),-.007,.007)
 const along=clamp(.8*dot(sub(grip,center),axis),-.023,.023)
 const shift=add(add(mul(normal,depth),mul(width,across)),mul(axis,along))
 for(let j=53;j<57;j++)for(let i=0;i<3;i++)d.tmp[j*8+4+i]+=shift[i]*amount
}
function rigPose(p,t,lower=0){
 if(p.slot===2&&p.karambit)return karambitPose(p,lower)
 if(p.slot===4)return pumpPose(p,t)
 const slot=p.slot,d=rigs125[slot],blade=slot===2
 const draw=slot===1?1-clamp(p.equip/gear[1].draw):1
 const angle=carryPhase(p)
 const caught=phase(1-p.equip/(blade?butterflyDraw:gear[slot].draw),slot===0?.54:.38,.985)
 const a=p.ads*phase(draw,.72,1),walk=(p.rigWalk||0)*caught,run=p.rigRun||0
 let f=I,show=0,turnBlade=null,grip=0,close=0
 if(blade){
  const lift=1-p.equip/butterflyDraw
  const rising=p.equip>0||p.bfIntro>0
  const age=p.equip?butterflyDraw-p.equip:butterflyIntro-p.bfIntro
  const cycle=(rising?max(0,age-butterflyDraw):p.bfIdle)%2.64,idle=27.24+cycle
  let relaxed=phase(lift,.15,.91)
  if(p.equip){
   smoothButterfly(d,26.64+.60*lift)
   if(lift>.65)sampleRig(d,'scene',27.24-p.equip,phase(lift,.65,1))
  }else{
   sampleRig(d,'scene',idle)
   if(cycle>2.38)sampleRig(d,'scene',27.24,phase(cycle,2.38,2.64))
  }
  const swing=clamp(1-p.slash/butterflySwing),u=mix(swing,phase(swing,0,1),.16)
  const joining=p.knifeJoin>=0&&(p.spin||p.slash&&p.cutFrom)&&age<max(.38,p.knifeJoin+.21)
  let seat=rising&&!joining?drawButterfly(d,age,idle):1,vertical=0
  let catchGrip=0
  if(p.spin||p.slash&&p.cutFrom&&u<.18){
   const elapsed=(butterflyDisplay-(p.spin||p.cutFrom))*butterflySpeed
   const weight=p.spin?1:1-phase(u,0,.18)
   const inspecting=(joining?phase(age-p.knifeJoin,0,.21):phase(elapsed,0,.21))*(1-phase(elapsed,7.60,7.79))
   if(joining){
    // Blend the support arm, but move the spinning hand and pins along
    // one continuous source timeline instead of mixing opposite rotations.
    smoothButterfly(d,9.44+elapsed*butterflyRate,inspecting)
    seat=drawButterfly(d,age,idle,inspecting,elapsed)
   }else if(rising&&elapsed<.21)
    bridgeButterfly(d,9.44,.21*butterflyRate,elapsed/.21,inspecting)
   else displayButterfly(d,elapsed,inspecting)
   // Tip the spinning pair around the finger contact. The shared sleeve
   // sits closer to the trajectory than the original GLB's bare arm.
   const roll=weight*(accent(elapsed,5.57,5.68,5.79)+accent(elapsed,5.92,6.023,6.11))
   if(roll){
    const pivot=d.tmp.subarray(53*8+4,53*8+7)
    const turn=frame(I,O,-.68*roll)
    turn[3]=sub(pivot,vec(turn,pivot))
    turnBlade=turn
   }
   close=weight*phase(elapsed,6.90,7.023)*(1-phase(elapsed,7.114,7.19))
   // Keep the glove wrapped until the hand actually opens. The handles
   // turn freely across the open palm before the reverse grip closes.
   const reverse=phase(elapsed,3.39,3.45)*(1-phase(elapsed,3.59,3.68))+
                 phase(elapsed,3.755,3.835)*(1-phase(elapsed,4.09,4.18))
   catchGrip=weight*(reverse+phase(elapsed,6.565,6.68)*(1-phase(elapsed,7.26,7.31)))
   // Follow the low rotations just enough to keep the knuckles visible.
   vertical=weight*(.047*phase(elapsed,5.3,5.65)*(1-phase(elapsed,6.14,6.34))
      +.026*accent(elapsed,6.75,7.02,7.22)-(elapsed>7.025?butterflyDip(elapsed)[0]:0))
   relaxed*=1-inspecting
   // Only tighten the grip when the two handles are together.
   seat=seat*(1-inspecting)+inspecting*max(
    phase(elapsed,.99,1.24)*(1-phase(elapsed,3.45,3.7)),
    phase(elapsed,3.9,4.09)*(1-phase(elapsed,4.79,5.02)),
    phase(elapsed,7.35,7.535))
  }
  if(p.slash){
   const cutting=phase(u,0,.18)*(1-phase(u,.78,1))
   if(rising&&u<.18)bridgeButterfly(d,31.88,.18*.88,u/.18,cutting)
   else sampleRig(d,'scene',31.88+.88*u,cutting)
   relaxed*=1-cutting
   if(rising)seat=mix(seat,1,cutting)
  }
  if(lower&&!p.spin&&!p.slash&&!rising)
   sampleRig(d,'scene',33.0+.36*lower,phase(lower,0,.4))
  if(seat>0)seatButterfly(d,seat)
  grip=mix(seat,1,catchGrip)
  // Offset the left chain together before solving the sleeve. The idle wrist
  // is 0.27 m off axis. Preserve the authored contacts in active clips.
  const inward=.054*relaxed
  for(let joint=1;joint<=25;joint++)d.tmp[8*joint+4]+=inward
  const sprint=phase(run,0,1)*caught,arc=sin(angle-.29)
  const stride=walk*sin(angle)
  f=frame(I,[.007*stride+p.swayX+.006*sprint*arc,
   .0034*walk*cos(2*angle-.51)+p.swayY-.021*sprint+vertical,-.028+sprint*(.032+.009*arc)],
   -.079*sprint,.033*sprint*arc,sprint*(.112+.032*sin(angle-.58)))
  if(lower&&(p.spin||p.slash||rising)){
   // An interrupted action leaves from its actual pose, not an idle fist.
   f[3][1]-=.74*lower*lower
   f[3][0]+=.09*lower*lower
  }
 }else{
  sampleRig(d,'idle',t%d.clips.idle[2])
  const sprint=phase(run,0,1)*caught
  sampleRig(d,'walk',(angle/(2*PI)%1)*d.clips.walk[2],walk*(1-sprint))
  if(p.equip){
   const q=1-p.equip/gear[slot].draw
   if(slot===0)sampleRig(d,'draw',q*d.clips.draw[2],1-phase(q,.88,1))
  }else if(p.reload){
   const key=p.ammo?'reload':'full',rate=slot===0?mpReloadRate:1
   const length=loadTime(p)*rate,elapsed=length-p.reload*rate
   // Last round and empty reload meet with the slide held back.
   const entry=slot===1&&!p.ammo&&p.lastShot?1:phase(elapsed,0,.075)
   sampleRig(d,key,elapsed,entry*(1-phase(elapsed,length-.085,length)))
   show=phase(elapsed,0,.24)*(1-phase(elapsed,length-.25,length))
  }else if(p.check){
   const length=inspectTime(slot),elapsed=length-p.check
   show=phase(elapsed,0,.21)*(1-phase(elapsed,length-.26,length))
   sampleRig(d,'inspect',elapsed,phase(elapsed,0,.09)*(1-phase(elapsed,length-.12,length)))
  }else if(p.rigShot>0){
   const key=p.lastShot&&d.clips.last?'last':'fire'
   const length=d.clips[key][2],elapsed=length-p.rigShot
   sampleRig(d,key,elapsed,key==='last'?1:1-phase(elapsed,length-.09,length))
  }
  if(slot===0&&p.settle&&!p.rigShot&&!p.check&&!p.reload&&d.clips.after)
   sampleRig(d,'after',25/30-p.settle,(1-sprint)*phase(p.settle,0,.09))
  const residual=phase(p.interrupt||0,0,.102)
  if(residual){
   if(p.priorCheck){
    const age=inspectTime(slot)-p.priorCheck
    show=residual*phase(age,0,.21)*phase(p.priorCheck,0,.26)
    sampleRig(d,'inspect',age,show)
   }
  }
  matrices125(d)
  const body=blockFrame(d.mesh.pose),ref=barrels[slot]
  const centre=pos(body,ref.eye)
  const offset=[p.swayX*(1-a)+(slot===1?0:.012),(slot===1?0:-.018)+p.swayY*(1-a)-.013*p.land,0]
  const around=frame(I,offset)
  if(draw<1){
   const [x,y,z,yaw,pitch,roll]=x4Lift(draw)
   f=frame(around,O,yaw,pitch,roll)
   f[3]=add(add(offset,[x,y,z]),sub(body[3],vec(f,body[3])))
  }else f=around
  if(sprint>0){
   const carry=carryLoops[slot](around,angle,sprint)
   // Retain the pistol's draw arc around the current receiver until seated.
   f=draw<1?blendGrip(f,carry,caught):carry
  }
  if(a>0){
   // Mechanical sights follow the actual receiver axis. Preserve the fire impulse.
   const ads=[[body[0][0],body[1][0],body[2][0]],[body[0][1],body[1][1],body[2][1]],[body[0][2],body[1][2],body[2][2]],O]
   for(const axis of ads.slice(0,3)){axis[0]*=-1;axis[2]*=-1}
   ads[3]=sub([0,-.013*p.kick,centre[2]+.015*p.kick+(slot===0?.101:.077)],vec(ads,centre))
   f=blendGrip(f,ads,a)
  }
  const tip=pos(f,pos(body,ref.tip))
  return {f,tip,dir:norm(vec(f,body[2]))}
 }
 matrices125(d)
 // Blending two global poses can separate a latch from its pivot, especially
 // on a cancelled spin. Reattach around each pin without changing rotations.
 const pin=(parent,child,y,z)=>{
  const m=d.mesh.pose
  for(let i=0;i<3;i++){
   const a=12*parent+4*i,b=12*child+4*i
   m[b+3]=m[a+3]+(m[a+1]-m[b+1])*y+(m[a+2]-m[b+2])*z
  }
 }
 if(turnBlade)transformArm(turnBlade,0,4,d.mesh.pose)
 pin(0,1,-.00810,-.00814)
 pin(0,3,-.00812,.00822)
 pin(1,2,-.16044,-.00794)
 if(grip)(useCombat()?seatCombatPair:seatTacticalPair)(d.mesh,grip,close)
 return {f,grip}
}
function importedView(g,p,t,lower=0){
 const {f,tip,dir,mesh,grip}=rigPose(p,t,lower)
 // Stabilize only the closed portions of the butterfly take. Release
 // the thumb before the toss and taper the correction on a cut.
 let hold=0
 if(p.slot===2&&!p.karambit&&(p.spin||p.slash&&p.cutFrom)){
  const age=(butterflyDisplay-(p.spin||p.cutFrom))*butterflySpeed
  hold=phase(age,.90,1.22)*(1-phase(age,3.89,4.23))+
       phase(age,6.45,6.70)*(1-phase(age,7.4,7.65))
  if(!p.spin)hold*=1-phase(1-p.slash/butterflySwing,0,.18)
 }
 finishArms(g,f,p.slot===4?1:p.slot===1?.76:.57,p.slot===4?4:0,p.slot===2&&p.karambit,grip,hold,p.slot===4?pumpFit(p):null)
 g.hands.optic=p.slot===0?phase(p.ads,0,1):0
 g.hands.part(f,mesh||rigs125[p.slot].mesh)
 if(tip&&p.flash>0){
  const size=p.slot===4?1.65:1
  g.rod(I,tip,add(tip,mul(dir,.115*size)),.032*size,0xffda85,7,.002,3)
 }
}

// The ring is the mesh origin. The hand and the moving ring share a
// 60 Hz clock. The rest clip has a lower sample rate for its slow drift.
function karambitRig(){
 const d=karambitData
 if(!d.mesh){
  d.mesh=unpackModel(d,24)
  // Keep the ring and grip fixed. Extend the curved blade past the palm,
  // including the inverse transpose for normals on the tapered transition.
  for(let k=0;k<d.mesh.length;k+=10){
   const v=d.mesh,x=-v[k],u=clamp((x-.080)/.05)
   if(!u)continue
   const offset=.172485*(x>.130?x-.105:.05*u*u*u*(1-.5*u))
   const scale=1+.026*u*u*(3-2*u)
   const nx=(v[k+3]+(v[k+1]*v[k+4]+v[k+2]*v[k+5])*.156*u*(1-u)/(.05*scale))/(1+.172485*u*u*(3-2*u))
   v[k]-=offset;v[k+1]*=scale;v[k+2]*=scale
   v.set(norm([nx,v[k+4]/scale,v[k+5]/scale]),k+3)
  }
  d.mesh.skin=new Float32Array(d.mesh.length/10*8)
  for(let j=4;j<d.mesh.skin.length;j+=8)d.mesh.skin[j]=1
  d.mesh.pose=new Float32Array(12)
  d.samples=new Int16Array(decodeAsset(d.q))
  d.stride=54*8
  d.tmp=new Float32Array(d.stride)
  d.v=d.i=d.q=null
 }
 return d
}
function karambitPose(p,lower){
 const d=karambitRig(),age=p.bfIdle,angle=carryPhase(p)
 const run=phase(p.rigRun||0,0,1),walk=p.rigWalk||0
 const slash=p.slash?1-p.slash/butterflySwing:1
 const from=p.spin||(p.slash&&p.cutFrom)
 const inspecting=from?karambitInspect-from:0
 const idle=age%d.clips.idle[2]
 const recover=phase(p.kRecover||0,0,karambitRecovery)
 // Route the long return arc through a consistent reference frame.
 // This keeps the glove's shortest quaternion arc stable as idle loops.
 const settle=max(recover,p.slash&&p.kPrev>=0?p.kCarry:0)
 sampleRig(d,'idle',idle)
 if(settle)sampleRig(d,'idle',0,phase(settle,0,.055))
 if(p.kDraw>0){
  const t=1-p.kDraw
  // Let the support hand follow through instead of freezing at frame 53.
  sampleRig(d,'draw',t,1-phase(t,.61,1))
 }
 if(p.kRecover>0&&!p.slash){
  const tail='swing_'+p.kStroke
  sampleRig(d,tail,d.clips[tail][2],phase(p.kRecover,0,karambitRecovery))
 }
 if(from&&(!p.slash||slash<.18)){
  // Crossfade the moving wrist directly into the opening of the spin.
  // Frames 45–185 are a long display hold, not part of the turn.
  const key=karInspectPath(inspecting)[0]
  const weight=phase(inspecting,0,.085)*phase(from,0,.16)
  const sample=key-(key>=277?48:key>=253?24:0)
  if(p.knifeJoin>=0&&inspecting<.085){
   // Approach a fixed wrist orientation first, then follow the live turn.
   // This keeps the ring on one rotation arc even during the rapid draw.
   const u=clamp((inspecting+karLead)/(.085+karLead))
   sampleRig(d,'inspect',.11,phase(u,0,1))
   sampleRig(d,'inspect',.085*2.12*u,phase(u,.59,1))
  }else if(inspecting<.33){
   sampleRig(d,'inspect',inspecting*2.12,weight)
   sampleRig(d,'inspect',sample/60,phase(inspecting,.09,.255),26)
  }else{
   sampleRig(d,'inspect',sample/60,weight)
   if(key<277&&sample>244)
    sampleRig(d,'inspect',(sample-24)/60,phase(sample,244,253))
  }
 }
 if(p.slash){
  // Start the next cut on the side where the previous one ended.
  // Match each edge crossing to the existing hit tick.
  const key='swing_'+p.kStroke
  const u=karambitPaths[p.kStroke](slash)[0]
  if(p.kPrev>=0&&slash<(p.kStroke===1 ? .225 : .18)){
   const previous='swing_'+p.kPrev
   sampleRig(d,previous,d.clips[previous][2],p.kCarry)
  }
  const length=d.clips[key][2]
  if(p.kStroke===1&&p.kPrev>=0){
   // Ease from the ending wrist on the left into the returning sweep.
   if(slash<.225)sampleRig(d,key,.085*length,phase(slash,0,.19))
   sampleRig(d,key,u*length,phase(slash,.095,.225))
  }else{
   if(slash<.18)sampleRig(d,key,.095*length,phase(slash,p.kPrev>=0?0:.03,.18))
   if(slash>.085)sampleRig(d,key,u*length,phase(slash,.085,.18))
  }
 }
 if(lower&&!p.slash&&!p.spin&&!p.kDraw&&!p.kRecover)
  sampleRig(d,'holster',lower*d.clips.holster[2],phase(lower,0,.45))
 matrices125(d)
 // Lower both hands and the ring together, without changing the grip.
 // Smoothed movement strength and foot travel come from the existing gait.
 const lift=p.knifeJoin>=0&&from?1-phase(inspecting,-karLead,.085):1
 const carry=run*(1-phase(p.kDraw||0,0,.20)*lift)
 const sway=sin(angle-.22),step=cos(2*angle-.48)
 const f=frame(I,[
  p.swayX+.024+.006*walk*sin(angle)+carry*(.003*sway-.005),
  p.swayY-.036+.004*walk*cos(2*angle)+carry*(.0015*step-.024),
  -.044+carry*(.009+.002*sin(2*angle-.75))
 ])
 if(lower)f[3][1]-=.55*lower*lower
 return {f,mesh:d.mesh}
}
const karInspectPath=wristTrack([
 [0,182],[.12,194],[.255,209],[.33,215],[.49,227],
 [.82,251],[1.15,275],[1.48,299],[1.74,316],[1.96,333],[2.06,338]
])
const karambitPaths=[.407,.287,.327,.335].map((contact,i)=>i===1?wristTrack([
 [0,0],[.13,.092],[.128/.436,contact],[.52,.44],[.78,.564],[1,.667]
]):wristTrack([
 [0,0],[.14,.13],[.128/.436,contact],[.54,.60],[.82,.88],[1,1]
]))
