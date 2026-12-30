// Simulation has no browser dependencies. World units are metres and seconds.
// Exclude the settled MP7 hold. Both clips keep the catch and return to grip.
const mpReloadRate=1.16
const capacity=30,reloadDuration=130/60/mpReloadRate,roundTime=90,chainWindow=2.8
// The UZO trigger and hands share the same end frame. The magazine
// seat and bolt events are audio marks, not permission to shoot.
const uzoEmptyRate=1.2,uzoSeat=31/30,uzoBolt=78/30
const uzoTactical=53/30,uzoEmpty=106/30/uzoEmptyRate
// The 24 Hz source seats the prop on frame 8 of the 17-frame Reload loop.
const sgStart=15/24/1.6,sgLoop=17/24/1.7,sgSeat=8/24/1.7,sgEnd=17/24/1.6
const sgDuration=n=>sgStart+n*sgLoop+sgEnd
const shellAt=i=>sgStart+i*sgLoop+sgSeat
const pelletPower=(d,critical)=>Math.round((critical?gear[4].headDamage:gear[4].damage)*mix(1,.23,phase(d,7,28)))
const karambitCues=[.325,.655,.985,1.315]
const karambitInspect=2.06,karambitRecovery=.21,karLead=.095
const butterflySwing=.436,butterflyContact=.128
// Playback speed is separate from attack readiness and damage timings.
const butterflySpeed=1.05,butterflyDraw=.62,butterflyRate=1.8
const butterflyIntro=1.52/butterflySpeed,butterflyDisplay=7.79/butterflySpeed
// The outgoing wrist moves during the next draw.
const butterflyLower=.108,butterflyHandoff=.22
// Seconds on the same display clock, including the small attack lead-ins.
// Keep the quiet holds between the two groups of flips.
const butterflyContacts=[
 [.11,'bfOpen'],[.565,'bfRoll'],[1.56,'bfTap'],[2.49,'bfReverse'],
 [3.62,'bfTurn'],[4.13,'bfTap'],[4.99,'bfSpin'],[5.78,'bfClasp'],
 [6.32,'bfRoll'],[6.97,'bfReverse'],[7.405,'bfLock']
].map(([at,cue])=>[at/butterflySpeed,cue])
const gear=[
 {name:'MP7A1',selectable:true,max:capacity,load:reloadDuration,empty:155/60/mpReloadRate,draw:50/60,delay:.093,damage:36,headDamage:100},
 {name:'GX-9',singleOnly:true,max:12,load:92/60,empty:107/60,draw:.55,delay:.172,damage:56,headDamage:88},
 {name:'KELEBEK',max:0,load:0,draw:butterflyDraw,delay:butterflySwing,damage:50,headDamage:80},
 {name:'UZO',selectable:true,max:32,load:uzoTactical,empty:uzoEmpty,draw:1.09,delay:.075,damage:24,headDamage:60},
 {name:'SHOWGUN',max:7,load:sgDuration(1),empty:sgDuration(7),draw:15/24,delay:.56,damage:23,headDamage:32}
]
const loadTime=p=>p.slot===4?p.shellDuration:!p.ammo?gear[p.slot].empty||gear[p.slot].load:gear[p.slot].load
// Preserve the ready time. Ease into the stock flip, lock the two rack
// transients to frames 16.5 and 25, then blend the shoulder catch into idle.
const uzoContact=.39,uzoRackAt=uzoContact-.13
function uzoDrawFrame(t){
 const x=clamp(t)*gear[3].draw
 const opening=max(0,1-x/uzoContact),finish=max(0,(x-.55)/.54)
 return 16.5+53.125*(x-uzoContact)+(53.125*uzoContact-16.5)*opening*opening-3.3*finish*finish
}
const drawTime=slot=>gear[slot].draw
const fallTime=.46
const inspectTime=slot=>slot===3?6.6:slot===4?2.5:slot===2?butterflyDisplay:2.8
const roundChoices=[60,90,120]
const validDuration=time=>roundChoices.includes(time)?time:roundTime
const survivalHeal=10,waveHeal=20
const defaults={combatGloves:true,combatAccent:1,karambit:false,arena:0,stationary:false,duration:roundTime,bots:2,dynamic:false,sightScale:65,sightWidth:2,sightGap:0,sightColor:"#ff614e",sightAlpha:255,sightDot:false,sightOutline:true,wheelJump:1,wheelWeapon:0,unlimited:false,togglePeek:false,sens:1.2,zoom:.8,fov:100,volume:100,effects:100,ambience:10,autoFull:true,motionBlur:true,blurAmount:40,scale:100,difficulty:2,reticle:7,fps:true}
const chase=(a,b,rate,dt)=>mix(a,b,1-exp(-rate*dt))
const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z)
function inside(a,wall,r){
 const dx=abs(a.x-wall[0])-wall[2]*.5,dz=abs(a.z-wall[1])-wall[3]*.5
 return dx<r&&dz<r&&(!wall[6]||dx+dz<Math.SQRT2*r-wall[6])
}
// Intersect both the axial slabs and the 45-degree cuts in a common ray interval.
function wallRay(o,d,wall,pad=0,extra=0){
 const [x,z,w,l,h,,cut]=wall
 const base=wall[8]||0
 let t=rayBox(o,d,x,(h+base)/2,z,w/2+pad,(h-base)/2+extra,l/2+pad)
 if(!cut||!Number.isFinite(t))return t
 const reach=(w+l)/2-cut+Math.SQRT2*pad
 for(const sign of [-1,1]){
  const k=d[0]+sign*d[2],q=x-o[0]+sign*(z-o[2])
  if(abs(k)<1e-7){if(abs(q)>reach)return Infinity}
  else t=max(t,(q-Math.sign(k)*reach)/k)
 }
 const a=abs(o[0]+t*d[0]-x),b=abs(o[2]+t*d[2]-z)
 return a<=w/2+pad+1e-6&&b<=l/2+pad+1e-6&&a+b<=reach+1e-6&&
   abs(o[1]+t*d[1]-h/2)<=h/2+extra+1e-6?t:Infinity
}
// An oblique contact must preserve the velocity along the bevel. Otherwise
// solving X then Z can pin a strafing player against a slanted face.
function glideBevel(p,dt,tuck){
 const dx=p.vx*dt,dz=p.vz*dt,r=.315
 for(const wall of bevels){
  const [x,z,w,d,h,,cut]=wall
  if(p.y+.001>=h||tuck&&p.y+tuck>=h&&h-p.launchY<=tuckedRise)continue
  const tx=p.x+dx-x,tz=p.z+dz-z
  if(abs(tx)>=w*.5+r||abs(tz)>=d*.5+r)continue
  const nx=Math.sign(tx),nz=Math.sign(tz)
  const depth=abs(tx)+abs(tz)-(w+d)*.5+cut-Math.SQRT2*r
  const normal=p.vx*nx+p.vz*nz
  if(depth>=0||normal>=0||depth-normal*dt<-.00002)continue
  const sx=tx-nx*depth*.5,sz=tz-nz*depth*.5
  if(abs(sx)>w*.5+r||abs(sz)>d*.5+r)continue
  p.x=x+sx;p.z=z+sz
  p.vx-=nx*normal*.5;p.vz-=nz*normal*.5
  return true
 }
 return false
}
// Keep a full-height capsule under walkways, including while tucked, so
// releasing crouch never pushes the camera through a deck.
const bodyHeight=1.82
function slideMove(a,dx,dz,r,tuck=0){
 const playerMove=a.ground!==undefined
 const obstacles=playerMove?solids:groundCover
 for(const axis of [0,1]){
  const key=axis?'z':'x',delta=axis?dz:dx
  a[key]=clamp(a[key]+delta,-limits[axis]+r,limits[axis]-r)
  for(const wall of obstacles){
   if(a.y+.001>=wall[4]||a.y+bodyHeight<=(wall[8]||0)+.00001||!inside(a,wall,r-.00001))continue
   if(a.ground&&wall[7]==='step'&&wall[4]-a.y<=.201){
    a.climbOffset+=wall[4]-a.y;a.y=wall[4]
    continue
   }
   // All crates accept a tucked jump. The eye stays continuous.
   if(tuck>0&&a.y+tuck>=wall[4]&&wall[4]-a.launchY<=tuckedRise){
    a.climbOffset+=wall[4]-a.y
    a.y=wall[4];a.vy=0;a.slideCD=max(a.slideCD,.4)
    continue
   }
   let reach=wall[axis+2]/2+r
   if(wall[6]){
    const across=abs((axis?a.x:a.z)-wall[1-axis])
    reach=min(reach,(wall[2]+wall[3])/2-wall[6]+Math.SQRT2*r-across)
   }
   a[key]=wall[axis]+(a[key]>wall[axis]?reach:-reach)
  }
 }
}
// Slab intersection. Using the same test for vision and shots prevents hits through cover.
function rayBox(o,d,x,y,z,w,h,l){
 let lo=0,hi=1e5
 for(let i=0;i<3;i++){
  const delta=(i===0?x:i===1?y:z)-o[i],extent=i===0?w:i===1?h:l
  if(abs(d[i])<1e-7){if(abs(delta)>extent)return Infinity;continue}
  const a=(delta-extent)/d[i],b=(delta+extent)/d[i]
  lo=max(lo,min(a,b));hi=min(hi,max(a,b))
  if(lo>hi)return Infinity
 }
 return lo
}
function barrier(o,d){
 let t=d[1]<0?-o[1]/d[1]:Infinity
 for(const wall of solids)t=min(t,wallRay(o,d,wall))
 return t
}
function rayOval(o,d,x,y,z){
 const u=(o[0]-x)/.158,v=(o[1]-y)/.181,w=(o[2]-z)/.164
 const a=d[0]/.158,b=d[1]/.181,c=d[2]/.164
 const A=a*a+b*b+c*c,B=a*u+b*v+c*w,C=u*u+v*v+w*w-1
 const discriminant=B*B-A*C
 if(C<=0)return 0
 if(discriminant<0||B>=0)return Infinity
 return (-B-sqrt(discriminant))/A
}
function botHead(b){
 const pose=botTorso(frame(I,[b.x,0,b.z],b.yaw),b.step,b.pace,b.hit||0,false,b)
 return pos(pose,[0,1.706,.041])
}
// Closest entry into a segment swept by a sphere. Direction need not be unit length.
function limbEntry(o,d,a,b,r){
 const ax=b[0]-a[0],ay=b[1]-a[1],az=b[2]-a[2]
 const x=o[0]-a[0],y=o[1]-a[1],z=o[2]-a[2]
 const len=ax*ax+ay*ay+az*az,dd=dot(d,d),ad=ax*d[0]+ay*d[1]+az*d[2]
 const ao=ax*x+ay*y+az*z,od=x*d[0]+y*d[1]+z*d[2],oo=x*x+y*y+z*z-r*r
 const A=len*dd-ad*ad,B=len*od-ao*ad,C=len*oo-ao*ao,H=B*B-A*C
 if(ao>=0&&ao<=len&&C<=0)return 0
 if(A>1e-12&&H>=0){
  const t=(-B-sqrt(H))/A,h=ao+t*ad
  if(t>=0&&h>=0&&h<=len)return t
 }
 const far=oo+len-2*ao
 if(oo<=0||far<=0)return 0
 const h0=od*od-dd*oo,h1=(od-ad)*(od-ad)-dd*far
 return min(h0>=0&&od<0?(-od-sqrt(h0))/dd:Infinity,
            h1>=0&&od<ad?(ad-od-sqrt(h1))/dd:Infinity)
}
function legEntry(o,d,b,f,body){
 const side=b.strideX||0,forward=b.strideZ||0
 let result=Infinity
 for(let s=-1;s<=1;s+=2){
  const {hip,knee,foot,lift}=legPose(body,b.step,b.pace,side,forward,s)
  const k=pos(f,knee),ankle=pos(f,foot)
  const boot=frame(f,sub(foot,[0,.112,0]),s*.16+.14*side*b.pace,-lift*.32)
  result=min(result,limbEntry(o,d,hip,k,.101),limbEntry(o,d,k,ankle,.084),
   limbEntry(o,d,pos(boot,[0,.075,-.013]),pos(boot,[0,.075,.116]),.076))
 }
 return result
}
function trace(o,d,bots){
 const surface=surfaceHit(o,d)
 let distance=surface?.t??70,target=null,critical=false
 for(const b of bots){
  if(b.wait>0)continue
  const bob=abs(sin(b.step))*.036*b.pace
  if(rayBox(o,d,b.x,.97,b.z,.68,1.03,.68)>=distance)continue
  const f=frame(I,[b.x,0,b.z],b.yaw),body=botTorso(f,b.step,b.pace,b.hit||0,false,b)
  const center=pos(body,[0,1.706,.041])
  const head=rayOval(o,d,...center)
  const torso=rayBox(o,d,b.x,1.16+bob,b.z,.286,.353,.202)
  const legs=rayBox(o,d,b.x,.50,b.z,.68,.54,.68)<min(head,torso,distance)
   ?legEntry(o,d,b,f,body):Infinity
  const t=min(head,torso,legs)
  if(t<distance){distance=t;target=b;critical=head===t}
 }
 return {target,critical,distance,surface:target?null:surface,end:add(o,mul(d,distance))}
}
function player(){
 return {x:0,y:0,z:11,yaw:0,pitch:-.023,vx:0,vy:0,vz:0,hp:100,ammo:capacity,
  knifeJoin:-1,contact:0,swingMoving:false,runRecovery:0,rigShot:0,settle:0,interrupt:0,priorCheck:0,priorShell:0,pumpQueued:false,lastShot:false,rigWalk:0,rigRun:0,shellCount:1,shellIndex:0,shellDuration:gear[4].load,burstIndex:0,kickSide:0,recoilSide:0,landing:0,braked:0,hops:0,check:0,slot:0,stored:gear.map(g=>g.max),semi:false,semiModes:[false,true,false,false,false],selector:0,stow:0,nextSlot:-1,karambit:false,kDraw:0,kStroke:0,kAlt:false,kRecover:0,kPrev:-1,kCarry:0,bfExit:null,bfIdle:0,bfIntro:0,uzoAim:0,uzoOut:0,uzoCycle:0,uzoRun:0,uzoWalk:0,equip:0,slash:0,cutFrom:0,spin:0,peek:0,peekSpeed:0,mantle:null,launchSpeed:0,launchY:0,brushX:0,brushZ:0,climbOffset:0,latched:0,buffer:0,
  stride:0,pace:0,crouch:0,slide:0,slideCD:0,jump:0,ground:true,coyote:.08,
  ads:0,aimCue:false,kick:0,recoil:0,lean:0,flash:0,land:0,impact:0,instability:0,heat:0,swayX:0,swayY:0,reload:0,fireCD:0,
  hurt:0,attacker:0,down:0,guard:0,regen:0,boost:0}
}
// Translate the camera along the local right vector. Sweep against padded cover
// before applying the offset. Vision, outgoing hits and incoming checks share it.
const peekReach=.32
function eyePos(p){
 const o=[p.x,p.y-p.climbOffset+1.62-p.crouch*.625-.051*p.land,p.z]
 if(abs(p.peek)<.0001)return o
 const d=[cos(p.yaw)*peekReach*p.peek,-.021*p.peek*p.peek,-sin(p.yaw)*peekReach*p.peek]
 let t=1
 for(const wall of solids){
  const [x,z,w,l]=wall
  if(abs(x-o[0])>w*.5+.6||abs(z-o[2])>l*.5+.6)continue
  t=min(t,wallRay(o,d,wall,.125,.105))
 }
 for(const i of [0,2])if(abs(d[i])>.000001)t=min(t,((limits[i/2]-.14)*Math.sign(d[i])-o[i])/d[i])
 return add(o,mul(d,clamp(t)))
}
function cameraOf(p){
 const eye=eyePos(p)
 // Tilt follows actual displacement, including partial peeks against a wall.
 const side=((eye[0]-p.x)*cos(p.yaw)-(eye[2]-p.z)*sin(p.yaw))/peekReach
 let roll=p.lean*.006*(1-abs(side))-side*5.5*rad,pitch=p.pitch+p.recoil
 if(p.mantle){
  const {t,pitch:start}=p.mantle
  const weight=phase(t,.015,.30)*(1-phase(t,.51,.96))
  pitch+=clamp(-.505-start,-1.24,.62)*weight-.18*sin(PI*phase(t,.32,.76))
  roll+=.033*sin(2*PI*t)*weight
 }
 return frame(I,eye,p.yaw+p.recoilSide*p.recoil,clamp(pitch,-1.49,1.49),roll)
}
// Only the component along the desired movement is accelerated.
// A bounded projection rewards turning the mouse with a strafe.
// Angular extent around the current camera ray. The reticle and the actual
// hit test consume the same value. These are authored arcade tuning values.
function spreadRadius(p){
 if(p.slot===2)return 0
 const side=p.slot===1,duck=p.ground?p.crouch:0
 const rest=(side?.093:p.slot===3?.118:.076)*mix(1,.36,duck)
 const burst=(side?.42:p.slot===3?.9:.72)*p.heat*mix(1,.55,duck)
 const movement=(side?1.99:2.33)*p.instability
 const jump=p.ground?.81*p.landing:3.98+.36*clamp(abs(p.vy)/liftSpeed)
 // A settled first shot uses the reticle ray. Movement, recoil and
 // the separate pellet pattern still contribute their normal dispersion.
 const zero=phase(p.ads,.75,.98)
 return tan(rad*((rest*(1-zero)+burst)*mix(1,.53,p.ads)+movement*mix(1,.74,p.ads)+jump))
}
function shotVector(p,cam,random){
 const radius=spreadRadius(p)
 if(!radius)return mul(cam[2],-1)
 // Uniform area in the projected disk. No axis bias or changes to mouse aim.
 const phi=2*PI*random(),r=radius*sqrt(random())
 return norm(vec(cam,[cos(phi)*r,sin(phi)*r,-1]))
}
function updateAccuracy(p,dt){
 const speed=hypot(p.vx,p.vz)
 const amount=clamp((speed-.62)/8.33)
 const target=amount*(.38+.62*amount)
 // Respond to acceleration right away. Recover quickly after braking.
 p.instability=max(target,p.instability*exp(-dt*(p.braked>0?63:41)))
 if(p.instability<.001||(p.braked>0&&speed<.62))p.instability=0
 p.landing*=exp(-dt*24)
 p.braked=max(0,p.braked-dt)
 p.heat*=exp(-dt*(p.slot===1?6.8:4.55)*(1+.28*p.crouch))
}
const maxMomentum=11.55,airLimit=10.56,walkSpeed=6.05,sprintSpeed=8.8,gravity=24.4,liftSpeed=7.84,jumpWindow=.105
function limitSpeed(p,cap){
 const length=hypot(p.vx,p.vz)
 if(length>cap){const k=cap/length;p.vx*=k;p.vz*=k}
}
function accelerate(p,u,v,projection,gain,cap){
 const addSpeed=clamp(projection-(p.vx*u+p.vz*v),0,gain)
 if(!addSpeed)return
 p.vx+=addSpeed*u;p.vz+=addSpeed*v
 limitSpeed(p,cap)
}
function airMove(p,u,v,speed,dt){
 if(!u&&!v)return
 // Allow direction changes on jumps from a standstill too.
 const projection=min(speed,max(1.18,6.3-.88*hypot(p.vx,p.vz)))
 accelerate(p,u,v,projection,dt*speed*9.27,airLimit)
}
function groundMove(p,u,v,speed,dt){
 if(p.slide){
  p.vx=chase(p.vx,u*speed,2.45,dt);p.vz=chase(p.vz,v*speed,2.45,dt)
  return
 }
 let old=hypot(p.vx,p.vz),steer=!!(u||v)
 // Extra deceleration on a genuine reverse tap. Never reverse velocity
 // with the brake impulse itself or apply it in air, on slides or sideways.
 const against=-(p.vx*u+p.vz*v)
 if(against>.08){
  const brake=min(against,dt*67*clamp(against/max(.01,old)))
  p.vx+=brake*u;p.vz+=brake*v
  if(against-brake<1.4)p.braked=.065
 }
 old=hypot(p.vx,p.vz)
 const drag=steer?8.6:14.3
 const after=max(0,old-max(steer?0:4.75,old)*(1-exp(-drag*dt)))
 if(old){p.vx*=after/old;p.vz*=after/old}
 if(steer)accelerate(p,u,v,speed,speed*1.44*(1-exp(-drag*dt)),max(after,speed))
}
const freeRise=liftSpeed*liftSpeed/(2*gravity),tuckLift=.49,tuckedRise=freeRise+tuckLift
function takeOff(p){
 p.launchY=p.y;p.brushX=p.brushZ=0
 limitSpeed(p,airLimit)
 p.launchSpeed=hypot(p.vx,p.vz)
 p.landing=0;p.jump=0;p.vy=liftSpeed;p.ground=false;p.coyote=0;p.slide=0;p.impact=0
}
// Find the near face, not just a box center. The normal points onto its roof.
function blockedLanding(land,wall,h){
 return solids.some(other=>other!==wall&&other[4]>h+.001&&(other[8]||0)<h+bodyHeight&&inside(land,other,.33))
}
function ledgeFor(p){
 if(p.pitch>1.14||p.pitch< -1.33||p.vy< -7.9)return null
 const fx=-sin(p.yaw),fz=-cos(p.yaw)
 let best=null,score=Infinity
 for(const wall of solids){
  const [x,z,w,d,h]=wall,rise=h-p.y
  if(wall[7]==='step'||rise<.37||rise>2.16||abs(x-p.x)>w/2+1||abs(z-p.z)>d/2+1)continue
  if(wall[6]){
   const nx=Math.sign(x-p.x)*Math.SQRT1_2,nz=Math.sign(z-p.z)*Math.SQRT1_2
   const gap=(abs(p.x-x)+abs(p.z-z)-(w+d)/2+wall[6])*Math.SQRT1_2
   const facing=nx*fx+nz*fz,edgeX=p.x+nx*gap,edgeZ=p.z+nz*gap
   if(gap>=.312&&gap<=.89&&facing>.58&&abs(edgeX-x)<=w/2+.04&&abs(edgeZ-z)<=d/2+.04){
    const land={x:edgeX+nx*.67,z:edgeZ+nz*.67}
    const cost=gap+.6*(1-facing)
    if(cost<score&&!blockedLanding(land,wall,h)){
     best={h,nx,nz,edgeX,edgeZ,land,gap,rise,wall}
     score=cost
    }
   }
  }
  for(const axis of [0,1]){
   const n=Math.sign((axis?z-p.z:x-p.x)),nx=axis?0:n,nz=axis?n:0
   const facing=nx*fx+nz*fz
   if(facing<.58)continue
   const gap=n*(axis?z-p.z:x-p.x)-wall[axis+2]*.5
   if(gap<.312||gap>.89)continue
   const across=axis?p.x-x:p.z-z,span=(axis?w:d)*.5-(wall[6]||0)
   if(abs(across)>span+.06||abs(across+gap*(axis?fx:fz)/facing)>span+.12)continue
   const edgeX=axis?x+clamp(across,-max(.02,span-.17),max(.02,span-.17)):x-nx*w*.5
   const edgeZ=axis?z-nz*d*.5:z+clamp(across,-max(.02,span-.17),max(.02,span-.17))
   const land={x:edgeX+nx*.67,z:edgeZ+nz*.67}
   if(abs(land.x)>limits[0]-.32||abs(land.z)>limits[1]-.32)continue
   if(blockedLanding(land,wall,h))continue
   const cost=gap+.6*(1-facing)
   if(cost>=score)continue
   score=cost
   best={h,nx,nz,edgeX,edgeZ,land,gap,rise,wall}
  }
 }
 return best
}
function grab(p,m){
 const eye=eyePos(p)
 Object.assign(m,{t:0,duration:.535+.18*m.rise,x:p.x,z:p.z,y:p.y,
  eye:eye[1],pitch:p.pitch,speed:min(4.2,max(0,p.vx*m.nx+p.vz*m.nz))})
 p.knifeJoin=-1
 p.mantle=m;p.bfIntro=p.kDraw=p.kRecover=0
 p.pumpQueued=false;p.contact=p.runRecovery=p.bfIdle=p.rigShot=p.settle=p.interrupt=p.jump=p.coyote=p.slide=p.latched=p.check=p.spin=p.slash=p.reload=p.buffer=0
 p.vx=p.vy=p.vz=0;p.ground=false
}
function climb(p,keys,dt,emit){
 const m=p.mantle,prev=m.t
 const t=m.t=min(1,prev+dt/m.duration)
 const approach=phase(t,0,.28),over=phase(t,.46,.95)
 // The hands catch first. The hips clear the lip before moving onto the top.
 const contact=clamp(m.gap,.41,.505)
 p.x=mix(mix(m.x,m.edgeX-m.nx*contact,approach),m.land.x,over)
 p.z=mix(mix(m.z,m.edgeZ-m.nz*contact,approach),m.land.z,over)
 p.y=mix(m.y,m.h,phase(t,0,.565))
 const low=keys.has('ControlLeft')||keys.has('KeyC')
 p.crouch=chase(p.crouch,+low,21,dt)
 const lift=max(m.h+.255,m.eye-.65)
 const pull=mix(m.eye,lift,phase(t,0,.322))
 const stand=m.h+1.62-p.crouch*.625
 const target=mix(mix(pull,m.h+.89,phase(t,.32,.65)),stand,phase(t,.61,1))
 const settle=.046*sin(PI*phase(t,.77,1))
 p.climbOffset=p.y+1.62-p.crouch*.625-target+settle
 p.peek*=exp(-dt*27);p.peekSpeed=0;p.lean*=exp(-dt*18)
 p.ads*=exp(-dt*23);p.boost*=exp(-dt*10);p.pace*=exp(-dt*19)
 p.impact=p.land=p.jump=0
 if(prev<.275&&t>=.275)emit('grip')
 if(prev<1&&t>=1)emit('land',0,.25)
 if(t===1){
  p.mantle=null;p.ground=true;p.climbOffset=0;p.coyote=.08;p.slideCD=.27
  const resume=keys.has('KeyW')?min(m.speed,low?2.2:3.45):0
  p.vx=m.nx*resume;p.vz=m.nz*resume
 }
 updateAccuracy(p,dt)
}
// The sound engine measures distance from stride. Keep that odometer
// independent of the hand cycle, which follows the length of each footstep.
const carryPhase=p=>p.carryAngle??p.stride
function movement(p,keys,aim,dt,heading=p.yaw){
 p.touchdown=false
 const x=+keys.has('KeyD')-keys.has('KeyA'),z=+keys.has('KeyS')-keys.has('KeyW')
 const len=hypot(x,z)||1,u=(x*cos(heading)+z*sin(heading))/len,v=(z*cos(heading)-x*sin(heading))/len
 // Keep the two action IDs independent of the physical keys bound to them.
 const crouchOnly=keys.has('ControlLeft'),canSlide=keys.has('KeyC')&&!crouchOnly
 const low=canSlide||crouchOnly,run=keys.has('ShiftLeft')&&!aim&&!low
 p.slideCD=max(0,p.slideCD-dt)
 if(canSlide&&p.ground&&!p.slideCD&&hypot(p.vx,p.vz)>6.8){
  const boost=min(1.21+.11*phase(hypot(p.vx,p.vz),6.8,sprintSpeed),maxMomentum/hypot(p.vx,p.vz))
  p.slide=.45;p.slideCD=1.04;p.vx*=boost;p.vz*=boost
 }
 p.slide=canSlide?max(0,p.slide-dt):0
 p.ads=chase(p.ads,aim&&!p.reload?1:0,26,dt)
 p.crouch=chase(p.crouch,+low,21,dt)
 const speed=run?sprintSpeed:low?3.15:mix(walkSpeed,4.64,p.ads)
 p.coyote=p.ground?.08:max(0,p.coyote-dt)
 if(p.jump>0&&p.coyote>0)takeOff(p)
 if(p.ground)groundMove(p,u,v,speed,dt)
 else airMove(p,u,v,speed,dt)
 const oldX=p.x,oldZ=p.z
 limitSpeed(p,p.ground?maxMomentum:airLimit)
 p.climbOffset*=exp(-dt*16)
 // A rising foot may brush the lip before the crouch has blended in.
 // Keep only a short, decaying normal component while pushing toward it.
 // Never apply it on the ground, against the perimeter or on a reverse tap.
 const rising=!p.ground&&p.vy>0
 if(rising){
  if(Math.sign(p.brushX)*u>-.18&&abs(p.vx)<abs(p.brushX))p.vx=p.brushX
  if(Math.sign(p.brushZ)*v>-.18&&abs(p.vz)<abs(p.brushZ))p.vz=p.brushZ
  limitSpeed(p,airLimit)
 }
 p.brushX=p.brushZ=0
 // Foot clearance depends on crouch and jump height, even against a lip
 // that has already cancelled all forward velocity.
 const tuck=!p.ground&&low&&p.vy> -4.2
 const raised=tuck?tuckLift*p.crouch:0
 const gliding=!rising&&glideBevel(p,dt,raised)
 if(!gliding)slideMove(p,p.vx*dt,p.vz*dt,.315,raised)
 if(!gliding&&abs(p.x-oldX-p.vx*dt)>1e-7){
  if(rising&&abs(p.x)<limits[0]-.316)p.brushX=p.vx*exp(-dt*5)
  p.vx=0
 }
 if(!gliding&&abs(p.z-oldZ-p.vz*dt)>1e-7){
  if(rising&&abs(p.z)<limits[1]-.316)p.brushZ=p.vz*exp(-dt*5)
  p.vz=0
 }
 const dist=hypot(p.x-oldX,p.z-oldZ)
 const gait=phase(dist/dt,walkSpeed,sprintSpeed)
 p.carryAngle=(carryPhase(p)+(p.ground&&!p.slide?PI*min(dist/stepMetres(gait,p.crouch),dt*3.72):0))%(2*PI)
 p.stride+=dist*1.87
 p.pace=chase(p.pace,p.ground?min(1,dist/((walkSpeed-.14)*dt)):0,17,dt)
 p.boost=chase(p.boost,clamp((dist/dt-walkSpeed-.01)/(sprintSpeed-walkSpeed-.3)),9,dt)
 p.lean=chase(p.lean,-x,11,dt)
 const side=p.latched||(+keys.has('KeyE')-keys.has('KeyQ'))
 // Critically damped lean, continuous on a fast Q/E reversal.
 const omega=29,decay=exp(-omega*dt),error=p.peek-side
 const drive=p.peekSpeed+omega*error
 p.peek=side+(error+drive*dt)*decay
 p.peekSpeed=(p.peekSpeed-omega*drive*dt)*decay
 let floor=0,ceiling=Infinity,stair=false
 for(const wall of solids){
  if(!inside(p,wall,.3149))continue
  const base=wall[8]||0
  if(base>p.y){ceiling=min(ceiling,base-bodyHeight);continue}
  if(wall[4]>floor){floor=wall[4];stair=wall[7]==='step'}
 }
 // Follow a downward step without a succession of short airborne drops.
 if(p.ground&&p.y>floor&&p.y-floor<=.201&&(stair||p.onStep)){
  p.climbOffset+=floor-p.y;p.y=floor
 }
 p.onStep=stair
 // Solve the landing time inside the step. Carry the remainder into
 // a queued hop without a frame of friction or a camera dip.
 const y0=p.y,vy=p.vy
 p.y+=dt*(vy-.5*gravity*dt);p.vy-=gravity*dt
 p.ground=p.y<=floor
 if(p.ground){
  const impact=sqrt(max(0,vy*vy+2*gravity*max(0,y0-floor)))
  const touch=clamp((vy+impact)/gravity,0,dt)
  p.y=floor;p.vy=0
  if(p.jump>0&&p.jump>=touch){
   p.touchdown=true
   const left=dt-touch
   takeOff(p)
   p.y+=left*(liftSpeed-.5*gravity*left);p.vy-=gravity*left
   p.hops++
  }else if(impact>3.5){p.impact=clamp(impact/8);p.landing=p.impact;p.hops=0}
 }
 if(p.y>ceiling&&ceiling>=floor-.00001){
  p.y=max(floor,ceiling);p.vy=min(0,p.vy);p.climbOffset=max(0,p.climbOffset)
 }
 p.jump=max(0,p.jump-dt)
 p.land=chase(p.land,p.impact,49,dt)
 p.impact*=exp(-dt*23)
 updateAccuracy(p,dt)
}
function bot(x,z,id){
 return {x,z,y:0,id,nextSight:0,pending:false,firstSweep:false,sweeping:false,destination:null,path:[],nextPoint:null,expire:0,nextThink:0,planAt:.13+id*.071,stage:'seek',sees:false,
  ready:0,mark:null,collapse:0,lastSeen:null,pocket:null,tilt:0,firePose:0,strideX:0,strideZ:0,fade:0,hp:100,yaw:0,turnSpeed:0,step:id*2.12,pace:0,hit:0,wait:0,dir:id%2?-1:1,
  change:.4+id*.11,cool:.88+id*.38,wind:0,vx:0,vz:0}
}
// Connected floor used by independent tactical routes.
let gridWidth,gridDepth
const grid=[],navQueue=[]
let bevels=[],groundCover=[],solids=[]
let installed=-1
function setArena(id){
 id=Number.isInteger(id)&&arenas[id]?id:0
 if(id===installed)return
 installed=arenaId=id
 cover=arenas[id].walls
 groundCover=arenas[id].ground
 solids=arenas[id].solids
 bevels=cover.filter(w=>w[6])
 limits[0]=arenas[id].size[0];limits[1]=arenas[id].size[1]
 gridWidth=limits[0]*2;gridDepth=limits[1]*2
 grid.length=0
 for(let i=0;i<gridWidth*gridDepth;i++){
  const x=i%gridWidth-limits[0]+.5,z=Math.floor(i/gridWidth)-limits[1]+.5
  grid.push({x,z,open:!groundCover.some(c=>inside({x,z},c,.35)),links:[],visit:0,parent:null})
 }
 grid.forEach((a,i)=>{
  if(!a.open)return
  for(const j of [i+1,i-1,i+gridWidth,i-gridWidth]){
   const b=grid[j]
   if(b?.open&&gap(a,b)<1.1)a.links.push(b)
  }
 })
 spawns=id?grid.filter(a=>a.open&&abs(a.x)<limits[0]-1&&abs(a.z)<limits[1]-1&&
  (a.x+17.5)%4===1&&(a.z+15.5)%4===1).map(a=>[a.x,a.z]):islandSpawns.filter(([x,z])=>!groundCover.some(w=>inside({x,z},w,.4)))
 prepareFloor();collectPockets()
}
setArena(0)
// Pair corrections are rare. Use the same wall sweep as ordinary travel.
function separateBots(bots){
 const separation=1.02
 for(let pass=0;pass<4;pass++){
  let changed=false
  for(let i=0;i<bots.length;i++){
   const a=bots[i]
   if(a.wait)continue
   for(let j=i+1;j<bots.length;j++){
    const b=bots[j]
    if(b.wait)continue
    const x=b.x-a.x,z=b.z-a.z,sq=x*x+z*z
    if(sq>=separation*separation-1e-7)continue
    const d=sqrt(sq),nx=d?x/d:1,nz=d?z/d:0,half=(separation-d)*.5
    slideMove(a,-nx*half,-nz*half,.35)
    slideMove(b,nx*half,nz*half,.35)
    changed=true
   }
  }
  if(!changed)break
 }
}
class Match{
 get unlimited(){return this.mode==='warmup'&&!!this.options.unlimited}
 get stationary(){return this.mode==='warmup'&&!!this.options.stationary}
 constructor(options,emit=()=>{},random=Math.random){
  this.options=options;this.emit=emit;this.random=random
  this.keys=new Set()
  this.reset('blitz')
 }
 reset(mode,preRound=false){
  this.roundIntro=preRound&&mode!=='warmup'
  this.countdown=this.roundIntro?3:0
  setArena(this.options.arena)
  this.map=arenaId
  this.duration=validDuration(this.options.duration)
  this.level=botLevel(this.options.difficulty);this.mode=mode
  this.skill=profileFor(this.level,mode,1)
  this.time=0;this.finished=false;this.outro=null;this.death=null;this.report=this.noise=null;this.fireAt=this.volley=0
  this.usedUnlimited=!!this.unlimited
  this.stats={score:0,bonus:0,kills:0,heads:0,shots:0,hits:0,deaths:0,chain:0,peak:0,centers:0,moving:0,movingHits:0,top:0,hops:0,jumps:0,vaults:0}
  this.p=player()
  this.p.karambit=!!this.options.karambit
  this.aimRandom=rng(Math.floor(this.random()*4294967296))
  this.bots=[];this.changedCount=false
  this.trainingRandom=rng(mode==='reflex'?Math.floor(this.random()*4294967296):404+arenaId)
  startRules(this)
  this.marks=[]
  this.chain=0;this.hit=0;this.kill=0;this.notice='';this.fx=[];this.release()
 }
 resizeBots(count,initial=false){
  if(this.countdown||this.race||this.practice||this.survival)return
  const size=clamp(Math.round(count??5),0,maxBots)
  if(!initial&&size!==this.bots.length)this.changedCount=true
  this.bots.length=min(size,this.bots.length)
  if(this.bots.length===size)return
  const group=spawnGroup(this,size-this.bots.length)
  for(let i=0;this.bots.length<size;i++){
   const b=bot(0,0,this.bots.length)
   this.spawn(b,group[i])
   this.bots.push(b)
  }
 }
 release(){this.frameTurn=0;this.aim=false;this.fire=false;this.tap=false;this.keys.clear();this.p.aimCue=false;this.p.latched=0;this.p.buffer=0;this.p.jump=0}
 queueJump(){
  if(!this.p.down&&!this.p.mantle&&!this.finished)this.p.jump=jumpWindow
 }
 syncAmmo(){
  if(!this.unlimited)return
  this.usedUnlimited=true
  const p=this.p
  for(let i=0;i<gear.length;i++)p.stored[i]=gear[i].max
  p.ammo=gear[p.slot].max;p.reload=0;p.pumpQueued=false
 }
 input(code,down){
  const p=this.p
  if(!down){
   this.keys.delete(code)
   if(code==='Mouse0')this.fire=false
   if(code==='Mouse2')this.aim=false
   return
  }
  if(p.down||this.finished)return
  // Equip and move before GO. Never buffer combat input.
  const weaponKey=['Digit1','Digit2','Digit3','Digit4','Digit5'].includes(code)
  if(this.countdown&&!weaponKey&&!['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ControlLeft','KeyC','KeyQ','KeyE','KeyT','Space'].includes(code))return
  if(p.mantle&&(weaponKey||['Mouse0','Mouse2','KeyB','KeyF','KeyR','KeyE','KeyQ','Space'].includes(code)))return
  if((code==='KeyB'||code==='Mouse0')&&this.keys.has(code))return
  if(this.options.togglePeek&&(code==='KeyQ'||code==='KeyE')){
   const side=code==='KeyQ'?-1:1
   p.latched=p.latched===side?0:side
   return
  }
  this.keys.add(code)
  if(code==='Space')this.queueJump()
  if(code==='KeyR'){
   if(this.race&&p.slot===2)returnToGate(this)
   else this.reload()
  }
  if(code==='KeyV')this.options.fps=!this.options.fps
  if(code==='Mouse0'||code==='Mouse2'){
   if(p.check&&p.slot!==3){p.priorCheck=p.check;p.interrupt=.102;p.priorShell=0}
   p.check=0
  }
  if(code==='Mouse0'){this.fire=true;this.tap=true;p.buffer=.09}
  if(code==='Mouse2'){
   this.aim=true
   if(p.slot===2)this.inspect()
  }
  if(code==='KeyB'&&gear[p.slot].selectable&&!p.reload&&!p.equip&&!p.stow&&!p.selector&&!p.fireCD&&!this.fire){
   if(p.check&&p.slot!==3){p.priorCheck=p.check;p.interrupt=.102;p.priorShell=0}
   p.check=0;p.semiModes[p.slot]=p.semi=!p.semi
   if(p.slot===0){p.rigShot=0;p.settle=25/30}
   p.selector=p.slot===3?11/30:.135;this.emit('safety')
  }
  if(code==='KeyF'&&!p.stow&&!p.selector)this.inspect(true)
  if(weaponKey)this.select(+code[5]-1)
 }
 setKnife(value){
  const p=this.p
  if(!p||p.karambit===value)return
  p.karambit=value
  if(p.slot!==2)return
  // Changing cosmetics in pause must not grant an early strike or
  // cancel an existing damage event. Resume with a fresh visual pose.
  p.knifeJoin=-1
  p.spin=p.cutFrom=p.bfIdle=p.bfIntro=p.kDraw=p.kRecover=p.kStroke=0
  p.kPrev=-1
  if(p.equip){
   if(value)p.kDraw=1-butterflyDraw+p.equip
   else p.bfIntro=butterflyIntro-butterflyDraw+p.equip
  }
 }
 inspect(fromKey=false){
  const p=this.p
  if(this.finished||p.down)return
  if(p.slot!==2&&!p.equip&&!p.reload&&!p.check&&!p.fireCD&&!this.aim&&!this.fire){
   p.check=inspectTime(p.slot)
  }
  if(p.slot!==2||p.slash||p.spin)return
  if(p.equip&&(!fromKey||this.fire||this.aim||p.mantle))return
  // Continue the butterfly roll on the shared clip clock. The karambit
  // gets a short pre-roll before its first turn. Neither changes attack timing.
  p.knifeJoin=p.equip?butterflyDraw-p.equip:-1
  if(p.karambit)p.spin=karambitInspect+(p.equip?karLead:0)
  else{
   const frame=p.equip?butterflyOpening(p.knifeJoin*butterflySpeed)[0]:9.44
   p.spin=butterflyDisplay-(frame-9.44)/(butterflyRate*butterflySpeed)
  }
 }
 cycleWeapon(step){
  const p=this.p
  if(this.finished||p.down||p.mantle)return
  // While the UZO is being stowed, advance from the queued slot.
  let slot=p.nextSlot>=0?p.nextSlot:p.slot
  do slot=(slot+step+gear.length)%gear.length
  while(this.practice&&slot===2)
  this.select(slot)
 }
 select(slot){
  const p=this.p
  if(this.finished||p.down||!gear[slot]||this.practice&&slot===2)return
  if(p.slot===3&&slot!==3&&p.nextSlot===-1&&!p.reload&&!p.equip&&!p.check&&!p.selector&&!p.mantle){
   p.nextSlot=slot;p.stow=.18;return
  }
  if(p.stow){p.nextSlot=slot;return}
  p.nextSlot=-1
  if(p.slot===slot){if(slot===2&&!this.countdown)this.inspect();return}
  // Save only the outgoing view. Timers, hit cancellation, gun audio and
  // weapon selection all switch on the original simulation tick.
  p.bfExit=p.slot===2&&!p.mantle?{
   slot:2,ads:0,karambit:p.karambit,kDraw:p.kDraw,kStroke:p.kStroke,kPrev:p.kPrev,kCarry:p.kCarry,kRecover:p.kRecover,bfIdle:p.bfIdle,bfIntro:p.bfIntro,spin:p.spin,knifeJoin:p.knifeJoin,slash:p.slash,cutFrom:p.cutFrom,equip:p.equip,
   swayX:p.swayX,swayY:p.swayY,rigRun:p.rigRun,rigWalk:p.rigWalk,carryAngle:carryPhase(p)
  }:null
  p.knifeJoin=-1
  p.stored[p.slot]=p.ammo
  p.pumpQueued=false;p.slot=slot;p.ammo=p.stored[slot];p.semi=gear[slot].selectable?p.semiModes[slot]:!!gear[slot].singleOnly
  p.check=p.burstIndex=p.recoilSide=p.kickSide=p.heat=p.reload=p.kick=p.recoil=p.flash=p.spin=p.slash=p.buffer=0
  p.bfIdle=p.selector=p.uzoAim=p.uzoRun=p.uzoWalk=p.uzoCycle=0;p.uzoOut=0
  p.aimCue=false
  p.bfIntro=slot===2&&!p.karambit?butterflyIntro:0
  p.kDraw=slot===2&&p.karambit?1:0
  p.kPrev=-1;p.kAlt=false;p.kRecover=p.kStroke=0
  p.equip=drawTime(slot)
  p.settle=p.interrupt=p.rigShot=p.rigWalk=p.rigRun=0;p.lastShot=false
  p.contact=p.runRecovery=p.fireCD=0;this.tap=false
  this.emit(slot===2?'drawKnife':slot===0?'mpLift':slot===1?'gxLift':'switch')
 }
 look(dx,dy){
  const p=this.p
  if(p.down||this.finished)return
  const gain=.022*rad*this.options.sens*mix(1,this.options.zoom,p.ads)
  this.frameTurn-=dx*gain;p.yaw-=dx*gain;p.pitch=clamp(p.pitch-dy*gain,-1.49,1.49)
  p.swayX=clamp(p.swayX-dx*.000064,-.018,.018)
  p.swayY=clamp(p.swayY+dy*.000064,-.014,.014)
 }
 reload(){
  if(this.unlimited)return
  const p=this.p
  const item=gear[p.slot]
  if(p.slot===1&&p.fireCD&&!p.ammo)return
  if(!p.reload&&!p.equip&&!p.stow&&!p.selector&&p.ammo<item.max&&!p.down){
   if(p.slot===4){
    if(p.fireCD){p.pumpQueued=true;return}
    p.shellCount=item.max-p.ammo;p.shellIndex=0
    p.shellDuration=sgDuration(p.shellCount)
   }
   p.interrupt=0
   if(p.slot===4&&p.check){p.priorCheck=p.check;p.priorShell=0;p.interrupt=.102}
   p.check=p.settle=p.rigShot=0
   p.reload=loadTime(p);this.emit('open')
  }
 }
 burst(at,n,c,force){
  for(let i=0;i<n;i++){
   const r=this.random
   this.fx.push({at:at.slice(),v:[(r()-.5)*force,r()*force*.71,(r()-.5)*force],life:.14+r()*.28,c:i%3?c:0xfff5b7,size:.013+r()*.014*force})
  }
 }
 shoot(contact=false){
  if(this.finished||this.p.down||this.countdown||this.p.reload)return
  const p=this.p,s=this.stats,o=eyePos(p),cam=cameraOf(p),dir=shotVector(p,cam,this.aimRandom)
  const item=gear[p.slot],blade=p.slot===2,sidearm=p.slot===1
  if(this.practice&&!this.target){p.buffer=0;return}
  p.check=0
  const moving=contact?p.swingMoving:!p.ground||hypot(p.vx,p.vz)>1
  if(!contact){
   if(moving)s.moving++
   s.shots++;p.fireCD=item.delay;p.buffer=0
   if(blade){
    if(p.karambit){
     p.kPrev=p.kRecover>0&&!p.spin?p.kStroke:-1
     p.kCarry=phase(p.kRecover,0,karambitRecovery)
     p.kStroke=p.kPrev<0?0:p.kPrev===0?1:p.kPrev===1?(p.kAlt?3:2):1
     if(p.kPrev===1)p.kAlt=!p.kAlt
     p.kRecover=0
    }
    p.cutFrom=p.spin;p.spin=0
    p.slash=p.fireCD=butterflySwing
    this.emit('swipe')
    // Resolve reach and cover at blade contact, not on button down.
    p.swingMoving=moving;p.contact=butterflyContact;return
   }else p.runRecovery=max(.66,item.delay+.21)
  }
  let {target:b,critical,distance,end,surface}=trace(o,dir,this.bots)
  if(!blade&&this.bots.length)this.noise={x:Math.round(p.x/5)*5,z:Math.round(p.z/5)*5,y:1.55,time:this.time}
  if(blade){
   // A short in-game arc forgives slight offsets without reaching through a wall.
   if(!b||distance>2.06){
    b=null;critical=false;let best=.835
    for(const other of this.bots){
     if(other.wait)continue
     const at=[other.x,clamp(o[1],.65,1.55),other.z],delta=sub(at,o)
     const score=dot(norm(delta),dir)
     if(hypot(...delta)<=2.06&&score>best&&barrier(o,delta)>=1){
      best=score;b=other;end=at
     }
    }
   }
  }else{
   if(!this.unlimited)p.ammo--
   if(p.slot!==3){
    p.settle=0;p.lastShot=p.ammo===0
    p.rigShot=p.slot===4?p.fireCD:.55
   }
   p.flash=.038;p.kick=1
   p.kickSide=sin(s.shots*2.41)*(.008+.011*p.heat)
   // Restart the short lateral pattern after recovery. Its amplitude
   // is proportional to recoil so a cold first shot always stays centered.
   p.burstIndex=p.heat<.11?0:p.burstIndex+1
   p.recoilSide=(sidearm?.07:.16)*sin(.94*p.burstIndex)*p.heat
   p.heat=min(1,p.heat+(sidearm?.56:.39))
   p.recoil=min(p.slot===4?.084:.048,p.recoil+mix(.0154,.0091,p.ads)*(sidearm?1.32:p.slot===3?.66:p.slot===4?4.15:1)*(1+.11*p.heat)*(1-.22*p.crouch))
   this.emit(p.slot===4?'showgun':sidearm?'pistol':p.slot===3?'uzo':'shot')
   this.fx.push({playerSlot:p.slot,end,c:0xffdf96,life:.033})
  }
  const flag=!blade&&flagEntry(o,dir,distance,this.time)
  if(this.practice&&targetShot(this,o,dir,flag?flag.t:distance,!!flag)){
   if(moving)s.movingHits++
   return
  }
  if(flag&&!this.finished){
   this.fx[this.fx.length-1].end=add(o,mul(dir,flag.t))
   this.flagPenalty();return
  }
  if(p.slot===4&&!this.practice){
   // One trigger pull is one accuracy event. Resolve all nine rays against
   // the same world snapshot, then group damage before awarding any kills.
   const hits=new Map(),radius=tan(rad*mix(2.18,1.58,p.ads)),phase0=this.aimRandom()*2*PI
   for(let i=0;i<9;i++){
    const angle=phase0+i*2.39996323,r=i?radius*sqrt((i-.6+.6*this.aimRandom())/8):0
    const ray=norm(add(dir,vec(cam,[cos(angle)*r,sin(angle)*r,0])))
    const h=i?trace(o,ray,this.bots):{target:b,critical,distance,end,surface}
    if(i&&flagEntry(o,ray,h.distance,this.time)){
     this.flagPenalty();return
    }
    if(h.target){
     const sum=hits.get(h.target)||{amount:0,critical:false,end:h.end}
     sum.amount+=pelletPower(h.distance,h.critical)
     sum.critical||=h.critical;hits.set(h.target,sum)
    }else if(h.surface){
     if(this.marks.length>=80)this.marks.shift()
     this.marks.push(makeImpact(h.end,h.surface.n,this.time))
     if(i%3===0)this.burst(h.end,2,0xf49d43,2)
    }
   }
   if(hits.size){
    s.hits++;if(moving)s.movingHits++
    for(const [victim,h] of hits)this.applyHit(victim,h.critical,h.end,h.amount)
   }
   return
  }
  if(b){
   if(moving)s.movingHits++
   s.hits++;this.applyHit(b,critical,end,critical?item.headDamage:item.damage)
  }else if(surface&&(!blade||distance<2.06)){
   this.burst(end,4,0xf49d43,2)
   if(!blade&&distance<21)soundAt(this,'ricochet',end[0],end[2])
   if(!blade){
    if(this.marks.length>=80)this.marks.shift()
    this.marks.push(makeImpact(end,surface.n,this.time))
   }
  }
 }
 applyHit(b,critical,end,amount){
   const p=this.p,s=this.stats,item=gear[p.slot],blade=p.slot===2
   this.hit=.139;this.critical=critical
   b.hp-=amount;b.hit=1
   this.burst(end,6,0xff8738,2.75)
   if(b.hp<=0){
    s.kills++;s.heads+=+critical
    s.chain=this.chain>0?s.chain+1:1;this.chain=chainWindow;s.peak=max(s.peak,s.chain)
    const rush=this.mode==='blitz'
    const triple=rush&&s.chain%3===0,finale=rush&&this.duration-this.time<=10
    const bonus=(triple?100:0)+(finale?50:0)
    s.bonus+=bonus
    if(triple)this.emit('triple')
    const points=(critical?150:100)+min(5,s.chain-1)*25+bonus
    s.score+=points;this.kill=.93
    this.notice={label:triple?'ÜÇLÜ SERİ':blade?item.name:critical?'KAFA VURUŞU':'ÖLDÜRME',points}
    b.collapse=(s.kills-1)%3
    b.fade=fallTime;b.firePose=0;b.wait=.73+this.random()*.41;b.wind=0
    this.emit(critical?'head':'kill')
    this.burst([b.x,1.18,b.z],23,0xd5e1ec,5.9)
    p.hp=min(100,p.hp+(this.survival?survivalHeal:9))
    if(!this.unlimited&&(p.slide||!p.ground)){
     const before=blade?p.stored[0]:p.ammo
     const added=min(6,(blade?capacity:item.max)-before)
     if(blade)p.stored[0]+=added
     else p.ammo+=added
     if(added)this.notice.added=added
    }
   }else this.emit('hit')
 }
 spawn(b,site){
  const a=site||spawnGroup(this,1,false,b)[0]
  if(!a){b.pending=true;b.wait=.33;b.fade=0;return}
  Object.assign(b,bot(a.x,a.z,b.id))
  b.firstSweep=this.time<.1
  b.planAt=this.time+.3+this.random()*.48
  b.cool=(.7+this.random()*.62)*(this.mode==='blitz'?this.skill.assaultPace:1)
 }
 enemy(b,dt,goal){
  const p=this.p,skill=this.skill,ramp=this.survival?(this.wave-1)/7:0
  if(b.wait){
   b.fade=max(0,b.fade-dt)
   if(!this.finished&&!this.death&&(!this.survival||b.pending)){b.wait=max(0,b.wait-dt);if(!b.wait)this.spawn(b)}
   return
  }
  b.hit*=exp(-dt*16)
  if(this.stationary){
   b.vx=b.vz=b.pace=b.strideX=b.strideZ=b.wind=0
   return
  }
  if(this.death||this.outro){
   // Survivors disperse instead of continuing to track the fallen player.
   const now=this.death?this.death.start+this.death.age:this.time+this.outro.clock
   if(now>=b.nextThink){
    b.nextThink=now+.09
    b.nextPoint=followRoute(b)
    if(!b.nextPoint||now>b.expire){
     clearOrder(b)
     if(order(this,b,null,'patrol'))b.expire=now+7
    }
   }
  }else if(this.time>=b.nextThink)think(this,b,goal)
  // Check occlusion more often only during an actual firing wind-up.
  // Losing sight cancels the shot. Reacquisition needs a fresh reaction.
  else if(b.wind&&this.time>=b.nextSight){
   b.nextSight=this.time+1/90
   if(!visibleFrom(b,goal))breakContact(b)
  }
  const clear=b.sees,dest=moveGoal(b)
  const look=b.lastSeen||dest
  const dx=look?look.x-b.x:clear?goal[0]-b.x:sin(b.yaw)
  const dz=look?look.z-b.z:clear?goal[2]-b.z:cos(b.yaw)
  const d=max(.001,hypot(dx,dz))
  // Steer from perception snapshots. Keep reaction and cover checks separate
  // from the faster movement updates, and never track an unseen live player.
  let error=0
  if(d>.01){
   const shot=b.wind&&b.mark
   const target=shot?atan2(shot[0]-b.x,shot[2]-b.z):atan2(dx,dz)
   const delta=target-b.yaw
   error=delta>PI?delta-2*PI:delta< -PI?delta+2*PI:delta
   const focus=clear&&!b.wind&&b.firePose<.12
   const drift=focus ? .052*sin(this.time*2.7+b.id*3.8):0
   const limit=clear?7.8:5.1
   const desired=clamp((error+drift)*(clear?13:8),-limit,limit)
   b.turnSpeed=chase(b.turnSpeed,desired,clear?29:19,dt)
   b.yaw+=b.turnSpeed*dt
   if(b.yaw>PI)b.yaw-=2*PI
   else if(b.yaw< -PI)b.yaw+=2*PI
  }
  b.firePose*=exp(-dt*15)
  b.ready=chase(b.ready||0,b.wind||b.firePose>.13?1:0,b.wind?28:8,dt)
  b.tilt=chase(b.tilt,b.stage==='peek'?clamp((b.pocket.show.x-b.pocket.hide.x)*cos(b.yaw)-(b.pocket.show.z-b.pocket.hide.z)*sin(b.yaw),-1,1):0,14,dt)
  b.change-=dt
  if(b.change<0){b.change=.42+this.random()*.94;b.dir*=-1}
  let u=0,v=0
  if(dest){
   const dist=max(.52,gap(b,dest))
   u=(dest.x-b.x)/dist;v=(dest.z-b.z)/dist
  }else if(clear){
   const chaseRate=clamp((d-holdDistance(this,b))/5,-1,.64),side=b.dir*(b.wind?skill.strafe:.81)
   u=(dx*chaseRate+dz*side)/d;v=(dz*chaseRate-dx*side)/d
  }
  if(clear&&d<8.5){
   const push=max(0,(u*dx+v*dz)/d)+clamp((8.5-d)*.45)
   u-=dx*push/d;v-=dz*push/d
  }
  for(let i=clear?-1:0;i<this.bots.length;i++){
   const a=i<0?p:this.bots[i]
   if(a===b||a.wait)continue
   const rx=b.x-a.x,rz=b.z-a.z,dist2=rx*rx+rz*rz
   if(dist2>14)continue
   const length=max(.001,sqrt(dist2))
   const approach=clamp(((a.vx-b.vx)*rx+(a.vz-b.vz)*rz)/length*.25)
   const weight=max(0,(i<0?1.6:3.12)+.45*approach-length)
   const repel=weight*weight*.85/length
   u+=rx*repel;v+=rz*repel
  }
  if(this.death&&this.death.end[1]<1.9){
   // Step around the fallen camera while following the same patrol route.
   const head=this.death.end,x=b.x-head[0],z=b.z-head[2],r=hypot(x,z)
   if(r<1.65){
    const weight=clamp((1.65-r)/.95)/max(.001,r)
    const side=x*v-z*u>0?1:-1
    u+=(x*1.42-z*side*.74)*weight
    v+=(z*1.42+x*side*.74)*weight
   }
  }
  const speed=(skill.speed+(b.stage==="peek"?.4:0))/max(1,hypot(u,v))
  b.vx=chase(b.vx,u*speed,9,dt);b.vz=chase(b.vz,v*speed,9,dt)
  const ox=b.x,oz=b.z
  slideMove(b,b.vx*dt,b.vz*dt,.35)
  const travel=hypot(b.x-ox,b.z-oz)
  b.step+=travel*3.82;b.pace=chase(b.pace,min(1,travel/(dt*2.2)),24,dt)
  if(travel>.0001){
   const sx=sin(b.yaw),sz=cos(b.yaw)
   b.strideX=chase(b.strideX,((b.x-ox)*sz-(b.z-oz)*sx)/travel,15,dt)
   b.strideZ=chase(b.strideZ,((b.x-ox)*sx+(b.z-oz)*sz)/travel,15,dt)
  }

  if(this.finished||this.mode==='warmup'||p.down||p.guard)return
  b.cool-=dt
  if(b.wind){
   b.wind=max(0,b.wind-dt)
   if(!b.wind){
    if(!clear||!visibleFrom(b,goal)){breakContact(b);return}
    // Assault has fewer targets on average. Speed up individual recovery
    // while keeping the team-wide volley limit and the reaction window.
    b.cool=(skill.cool+this.random()*skill.variance-ramp*.14)*(this.mode==='blitz'?skill.assaultPace:1)
    const chest=[b.x,1.32,b.z]
    b.ready=1;b.firePose=1
    const origin=botMuzzle(b),delta=sub(b.mark,origin),t=min(1,barrier(origin,delta))
    if(barrier(chest,sub(origin,chest))<1){b.firePose=0;return}
    const end=add(origin,mul(delta,t))
    this.fx.push({at:origin,end,c:0xff462a,life:.09})
    soundAt(this,'enemy',b.x,b.z,!clear)
    if(t>=1&&hypot(goal[0]-end[0],goal[2]-end[2])<.84&&abs(goal[1]-end[1])<.62){
     p.hp=max(0,p.hp-(skill.damage+Math.round(ramp*(17-skill.damage))));p.hurt=.36;p.attacker=b.yaw;p.regen=3
     this.emit('hurt')
     if(!p.hp){
      this.eliminate()
     }
    }
   }
  }else if(clear&&abs(error)<.32&&b.cool<=0&&d<24&&b.stage!=='cover'&&b.stage!=='hold'&&
    this.time>=this.fireAt&&visibleFrom(b,goal)){
   b.wind=skill.wind+this.random()*.07
   // Stagger attacks and break up long volleys, even with ten active bots.
   if(this.bots.length>1){
    const pause=++this.volley%3===0?skill.rest:0
    this.fireAt=this.time+max(skill.interval*(1-.12*ramp),b.wind+.33-skill.wind)+pause
   }
   const lead=skill.lead
   // Keep the mean absolute error while leaving a small chance of
   // wider misses even on a stationary target at short range.
   const offset=this.random()*2-1
   const miss=offset*(1+skill.tail*(2*offset*offset-1))*skill.error*clamp(d/11,.98,1.57)
   const height=-.14+.135*sin(this.time*4.13+b.id*2.42)
   b.mark=add(goal,[p.vx*lead+miss*dz/d,height,p.vz*lead-miss*dx/d])
  }
 }
 flagPenalty(){
  const p=this.p
  p.hurt=.36;p.attacker=p.yaw+PI
  this.emit('hurt')
  this.eliminate()
  this.death.flag=true
  if(this.practice)this.target=null
 }
 eliminate(){
  const p=this.p
  if(this.death||this.finished)return
  p.hp=0
  p.down=respawnDelay
  this.death=beginFall(p,this.time)
  this.stats.deaths++
  this.chain=0
  this.release()
  this.report=this.noise=null
  for(const b of this.bots){
   clearOrder(b)
   b.sees=b.firstSweep=false
   b.wind=0;b.lastSeen=b.mark=null
   b.nextThink=this.time+.027*b.id
  }
  if(this.survival)this.finished=true
 }
 ageEffects(dt){
   for(const fx of this.fx){
    fx.life-=dt
    if(fx.v){fx.v[1]-=dt*11;fx.at=add(fx.at,mul(fx.v,dt))}
   }
   if(this.fx.length){
    let kept=0
    for(const e of this.fx)if(e.life>0)this.fx[kept++]=e
    this.fx.length=kept
   }
 }
 advanceOutro(dt){
  if(!this.outro){
   this.outro={age:0,clock:0}
   for(const b of this.bots){
    clearOrder(b)
    b.wind=0;b.sees=false;b.lastSeen=null;b.nextThink=this.time+.025*b.id
   }
  }
  const out=this.outro
  out.age+=dt
  const duration=dt*(1-.69*phase(out.age,0,.46)+.34*phase(out.age,.84,1.5))
  const steps=Math.ceil(duration*60)
  for(let i=0;i<steps;i++){
   const step=duration/steps
   out.clock+=step
   this.ageEffects(step)
   this.p.flash=max(0,this.p.flash-step)
   this.p.kick*=exp(-step*23)
   for(const b of this.bots)this.enemy(b,step,null)
   if(this.bots.length>1)separateBots(this.bots)
  }
 }
 advanceFall(dt){
  const fall=this.death
  const prev=fall.age
  fall.age+=dt
  if(prev<fall.hit&&fall.age>=fall.hit)this.emit('bodyFall')
  if(prev<fall.duration)fall.cam=fallCamera(fall)
  this.p.hurt=max(0,this.p.hurt-dt)
  this.p.flash=max(0,this.p.flash-dt)
  for(const b of this.bots)this.enemy(b,dt,null)
  if(!this.stationary)separateBots(this.bots)
 }
 // Aim already uses the newest mouse delta. Only movement integrates the
 // turn over this frame, sampling the midpoint of each physics interval.
 advance(elapsed){
  const duration=min(.15,elapsed)
  if(!(duration>0))return
  if(this.finished){
   if(this.death){
    // A separate scene clock keeps the final score and record immutable.
    const steps=Math.ceil(duration*60)
    for(let i=0;i<steps;i++){
     this.ageEffects(duration/steps)
     this.advanceFall(duration/steps)
    }
   }
   return
  }
  // Use unpaused real time for the countdown. Split the boundary step so
  // only its live fraction advances bots, match time and scoring.
  let pre=0
  if(this.countdown){
   const left=this.countdown-elapsed
   pre=clamp(duration+min(0,left),0,duration)
   this.countdown=left>1e-9?left:0
   // A long frame may leave only live time inside the physics cap.
   if(!this.countdown&&pre<=1e-9)activateRound(this)
  }
  const p=this.p,turn=this.frameTurn,n=Math.ceil(duration*240),dt=duration/n
  this.frameTurn=0
  for(let i=0;i<n;i++){
   const heading=this.p===p?p.yaw-turn*(1-(i+.5)/n):this.p.yaw
   if(pre>1e-9){
    const step=min(pre,dt)
    this.tick(step,heading,true)
    pre-=step
    if(!this.countdown&&pre<=1e-9)activateRound(this)
    if(dt-step>1e-9)this.tick(dt-step,heading,false)
   }else this.tick(dt,heading,false)
  }
 }
 tick(dt,heading=this.p.yaw,intro=this.countdown>0){
  if(this.finished)return
  const p=this.p
  if(!intro){
   this.time+=dt
   if(this.mode==='blitz'&&this.time+1e-9>=this.duration){this.time=this.duration;this.finished=true;this.release();return}
   for(const k of ['hit','kill','chain'])this[k]=max(0,this[k]-dt)
   this.ageEffects(dt)
   if(this.practice&&!p.down)trialTick(this)
   if(this.finished)return
   if(p.down){
    if(this.death)this.advanceFall(dt)
    p.down=max(0,p.down-dt)
    if(!p.down){
     if(this.practice&&this.death?.flag){
      this.death=null
      p.hp=100;p.down=p.hurt=p.flash=p.fireCD=p.kick=p.recoil=p.heat=p.regen=0
      p.yaw=p.pitch=p.vx=p.vy=p.vz=0
      this.target=null;this.nextTarget=this.time+.55
      this.release();return
     }
     this.death=null
     const best=spawns.slice().sort(([x,z],[u,v])=>min(...this.bots.map(b=>gap(b,{x:u,z:v})))-min(...this.bots.map(b=>gap(b,{x,z}))))[0]
     this.p={...player(),karambit:!!this.options.karambit,x:best[0],z:best[1],yaw:atan2(best[0],best[1]),guard:1.4}
     this.release()
     this.noise=this.report=null;this.fireAt=this.time;this.volley=0
     for(const b of this.bots){
      clearOrder(b);b.wind=0;b.sees=b.firstSweep=false;b.lastSeen=null;b.nextThink=0
     }
    }
    return
   }
   if(this.unlimited&&(!this.usedUnlimited||p.reload||p.ammo!==gear[p.slot].max))this.syncAmmo()
  }
  const item=gear[p.slot]
  if(!p.mantle&&this.keys.has('KeyT')){
   const ledge=ledgeFor(p)
   if(ledge){
    this.fire=this.aim=this.tap=false
    grab(p,ledge)
   }
  }
  const aiming=this.aim&&p.slot!==2&&!p.selector&&!p.stow&&p.equip<.08
  const grounded=p.ground,up=p.vy,wasClimbing=p.mantle
  if(p.mantle){
   if(this.race&&!p.mantle.t)p.mantle.duration*=.69
   climb(p,this.keys,dt,this.emit)
   if(this.race&&!p.mantle&&this.keys.has('KeyW')&&!this.keys.has('ControlLeft')&&!this.keys.has('KeyC')){
    const speed=this.keys.has('ShiftLeft')?7.45:5.1
    p.vx=-sin(p.yaw)*speed;p.vz=-cos(p.yaw)*speed
   }
  }else movement(p,this.keys,aiming,dt,heading)
  // Trigger only on a visible transition. Suppress stale exit sounds after
  // a weapon change, pause or vault, and ignore input during the countdown.
  if(intro||wasClimbing||p.slot===2||p.stow)p.aimCue=false
  else if(aiming&&!p.reload){
   if(!p.aimCue&&p.ads>=.2){p.aimCue=true;this.emit('aimIn')}
  }else if(p.aimCue&&p.ads<.58){
   p.aimCue=false;this.emit('aimOut')
  }
  if(!intro&&wasClimbing&&!p.mantle)this.stats.vaults++
  if(!wasClimbing){
   if(!intro&&p.vy>0&&up<=0&&!p.ground)this.stats.jumps++
   if(!grounded&&(p.ground||p.touchdown)&&up< -3.5)this.emit('land',0,clamp(-up/10))
  }
  if(!intro){
   this.stats.top=max(this.stats.top,hypot(p.vx,p.vz))
   this.stats.hops=max(this.stats.hops,p.hops)
  }
  if(!intro&&this.race){
   runTick(this)
   if(this.finished)return
   // A timely jump from a cleared roof gets a limited extra lift.
   // Keep steering entirely under player control. Never fire on a walk-off.
   const pad=this.route[this.splits.length-1]
   if(pad&&pad.wall>=0&&p.vy>7.5&&(grounded||p.touchdown)&&this.flowUntil>this.time&&
    p.launchSpeed>=5.8&&abs(p.launchY-pad.y)<.05&&gap(p,pad)<pad.r+1.25&&this.launched!==this.splits.length){
    const next=this.route[this.splits.length],rise=next.y-pad.y
    const flight=clamp((gap(p,next)-.65)/p.launchSpeed,.5,.93)
    const lift=gravity*flight*.5+rise/flight
    if(lift>liftSpeed){
     p.vy+=min(11.65,lift)-liftSpeed
     this.emit('launch')
    }
    this.launched=this.splits.length
   }
  }
  p.kickSide*=exp(-dt*26)
  // Hold a stable firing pose between taps. Only the viewmodel recovers.
  p.runRecovery=max(0,p.runRecovery-dt)
  const carryWeight=1-phase(p.runRecovery,0,.22)
  if(p.slot===2){
   p.bfIdle+=max(0,dt-p.equip)
   if(p.karambit){
    if(p.kDraw){
     if(!p.spin&&!p.slash)p.kDraw=max(0,p.kDraw-dt)
     else if(p.slash?p.slash<butterflySwing-.1:p.spin<karambitInspect-.1)p.kDraw=0
    }
    p.kRecover=p.slash&&p.slash<=dt?karambitRecovery-(dt-p.slash):max(0,p.kRecover-dt)
   }
   // Freeze the outgoing pose during an interrupt. Retire it once
   // the incoming action owns the whole rig, before its recovery.
   if(p.bfIntro){
    if(!p.slash&&(!p.spin||p.knifeJoin>=0))p.bfIntro=max(0,p.bfIntro-dt)
    else if(p.slash?p.slash<butterflySwing-.1:p.spin<butterflyDisplay-.21)p.bfIntro=0
   }
  }
  if(p.slot===3){
   const active=this.aim&&!p.equip&&!p.reload&&!p.selector&&!p.stow&&!p.mantle
   p.uzoOut=chase(p.uzoOut,active?0:1,24,dt)
   p.uzoAim=clamp(p.uzoAim+dt*(active?4.7:-5.7))
   // The recording peaks 130 and 290 ms in, at frames 16.5 and 25.
   const drawAge=item.draw-p.equip
   if(p.equip&&drawAge<uzoRackAt&&drawAge+dt>=uzoRackAt)this.emit('uzoRack')
   // Magazine leaves and returns to the grip on inspect frames 90 and 130.
   if(p.check){
    const frameTime=inspectTime(3)/168
    const detach=78*frameTime,seat=38*frameTime+.02
    if(p.check>detach&&p.check-dt<=detach)this.emit('releaseCell')
    if(p.check>seat&&p.check-dt<=seat)this.emit('insert')
   }
   p.uzoCycle+=dt
   
   const free=!this.fire&&!p.fireCD&&!p.mantle&&!this.aim&&!p.stow&&!p.reload&&!p.selector&&!p.check
   const moving=free&&p.ground&&!p.slide&&this.keys.has('ShiftLeft')
   p.uzoRun=chase(p.uzoRun,moving?p.boost*p.pace*carryWeight:0,p.runRecovery>.22||this.fire?17:free?9:23,dt)
   p.uzoWalk=chase(p.uzoWalk,free?p.pace*carryWeight:0,11,dt)
  }
  if(p.slot!==3){
   // Build the locomotion layer while the draw is still playing. The
   // viewmodel fades it in under the catch instead of leaving an idle beat.
   const free=!p.check&&!p.reload&&!p.rigShot&&!p.settle&&!this.aim&&!this.fire&&!p.spin&&!p.slash&&!p.mantle
   const moving=free&&p.ground&&!p.slide&&this.keys.has('ShiftLeft')
   const goal=moving?p.pace*p.boost*carryWeight:0
   p.rigWalk=chase(p.rigWalk,free?p.pace*carryWeight:0,14,dt)
   p.rigRun=chase(p.rigRun,goal,free?11:p.runRecovery||this.fire?17:29,dt)
   if(p.rigRun<.0001&&goal===0)p.rigRun=0
   p.settle=max(0,p.settle-dt)
   p.interrupt=max(0,p.interrupt-dt)
   // Clock mechanical sounds from the sampled action. A switch or
   // interrupted action discards any contacts that have not happened yet.
   if(p.slot===4){
    const contact=p.equip?item.draw-.10:item.delay-.17
    const remaining=p.equip||p.rigShot
    if(remaining>contact&&remaining-dt<=contact)this.emit('pumpCycle')
   }
   if(p.slot===1&&p.rigShot>.55-.057&&p.rigShot-dt<=.55-.057)
    this.emit(p.lastShot?'slideBack':'slideCycle')
   p.rigShot=max(0,p.rigShot-dt)
  }
  p.swayX*=exp(-dt*13);p.swayY*=exp(-dt*13)
  // Advance both halves of a switch even when round time is frozen.
  p.stow=max(0,p.stow-dt)
  p.equip=max(0,p.equip-dt)
  if(p.bfExit&&item.draw-p.equip>=butterflyHandoff)p.bfExit=null
  if(intro){
   if(!p.stow&&p.nextSlot>=0)this.select(p.nextSlot)
   return
  }
  if(p.contact){
   p.contact=max(0,p.contact-dt)
   if(!p.contact&&p.slot===2&&p.slash&&!p.mantle)this.shoot(true)
  }
  const spinBefore=p.spin
  const carry=item.max&&p.fireCD>0&&this.fire&&!p.semi?max(0,dt-p.fireCD):0
  for(const k of ['selector','check','flash','hurt','fireCD','guard','regen','slash','buffer'])p[k]=max(0,p[k]-dt)
  // Drive contact events and the hand pose from the same eased clip clock.
  const spinRate=p.spin&&p.slot===2&&!p.karambit?mix(.59,1,phase(p.spin,.54,1.03)):1
  p.spin=max(0,p.spin-dt*spinRate)
  if(item.max&&p.fireCD<1e-8)p.fireCD=0
  if(!p.regen&&!this.survival)p.hp=min(100,p.hp+dt*12)
  p.kick*=exp(-dt*23);p.recoil*=exp(-dt*8)
  const trigger=this.tap||p.buffer>0||(this.fire&&!p.semi)
  if(p.pumpQueued&&!p.fireCD){
   p.pumpQueued=false
   if(!trigger)this.reload()
  }
  if(p.reload&&p.slot===4){
   // Check the trigger before advancing the source clock. A press just
   // before a seat event cannot spend the next (still loose) cartridge.
   if(!(trigger&&p.ammo&&(!this.practice||this.target))){
    p.reload=p.reload<=dt+1e-9?0:p.reload-dt
    const elapsed=p.shellDuration-p.reload
    // Feed starts before the latch, 214 ms into the recording.
    const feed=shellAt(p.shellIndex)-.214
    if(p.shellIndex<p.shellCount&&elapsed+1e-9>=feed&&elapsed-dt+1e-9<feed)this.emit('shellFeed')
    if(p.shellIndex<p.shellCount&&elapsed+1e-9>=shellAt(p.shellIndex)){
     p.shellIndex++;p.ammo++;this.emit('insert')
    }
    if(!p.reload)this.emit('ready')
   }
   if(trigger&&p.ammo&&p.reload&&(!this.practice||this.target)){
    p.priorShell=p.reload;p.interrupt=.102;p.priorCheck=0;p.reload=0
   }
  }else if(p.reload){
   // Emit on actual phase crossings so cancelling never queues a late cue.
   const load=loadTime(p),uzo=p.slot===3
   const rate=uzo&&!p.ammo?uzoEmptyRate:p.slot===0?mpReloadRate:1
   const release=uzo?load-.21/rate:load-(p.slot===1?.23:p.ammo?.32:.24)/rate
   // MP7 contact frames are in the original 60 Hz animation. Account
   // for each recording's lead-in independently of playback speed.
   const seat=uzo?load-(p.ammo?uzoSeat:1.36)/rate+.02:
    p.slot===0?load-(p.ammo?86:66)/(60*rate)+.05:load-.69
   if(p.reload>release&&p.reload-dt<=release)this.emit('releaseCell')
   if(p.reload>seat+1e-9&&p.reload-dt<=seat+1e-9)this.emit('insert')
   const pull=load-(65/30)/rate
   if(uzo&&!p.ammo&&p.reload>pull&&p.reload-dt<=pull)this.emit('smgPull')
   const bolt=uzo?load-uzoBolt/rate:p.slot===0?load-99/(60*rate)+.11:load-1.095
   if(!p.ammo&&p.reload>bolt+1e-9&&p.reload-dt<=bolt+1e-9)this.emit('ready')
   p.reload=p.reload<=dt+1e-9?0:p.reload-dt
   if(!p.reload)p.ammo=item.max
  }
  if(!p.mantle&&item.max&&!p.ammo&&!p.fireCD)this.reload()
  if(!p.mantle&&!p.stow&&!p.selector&&trigger&&!p.fireCD&&!p.equip&&(p.ammo||!item.max)&&!p.reload){
   this.shoot()
   if(p.down)return
   if(p.fireCD){p.fireCD-=carry;if(p.slot===4)p.rigShot=p.fireCD}
  }
  if(p.slot===2&&p.karambit&&p.spin&&!p.mantle){
   for(const at of karambitCues){
    const cue=karambitInspect-at
    if(spinBefore>cue&&p.spin<=cue)this.emit('karTurn')
   }
  }
  if(p.slot===2&&p.spin&&!p.mantle&&!p.karambit){
   for(const [at,cue] of butterflyContacts){
    const remaining=butterflyDisplay-at
    if(spinBefore>remaining&&p.spin<=remaining)this.emit(cue)
   }
  }
  if(!p.stow&&p.nextSlot>=0)this.select(p.nextSlot)
  this.tap=false
  if(this.survival)waveTick(this)
  if(this.nextWave){
   for(const b of this.bots)b.fade=max(0,b.fade-dt)
   return
  }
  if(this.finished||!this.bots.length)return
  const goal=eyePos(p)
  for(const b of this.bots)this.enemy(b,dt,goal)
  if(!this.stationary)separateBots(this.bots)
  if(this.survival&&p.hp<=0&&!this.death)this.eliminate()
 }
}
