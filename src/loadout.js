// One UZO vertex buffer, UV atlas and weight stream. Only draw the arm subset.
// The original complete model and its 13 clips still use uzoFrame, unchanged.
const sharedArms=uzoMesh.subarray(0,loadout.armVertices*10)
sharedArms.skin=uzoMesh.skin.subarray(0,loadout.armVertices*8)
sharedArms.pose=new Float32Array(53*12)
sharedArms.indices=(()=>{
 const ids=uzoMesh.indices,keep=[],leftCloth=[]
 for(let i=0;i<loadout.armIndices;i+=3){
  if(i<loadout.sleeveIndices){
   let arm=true
   for(let j=i;j<i+3;j++){
    const off=ids[j]*8
    let weight=0
    for(let k=0;k<4;k++){
     const b=sharedArms.skin[off+k]
     if(b>=2&&b<=6||b>=27&&b<=31)weight+=sharedArms.skin[off+4+k]
    }
    if(weight<.6)arm=false
   }
   if(!arm)continue
   // Keep the left sleeve at the end of the same index stream. The
   // shotgun can skip it without another VAO, draw call or copy of the skin.
   if(sharedArms.skin[8*ids[i]]<26){
    leftCloth.push(ids[i],ids[i+1],ids[i+2]);continue
   }
  }
  keep.push(ids[i],ids[i+1],ids[i+2])
 }
 sharedArms.bareCount=keep.length
 return new Uint16Array(keep.concat(leftCloth))
})()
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
function sampleRig(d,key,t,weight=1){
 if(weight<=0)return
 const [first,last,duration]=d.clips[key]
 const f=clamp(t/duration)*last,lo=Math.floor(f),u=f-lo
 const a=(first+lo)*d.stride,b=(first+min(lo+1,last))*d.stride
 const src=d.samples,tmp=d.tmp,s=d.scale
 for(let j=0;j<d.stride;j+=8){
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
function transformArm(f,start,end){
 const buf=sharedArms.pose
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
function finishArms(g,f,blend,mode){
 if(f!==I)transformArm(f,1,51)
 sleeveIK(0,blend,mode);sleeveIK(25,blend,mode)
 g.hands.part(I,sharedArms)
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
const butterflyLift=wristTrack([[0,26.535],[.23,26.696],[.56,26.887],[.72,26.973],[1,27.24]])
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
function pumpPose(p,t){
 const d=loadout.sg,barrel=barrels[4]
 let visible=false
 if(p.equip)sampleRig(d,'Take',gear[4].draw-p.equip)
 else if(p.reload)visible=pumpLoad(d,p,p.reload)
 else if(p.check)sampleRig(d,'Watch',inspectTime(4)-p.check)
 else sampleRig(d,'Shoot',p.rigShot?d.clips.Shoot[2]*pumpProgress(gear[4].delay-p.rigShot):0)
 const fade=phase(p.interrupt,0,.102)
 if(fade){
  if(p.priorShell)visible=pumpLoad(d,p,p.priorShell,fade)
  else if(p.priorCheck)sampleRig(d,'Watch',inspectTime(4)-p.priorCheck,fade)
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
function rigPose(p,t){
 if(p.slot===4)return pumpPose(p,t)
 const slot=p.slot,d=rigs125[slot],blade=slot===2
 const draw=slot===1?1-clamp(p.equip/gear[1].draw):1
 const angle=carryPhase(p)
 const caught=phase(1-p.equip/(blade?butterflyDraw:gear[slot].draw),slot===0?.54:.38,.985)
 const a=p.ads*phase(draw,.72,1),walk=(p.rigWalk||0)*caught,run=p.rigRun||0
 let f=I,show=0
 if(blade){
  // The asset is a single 25 fps scene. Keep its flip, idle and display sections intact.
  // No wall-clock branch at the catch. Start the idle exactly at the
  // last draw sample, then loop inside the continuous take.
  let relaxed=phase(1-p.equip/butterflyDraw,.15,.91)
  if(p.equip)sampleRig(d,'scene',butterflyLift(1-p.equip/butterflyDraw)[0])
  else {
   const cycle=p.bfIdle%2.64
   sampleRig(d,'scene',27.24+cycle)
   if(cycle>2.38)sampleRig(d,'scene',27.24,phase(cycle,2.38,2.64))
  }
  const t=clamp(1-p.slash/butterflySwing),u=mix(t,phase(t,0,1),.16)
  let seat=phase(1-p.equip/butterflyDraw,.53,.93)
  if(p.spin||p.slash&&p.cutFrom&&u<.22){
   const elapsed=butterflyDisplay-(p.spin||p.cutFrom)
   const inspecting=phase(elapsed,0,.21)*(1-phase(elapsed,7.60,butterflyDisplay))
   const catchWeight=phase(elapsed,7.065,7.41)
   if(catchWeight<1)sampleRig(d,'scene',butterflyTime(elapsed),inspecting)
   if(catchWeight>0){
    const catchTime=26.69+.55*clamp((elapsed-7.065)/.725)
    sampleRig(d,'scene',catchTime,catchWeight*inspecting)
   }
   relaxed*=1-inspecting
   // Only tighten the grip when the two handles are together.
   seat=1-inspecting+inspecting*max(
    phase(elapsed,.99,1.24)*(1-phase(elapsed,3.45,3.7)),
    phase(elapsed,3.9,4.09)*(1-phase(elapsed,4.79,5.02)),
    phase(elapsed,7.32,7.62))
  }
  if(p.slash){
   const cutting=phase(u,0,.18)*(1-phase(u,.78,1))
   sampleRig(d,'scene',31.88+.88*u,cutting)
   relaxed*=1-cutting
  }
  if(seat>0)seatButterfly(d,seat)
  // Offset the left chain together before solving the sleeve. The idle wrist
  // is 0.27 m off axis. Preserve the authored contacts in active clips.
  const inward=.054*relaxed
  for(let joint=1;joint<=25;joint++)d.tmp[8*joint+4]+=inward
  const sprint=phase(run,0,1)*caught,arc=sin(angle-.29)
  const stride=walk*sin(angle)
  f=frame(I,[.007*stride+p.swayX+.006*sprint*arc,
   .0034*walk*cos(2*angle-.51)+p.swayY-.021*sprint,-.028+sprint*(.032+.009*arc)],
   -.079*sprint,.033*sprint*arc,sprint*(.112+.032*sin(angle-.58)))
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
 pin(0,1,-.00810,-.00814)
 pin(0,3,-.00812,.00822)
 pin(1,2,-.16044,-.00794)
 return {f}
}
function importedView(g,p,t){
 const {f,tip,dir}=rigPose(p,t)
 finishArms(g,f,p.slot===4?1:p.slot===1?.76:.57,p.slot===4?4:0)
 g.hands.optic=p.slot===0?phase(p.ads,0,1):0
 g.hands.part(f,rigs125[p.slot].mesh)
 if(tip&&p.flash>0){
  const size=p.slot===4?1.65:1
  g.rod(I,tip,add(tip,mul(dir,.115*size)),.032*size,0xffda85,7,.002,3)
 }
}
