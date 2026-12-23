// Pair sheltered and exposed standing points along each end of a tall face.
// The search space is constant for the lifetime of an arena.
const pockets=[]
function collectPockets(){
 pockets.length=0
 const free=a=>abs(a.x)<limits[0]-.5&&abs(a.z)<limits[1]-.5&&!groundCover.some(w=>inside(a,w,.40))
 for(const [x,z,w,d,h] of cover){
  if(h<1.9)continue
  for(const axis of [0,1])for(const sign of [-1,1])for(const edge of [-1,1]){
   const point=margin=>axis?
    {x:x+edge*(w/2+margin),z:z+sign*(d/2+.64)}:
    {x:x+sign*(w/2+.64),z:z+edge*(d/2+margin)}
   const hide=point(-.69),show=point(.75)
   if(free(hide)&&free(show))pockets.push({hide,show})
  }
 }
}
const visibleFrom=(a,o)=>barrier([a.x,1.37,a.z],[o[0]-a.x,o[1]-1.37,o[2]-a.z])>=1
function walkable(b,t){
 const d=[t.x-b.x,0,t.z-b.z],o=[b.x,.5,b.z]
 for(const wall of groundCover){
  if(wallRay(o,d,wall,.345)<1)return false
 }
 return true
}
function choosePocket(m,b,goal){
 let best=null,cost=7.25
 for(const spot of pockets){
  const d=gap(b,spot.hide)
  if(d>=cost||m.bots.some(other=>other!==b&&!other.wait&&other.pocket===spot))continue
  if(!walkable(b,spot.hide)||visibleFrom(spot.hide,goal)||!visibleFrom(spot.show,goal))continue
  const next=d+m.random()*.65
  if(next<cost){best=spot;cost=next}
 }
 return best
}
// A short state machine runs on separate decision clocks. Actual contact
// and damage always query current geometry, regardless of decision cadence.
function think(m,b,goal){
 b.nextThink=m.time+.072+.006*(b.id%4)
 b.sees=visibleFrom(b,goal)
 if(b.sees){b.lastSeen={x:goal[0],z:goal[2]};b.lastTime=m.time}
 if(b.pocket&&m.time>b.expire){
  b.pocket=null;b.stage='seek';b.planAt=m.time+1.5
 }
 if(!b.pocket&&m.time>b.planAt&&b.lastSeen&&m.time-b.lastTime<1.8&&gap(b,m.p)>4){
  b.planAt=m.time+.72+m.random()*.7
  const focus=b.sees?goal:[b.lastSeen.x,1.62,b.lastSeen.z]
  b.pocket=choosePocket(m,b,focus)
  if(b.pocket){b.stage='cover';b.expire=m.time+5.1;b.cycles=0}
 }
 if(!b.pocket)return
 if(b.stage==='cover'&&gap(b,b.pocket.hide)<.32){
  b.stage='hold';b.until=m.time+.28+m.random()*.38
 }else if(b.stage==='hold'&&m.time>b.until){
  b.stage='peek';b.until=m.time+1.28
 }else if(b.stage==='peek'&&(m.time>b.until||b.hit>.38)&&!b.wind){
  if(++b.cycles===2){b.pocket=null;b.stage='seek';b.planAt=m.time+1.1}
  else b.stage='cover'
 }
}
function moveGoal(m,b){
 if(b.pocket)return b.stage==='peek'?b.pocket.show:b.pocket.hide
 if(!b.sees&&b.lastSeen&&m.time-b.lastTime<1.75&&gap(b,b.lastSeen)>.65&&walkable(b,b.lastSeen))return b.lastSeen
 return null
}
function soundAt(m,name,x,z,occluded=false){
 const p=m.p,rx=x-p.x,rz=z-p.z,d=max(.5,hypot(rx,rz))
 if(d>32)return
 const pan=clamp((cos(p.yaw)*rx-sin(p.yaw)*rz)/d,-1,1)
 const behind=rx*sin(p.yaw)+rz*cos(p.yaw)>0
 m.emit(name,pan*.94,(occluded?.38:1)*(behind?.74:1)/(1+.009*d*d),occluded||behind)
}
