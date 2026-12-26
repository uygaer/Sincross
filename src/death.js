// The camera starts at the actual eye, including recoil, lean and vault tilt.
// Solve the head's reach once. Lighting, navigation and the world geometry
// all continue to use the same map while the match result stays fixed.
const respawnDelay=1.05
const headClearance=.115
function supportBelow(eye){
 const point={x:eye[0],z:eye[2]}
 let floor=0
 for(const wall of solids){
  if(wall[4]<=eye[1]&&inside(point,wall,headClearance))floor=max(floor,wall[4])
 }
 return floor
}
function fallReach(eye,delta,floor){
 let reach=1
 for(const wall of solids){
  // Ignore the supporting deck and overhead structures. Sweep against
  // the vertical footprint at an interior height, including cut corners.
  const base=wall[8]||0
  if(wall[4]<=floor+.001||base>eye[1]+.105)continue
  const origin=[eye[0],(base+wall[4])*.5,eye[2]]
  reach=min(reach,wallRay(origin,delta,wall,headClearance))
 }
 return clamp(reach-.002)
}
function beginFall(p,time){
 const cam=cameraOf(p),eye=cam[3]
 const yaw=atan2(cam[2][0],cam[2][2])
 const pitch=Math.asin(clamp(-cam[2][1],-1,1))
 const roll=atan2(cam[0][1],cam[1][1])
 const right=[cos(yaw),0,-sin(yaw)],back=[sin(yaw),0,cos(yaw)]
 const floor=supportBelow(eye)
 const lateral=clamp(dot(right,[p.vx,0,p.vz])*.027,-.21,.21)
 const impact=sin(p.attacker-yaw)
 const side=abs(impact)>.12?Math.sign(impact):lateral<0?-1:1
 const distance=clamp(.94-.35*p.crouch+.023*dot(back,[p.vx,0,p.vz]),.41,1.16)
 const delta=add(mul(back,distance),mul(right,.24*side+lateral))
 // Leave room for the perimeter rail, raised trim and dock bumpers.
 // If already leaning into the margin, slide back inside as the head drops.
 for(const axis of [0,2]){
  const edge=limits[axis/2]-(axis===0?.32:.18)
  delta[axis]=clamp(eye[axis]+delta[axis],-edge,edge)-eye[axis]
 }
 let reach=fallReach(eye,delta,floor)
 const at=t=>add(eye,mul(delta,t))
 // Keep the head on a raised landing when the torso is still supported.
 // Shallow steps can be crossed, but never cut diagonally through a lip.
 if(floor-supportBelow(at(reach))>.42){
  let low=0,high=reach
  for(let i=0;i<10;i++){
   const mid=(low+high)*.5
   if(floor-supportBelow(at(mid))>.42)high=mid
   else low=mid
  }
  reach=low
 }
 const end=at(reach)
 end[1]=supportBelow(end)+.158
 // When facing into a wall, let the head turn toward the more open side.
 const sight=[end[0],end[1]+.02,end[2]]
 const open=angle=>{
  const dir=[-sin(angle),.105,-cos(angle)]
  let space=min(5,barrier(sight,dir))
  for(const i of [0,2]){
   const v=dir[i]
   if(abs(v)>.00001)space=min(space,(limits[i/2]*Math.sign(v)-sight[i])/v)
  }
  return space
 }
 let turn=side*.32
 if(open(yaw+turn)<1.8){
  for(const offset of [side*.85,-side*.85,side*1.34,-side*1.34,side*1.76,-side*1.76]){
   if(open(yaw+offset)>open(yaw+turn)+.4)turn=offset
  }
 }
 const drop=max(0,eye[1]-end[1])
 const hit=clamp(.34+sqrt(2*drop/20)+.009*p.vy,.58,.81)
 return {start:time,age:0,eye,end,yaw,pitch,roll,turn,side,hit,duration:hit+.225,cam}
}
function fallCamera(fall){
 const {age,eye,end,hit,side,turn}=fall
 const u=clamp(age/hit),after=max(0,age-hit)
 // Knees give way before the shoulders hit. The head trails the torso,
 // compresses at contact, then settles with one small damped rebound.
 const drift=phase(u,0,.85)
 const drop=.13*phase(u,0,.55)+.87*u*u*u
 const rebound=sin(PI*phase(after,0,.185))
 const point=[mix(eye[0],end[0],drift),mix(eye[1],end[1],drop)+.034*rebound,mix(eye[2],end[2],drift)]
 const lift=sin(PI*phase(u,.04,.99))
 const pitch=mix(fall.pitch,.126,phase(u,.02,1))+.39*lift-.065*rebound
 const roll=mix(fall.roll,-side*.97,phase(u,.19,1))-
  side*(.082*sin(PI*phase(u,.62,1))+.043*rebound)
 const yaw=fall.yaw+turn*phase(age,.055,hit+.13)
 return frame(I,point,yaw,clamp(pitch,-1.49,1.49),roll)
}
function fallingHands(optics,fall){
 // Move the entire first-person layer together, including skinned hands,
 // the magazine and attached sights. No change to the live weapon pose.
 const t=fall.age,drop=phase(t,.018,.43),swing=phase(t,.04,.39)
 const lift=.026*sin(PI*phase(t,0,.16))
 return frame(optics.cam,[-fall.side*.14*swing,.89*drop-lift,.055*drop],
  fall.side*.105*swing,.48*drop,fall.side*.32*swing)
}
