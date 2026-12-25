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
// Keep saved level IDs. Old Easy and Medium both select Normal.
const botLevel=value=>value===0||value===1?1:2
const normalBots={
 speed:3.52,think:.071,range:12,flank:.61,cover:.68,memory:4.3,flankShare:.4,reportDelay:.18,
 assaultPace:1,coverReach:6.7,roundCorners:false,tail:0,wind:.225,lead:.187,error:.92,cool:1.19,interval:.48,
 settle:.035,decision:1.2,rest:.52,damage:15,ready:.55,coordination:0,strafe:.26,variance:1.08
}
// Compute once at round/wave boundaries, never on the physics hot path.
// Pressure comes from complementary lanes and shorter gaps between volleys.
function profileFor(level,mode,wave){
 if(level===1)return normalBots
 const t=mode==='survival'?clamp((wave-1)/7):mode==='blitz'?1:.55
 return {
  speed:mix(3.74,4.12,t),think:mix(.073,.053,t),range:mix(12.5,11.55,t),
  flank:mix(.52,.81,t),cover:mix(.66,.76,t),memory:mix(4.3,5.65,t),
  flankShare:mix(.32,.45,t),reportDelay:mix(.24,.135,t),assaultPace:.74,
  coverReach:mix(6.7,8.3,t),roundCorners:true,tail:mix(.22,.41,t),
  wind:mix(.234,.18,t),lead:mix(.175,.184,t),error:mix(.90,.65,t),
  cool:mix(1.23,.85,t),interval:mix(.535,.395,t),settle:mix(.057,.027,t),
  decision:mix(1.32,.82,t),rest:mix(.64,.46,t),damage:16,
  ready:mix(.62,.30,t),coordination:t,strafe:mix(.28,.48,t),variance:mix(1.08,.78,t)
 }
}
function holdDistance(m,b){
 return m.skill.range+(b.id%3-1)*1.35+(m.mode==='warmup'?-1:0)
}
// The queue is reused. Search only on a new order, never toward a live
// player coordinate. Individual bots follow different routes around cover.
let searchId=0
function routeTo(b,target){
 const id=++searchId,q=navQueue
 let start=null,best=Infinity
 for(let z=max(0,Math.floor(b.z+limits[1])-2);z<=min(gridDepth-1,Math.floor(b.z+limits[1])+2);z++)
 for(let x=max(0,Math.floor(b.x+limits[0])-2);x<=min(gridWidth-1,Math.floor(b.x+limits[0])+2);x++){
  const a=grid[z*gridWidth+x]
  if(!a.reachable)continue
  const d=(a.x-b.x)**2+(a.z-b.z)**2
  if(d<best&&walkable(b,a)){start=a;best=d}
 }
 if(!start)return []
 start.parent=null;start.visit=id;q.length=1;q[0]=start
 for(let i=0;i<q.length&&target.visit!==id;i++)for(const a of q[i].links){
  if(a.visit===id)continue
  a.visit=id;a.parent=q[i];q.push(a)
 }
 const path=[]
 if(target.visit===id)for(let n=target;n;n=n.parent)path.push({x:n.x,z:n.z})
 return path
}
function followRoute(b){
 const path=b.path
 while(path.length&&gap(b,path[path.length-1])<.42)path.pop()
 if(!path.length)return null
 for(let i=max(0,path.length-6);i<path.length-1;i++){
  if(walkable(b,path[i])){path.length=i+1;break}
 }
 return path[path.length-1]
}
// Sample standing positions on an arc, not the location of the contact.
// Prefer unoccupied firing lanes; keep flanks on opposite sides.
function flankAvailable(m){
 let active=0,flanking=0
 for(const b of m.bots)if(!b.wait){
  active++
  if(b.stage==='flank')flanking++
 }
 return flanking<max(1,Math.round(active*m.skill.flankShare))
}
function order(m,b,focus,stage){
 const angle=focus?atan2(b.z-focus.z,b.x-focus.x):0
 const desired=holdDistance(m,b)
 let turn=0
 if(stage==='flank'){
  let side=b.id%2?1:-1
  // On later waves, move away from lanes teammates already cover.
  if(m.skill.coordination>.35){
   let balance=0
   for(const ally of m.bots)if(ally!==b&&!ally.wait){
    const a=ally.destination||ally
    balance+=sin(atan2(a.z-focus.z,a.x-focus.x)-angle)
   }
   if(abs(balance)>.2)side=balance>0?-1:1
  }
  turn=side*(1.05+.22*m.skill.coordination)
 }
 let pick=null,best=Infinity
 const eye=focus&&[focus.x,focus.y,focus.z]
 for(let i=0;i<(focus?26:8);i++){
  let a
  if(focus){
   const t=angle+turn+(m.random()-.5)*(i<14?1.55:3.7)
   const radius=desired+m.random()*4-2
   const x=Math.floor(focus.x+cos(t)*radius+limits[0]),z=Math.floor(focus.z+sin(t)*radius+limits[1])
   if(x<0||x>=gridWidth||z<0||z>=gridDepth)continue
   a=grid[z*gridWidth+x]
   if(!a.reachable||a.links.length<2||gap(a,focus)<8)continue
  }else a=spawnFloor[Math.floor(m.random()*spawnFloor.length)]
  const d=gap(a,b)
  if(d<2.5)continue
  let score=abs(d-(stage==='patrol'?13:7))*.25+m.random()
  if(focus)score+=3*(1-cos(atan2(a.z-focus.z,a.x-focus.x)-angle-turn))
  for(const other of m.bots)if(other!==b&&!other.wait){
   score+=max(0,5-gap(other.destination||other,a))*1.5
  }
  if(score>=best)continue
  if(eye&&!visibleFrom(a,eye))score+=7
  if(score<best){pick=a;best=score}
 }
 if(!pick)return false
 b.sweeping=b.firstSweep&&!b.lastSeen;b.firstSweep=false
 b.stage=stage;b.destination={x:pick.x,z:pick.z};b.path=routeTo(b,pick)
 b.expire=m.time+min(8,1.5+b.path.length/m.skill.speed*1.4)
 b.nextPoint=followRoute(b)
 if(b.nextPoint)return true
 clearOrder(b);return false
}
function clearOrder(b){
 b.stage='seek';b.sweeping=false;b.pocket=b.destination=b.nextPoint=null;b.path=[]
}
function choosePocket(m,b,goal){
 let best=null,cost=m.skill.coverReach
 for(const spot of pockets){
  const d=gap(b,spot.hide)
  if(d>=cost||hypot(spot.show.x-goal[0],spot.show.z-goal[2])<8)continue
  if(m.bots.some(o=>o!==b&&!o.wait&&o.pocket&&gap(o.pocket.hide,spot.hide)<3))continue
  // Skilled bots can round the exposed corner before tucking behind it.
  const around=!walkable(b,spot.hide)
  if(around&&(!m.skill.roundCorners||!walkable(b,spot.show)))continue
  if(!walkable(spot.hide,spot.show)||visibleFrom(spot.hide,goal)||!visibleFrom(spot.show,goal))continue
  const next=(around?gap(b,spot.show)+gap(spot.show,spot.hide):d)+m.random()*.65
  if(next<cost){best=around?{...spot,approach:true}:spot;cost=next}
 }
 return best
}
function breakContact(b){
 b.sees=false;b.wind=0;b.mark=null
 b.cool=max(b.cool,.12)
}
function think(m,b,goal){
 const skill=m.skill,now=m.time,was=b.sees
 b.nextThink=now+skill.think+.006*(b.id%4)
 b.sees=visibleFrom(b,goal)
 if(b.sees){
  b.firstSweep=false
  b.lastSeen={x:goal[0],y:goal[1],z:goal[2],time:now}
  if(!was){
   // Coming from behind a bot or emerging on its blind side costs turn time.
   const x=goal[0]-b.x,z=goal[2]-b.z
   const facing=(sin(b.yaw)*x+cos(b.yaw)*z)/max(.01,hypot(x,z))
   b.cool=max(b.cool,skill.settle+m.random()*.095+.115*max(0,.28-facing))
   if(b.stage==='patrol'||b.stage==='search')clearOrder(b)
  }
  if(!m.report||now-m.report.time>.72)m.report=b.lastSeen
 }else{
  if(b.wind)breakContact(b)
  if(b.lastSeen&&now-b.lastSeen.time>skill.memory)b.lastSeen=null
 }
 // Only stale snapshots can reach teammates. A gunshot reveals a sector.
 let focus=b.lastSeen
 if(!b.sees){
  const report=m.report,noise=m.noise
  if(report&&now-report.time>skill.reportDelay&&now-report.time<.73&&
    (!focus||report.time>focus.time))focus=report
  if(noise&&(!focus||now-focus.time>.5)&&now-noise.time<1.6&&gap(noise,b)<26&&(!focus||noise.time>focus.time))focus=noise
  if(focus&&focus!==b.lastSeen){
   if(b.sweeping||b.stage==='patrol'||(b.stage==='search'&&b.lastSeen&&gap(focus,b.lastSeen)>6))clearOrder(b)
   b.lastSeen=focus;b.firstSweep=false
  }
 }
 const d=focus?gap(b,focus):Infinity
 if(b.stage!=='seek'&&now>b.expire)clearOrder(b)
 if(b.sees&&d<7.6){
  if(b.stage!=='retreat'){
   clearOrder(b)
   if(!order(m,b,focus,'retreat'))b.stage='seek'
  }
  b.planAt=now+.65
 }else if(b.stage==='retreat'&&b.sees&&d>holdDistance(m,b)-1)clearOrder(b)
 if(b.pocket){
  if(!b.sees&&focus&&now-focus.time>1.1&&b.stage==='peek'){
   clearOrder(b)
   order(m,b,focus,'search')
   return
  }
  if(b.pocket.approach&&walkable(b,b.pocket.hide))b.pocket.approach=false
  if(b.stage==='cover'&&gap(b,b.pocket.hide)<.34){
   b.stage='hold';b.until=now+.29+m.random()*.39
  }else if(b.stage==='hold'&&now>b.until){
   b.stage='peek';b.until=now+1.49
  }else if(b.stage==='peek'&&(now>b.until||b.hit>.38)&&!b.wind){
   if(++b.cycles>=2){clearOrder(b);b.planAt=now+1.35}
   else b.stage='cover'
  }
  if(b.pocket)return
 }
 if(b.destination){
  b.nextPoint=followRoute(b)
  if(!b.nextPoint||(!b.sees&&focus&&b.stage==='patrol')||
    (!focus&&b.stage!=='patrol'&&!b.sweeping))clearOrder(b)
 }
 if(b.destination)return
 if(b.sees){
  if(now<b.planAt||b.wind||d<8)return
  b.planAt=now+skill.decision+m.random()*1.1
  const injured=b.hit>.12||b.hp<50
  if(m.random()<(injured?.89:skill.cover)*(m.mode==='warmup'?.85:1)){
   b.pocket=choosePocket(m,b,goal)
   if(b.pocket){b.stage='cover';b.expire=now+5;b.cycles=0;return}
  }
  const crowded=m.bots.some(o=>o!==b&&!o.wait&&gap(o,b)<4.5)
  if(flankAvailable(m)&&(crowded||m.random()<skill.flank*.62))order(m,b,focus,'flank')
 }else{
  if(!focus&&b.firstSweep){
   // Check the known starting lane once. No tracking after a respawn.
   focus={x:0,y:1.62,z:11}
  }
  if(!focus||!order(m,b,focus,flankAvailable(m)&&m.random()<skill.flank?'flank':'search'))order(m,b,null,'patrol')
 }
}
function moveGoal(b){
 if(b.pocket)return b.stage==='peek'||b.pocket.approach?b.pocket.show:b.pocket.hide
 return b.nextPoint
}
function soundAt(m,name,x,z,occluded=false){
 const p=m.p,rx=x-p.x,rz=z-p.z,d=max(.5,hypot(rx,rz))
 if(d>32)return
 const pan=clamp((cos(p.yaw)*rx-sin(p.yaw)*rz)/d,-1,1)
 const behind=rx*sin(p.yaw)+rz*cos(p.yaw)>0
 m.emit(name,pan*.94,(occluded?.38:1)*(behind?.74:1)/(1+.009*d*d),occluded||behind)
}
