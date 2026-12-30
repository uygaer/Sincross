// Match rules keep all time in simulation seconds. No setTimeout survives pause.
const modeNames={survival:'SURVIVAL',blitz:'AKIN',warmup:'ISINMA',reflex:'REFLEX',parkour:'PARKOUR'}
const waveCount=8
function startRules(m){
 const p=m.p
 m.practice=m.mode==='reflex'
 // One click per shot by default in Reflex. B remains available.
 if(m.practice){p.semiModes.fill(true);p.semi=true}
 m.race=m.mode==='parkour'
 m.survival=m.mode==='survival'
 m.target=null;m.nextTarget=m.countdown?0:.55;m.trials=0;m.results=[];m.rounds=24;m.blocked=false;m.stats.first=0
 m.wave=0;m.nextWave=0;m.cleared=false;m.splits=[];m.bestSplits=[]
 m.runStart=null;m.elapsed=0;m.prevTarget=null;m.gateFlash=0
 m.launched=m.flowUntil=m.flow=m.bestFlow=m.recalls=0
 m.route=courseFor(arenas[m.map])
 if(m.race){
  p.slot=2;p.ammo=0;p.equip=drawTime(2,m.options)
  if(p.karambit)p.kDraw=1
  else p.bfIntro=butterflyIntro
 }
 if(!m.countdown)activateRound(m)
}
// Called once at the countdown boundary, after the last free movement step.
// No scheduled callbacks can outlive a restart or fire while paused.
function activateRound(m){
 if(m.race){
  if(m.roundIntro)m.runStart=0
 }else if(m.survival)beginWave(m)
 else if(m.practice){
  if(m.roundIntro)trialTick(m)
 }else m.resizeBots(m.options.bots,true)
}
// Rebuild once per arena. Keep only the connected floor, away from narrow edges.
let spawnFloor=[],safeRange=0
function prepareFloor(){
 safeRange=max(10,.39*hypot(...limits))
 const start=grid.find(a=>a.open&&a.links.length===4&&hypot(a.x,a.z)<9)
 const q=[start]
 start.reachable=true
 for(let i=0;i<q.length;i++)for(const a of q[i].links)if(!a.reachable){
  a.reachable=true;q.push(a)
 }
 spawnFloor=q.filter(a=>a.links.length>=3&&abs(a.x)<limits[0]-1&&abs(a.z)<limits[1]-1&&
  !groundCover.some(w=>inside(a,w,.52)))
}
// Conservative screen test. If any part could be in frame, require one
// solid floor-to-roof obstacle across the entire standing silhouette.
function concealed(a,cam,half){
 const eye=cam[3],x=a.x-eye[0],z=a.z-eye[2]
 const r=cam[0],back=cam[2],y=1-eye[1]
 const side=abs(x*r[0]+y*r[1]+z*r[2]),depth=-(x*back[0]+y*back[1]+z*back[2])
 if(depth< -1.25||side>depth*half+1.25*sqrt(1+half*half))return true
 for(const w of cover){
  if(w[8]||w[4]<min(2,eye[1])||wallRay(eye,[x,2-eye[1],z],w,-.56)>=1)continue
  return true
 }
 return false
}
// Select a whole group together. Retry a different approach sector before
// relaxing inter-bot spacing. Range and screen visibility are hard limits.
function spawnGroup(m,count,wave=false,ignore=null){
 const p=m.p,cam=cameraOf(p),half=tan((m.options.fov+3.2*p.boost)*rad/2)*mix(1,.57,p.ads)
 const sites=[],range=safeRange
 // Shuffle one of each band per trio. Nearby sites still need the same
 // visibility, retreat-sector and separation checks as distant ones.
 const radii=[]
 for(let i=0;i<count;i+=3){
  const first=Math.floor(m.random()*3),step=m.random()<.5?1:2
  for(let k=0;k<3;k++){
   const band=(first+k*step)%3
   radii.push(range*([1.1,1.53,2.06][band]+m.random()*.12))
  }
 }
 for(const a of spawnFloor){
  const x=a.x-p.x,z=a.z-p.z,d2=x*x+z*z
  if(d2<range*range)continue
  let space=100
  if(!wave)for(const b of m.bots)if(b!==ignore&&!b.wait)
   space=min(space,(a.x-b.x)**2+(a.z-b.z)**2)
  if(space<12.25)continue
  const d=sqrt(d2),front=-(x*sin(p.yaw)+z*cos(p.yaw))/d
  sites.push({a,x,z,d,space,base:space,score:m.random()*1.3+.54*front,safe:null})
 }
 const bearing=hypot(p.x,p.z)>4?atan2(p.x,p.z):p.yaw+PI
 let result=[]
 for(const offset of wave?[0,1,-1,1.65,-1.65,PI,.5,-.5,null]:[null]){
  const angle=bearing+offset,dx=-sin(angle),dz=-cos(angle),group=[]
  for(const s of sites)s.space=offset===null||s.x*dx+s.z*dz>.1?s.base:0
  while(group.length<count){
   let best=-Infinity,pick
   for(const s of sites){
    if(s.space<12.25||s.safe===false)continue
    const score=s.score-.56*abs(s.d-radii[group.length])+min(81,s.space)*.031-(s.space<25?32:0)
    if(score<=best)continue
    if(s.safe===null)s.safe=concealed(s.a,cam,half)
    if(s.safe){best=score;pick=s}
   }
   if(!pick)break
   group.push(pick.a)
   for(const s of sites)if(s.space)s.space=min(s.space,(s.x-pick.x)**2+(s.z-pick.z)**2)
  }
  if(group.length>result.length)result=group
  if(group.length===count&&group.every((a,i)=>group.every((b,j)=>j<=i||gap(a,b)>=5)))return group
 }
 return result
}
function wavePositions(m,count){return spawnGroup(m,count,true)}
function beginWave(m){
 m.wave++;m.nextWave=0
 m.skill=profileFor(m.level,m.mode,m.wave)
 const n=min(maxBots,1+m.wave)
 m.bots.length=0
 const places=wavePositions(m,n)
 for(let i=0;i<n;i++){
  const site=places[i]
  const b=bot(0,0,i)
  m.spawn(b,site)
  // All routes start immediately. Stagger only the first firing opportunity.
  b.cool=m.skill.ready+.17*(i%3)+.09*Math.floor(i/3)
  m.bots.push(b)
 }
 m.report=m.noise=null;m.fireAt=m.time;m.volley=0
 m.p.guard=1.15
 if(m.wave>1){
  m.p.hp=min(100,m.p.hp+waveHeal)
 }
}
function finish(m,won=false){
 m.finished=true;m.cleared=won;m.release()
}
function waveTick(m){
 if(m.p.hp<=0){m.eliminate();return}
 if(m.nextWave){
  if(m.time>=m.nextWave)beginWave(m)
 }else if(m.bots.every(b=>b.wait>0&&!b.pending)){
  m.emit('waveClear')
  if(m.wave===waveCount)finish(m,true)
  else m.nextWave=m.time+2.3
 }
}
function returnToGate(m){
 if(!m.race||m.finished||!m.splits.length)return
 const p=m.p,i=m.splits.length,a=m.route[i-1],b=m.route[i]
 // The clock keeps running. Restoring a checkpoint cannot improve a split.
 Object.assign(p,player(),{slot:2,karambit:!!m.options.karambit,ammo:0,x:a.x,y:a.y,z:a.z,yaw:atan2(a.x-b.x,a.z-b.z)})
 m.fire=m.tap=m.aim=false;m.launched=0
 m.gateFlash=0;m.flowUntil=0;m.flow=0;m.recalls++
 m.notice='HALKAYA DÖNDÜN';m.kill=.55
}
function runTick(m){
 const p=m.p
 if(m.runStart===null&&(hypot(p.vx,p.vz)>.03||!p.ground||p.mantle))m.runStart=m.time
 if(m.runStart===null)return
 m.elapsed=m.time-m.runStart
 const goal=m.route[m.splits.length]
 // Count a buffered hop on the same simulation step as contact.
 const grounded=p.ground||p.touchdown
 if(!p.mantle&&grounded&&abs(p.y-goal.y)<.08&&gap(p,goal)<=goal.r+.14){
  m.flow=m.time<=m.flowUntil?m.flow+1:1
  m.bestFlow=max(m.bestFlow,m.flow)
  m.splits.push(m.elapsed);m.gateFlash=m.time+.56;m.emit('gate')
  if(m.splits.length===m.route.length){finish(m,true);return}
  const next=m.route[m.splits.length]
  m.flowUntil=m.time+1.18+gap(goal,next)/6.45
  if(goal.wall<0){m.notice='2. TUR   ·   İÇ ROTA';m.kill=1.2;m.emit('wave')}
 }
}
// Pick a visible point in a cone around the current heading. The disk is
// oriented to the eye, and all shots still have to pass the world depth test.
function clearTrialLine(o,delta){
 // Leave space for raised trim on the cover, then check overhead structures.
 for(const wall of solids)if(wallRay(o,delta,wall,.135,.12)<1)return false
 return !(surfaceHit(o,delta)?.t<1.001)
}
const stages=['HIZ','TAKİP','TEK ATIŞ']
const stageOf=m=>min(2,Math.floor(m.trials/8))
function placeTarget(m){
 const p=m.p,o=eyePos(p),random=m.trainingRandom,stage=stageOf(m)
 const level=m.trials%8
 const cam=cameraOf(p),half=tan(m.options.fov*rad/2)*mix(1,.57,p.ads)
 const vertical=half/max(1,m.aspect||16/9)
 const sign=random()<.5?-1:1
 let best=null,score=-Infinity
 for(let i=0;i<32;i++){
  const offset=(i%2?sign:-sign)*half*(.14+random()*.49)*(i<18?1:.48)
  const lift=vertical*(random()-.49)*.98
  // Keep the target clear of the gun and optic on the lower right.
  if(offset>0&&lift<-.13*vertical||p.ads>.5&&abs(offset)<.24*half&&lift<0)continue
  const dir=norm(add(mul(cam[2],-1),add(mul(cam[0],offset),mul(cam[1],lift))))
  const reach=min(4.4+random()*4.3,barrier(o,dir)-.46,
   (limits[0]-.6-Math.sign(dir[0])*o[0])/max(.001,abs(dir[0])),
   (limits[1]-.6-Math.sign(dir[2])*o[2])/max(.001,abs(dir[2])))
  if(reach<1.65)continue
  const at=add(o,mul(dir,reach))
  const r=reach*([.048,.052,.037][stage]-.0009*level)
  if(at[1]<r+.14||at[1]>7||!clearTrialLine(o,sub(at,o)))continue
  const side=mul(cam[0],reach*min(.17,half*.21)*(offset>0?-1:1))
  if(stage===1&&![.5,1].every(q=>clearTrialLine(o,sub(add(at,mul(side,q)),o))))continue
  const rating=min(reach,6)+random()*2+abs(offset)+
   (m.prevTarget?min(2,hypot(...sub(at,m.prevTarget))):0)
  if(rating>score){best={at,r,side,origin:at};score=rating}
  if(i>=5&&score>7)break
 }
 // Never charge a miss for a spawn hidden by cover or beyond the screen.
 if(!best){m.nextTarget=m.time+.15;m.blocked=true;return}
 m.blocked=false
 m.target={...best,born:m.time,limit:[1.34,1.42,1.19][stage]-.048*level,stage,misses:0}
 m.emit('signal')
}
function trialTick(m){
 const a=m.target
 if(!a){
  if(m.time>=m.nextTarget&&!m.p.reload&&!m.p.equip&&!m.p.mantle)placeTarget(m)
  return
 }
 const age=m.time-a.born
 if(a.stage===1)a.at=add(a.origin,mul(a.side,.5-.5*cos(age*5.6)))
 const o=eyePos(m.p),delta=sub(a.at,o)
 if(hypot(...delta)<.65||barrier(o,delta)<.999){
  m.target=null;m.nextTarget=m.time+.16;return
 }
 if(age>=a.limit)closeTrial(m,-1)
}
function closeTrial(m,ratio){
 const a=m.target,s=m.stats,stage=stageOf(m)
 const ms=Math.round((m.time-a.born)*1000)
 const hit=ratio>=0&&ratio<=1,center=hit&&ratio<=.28
 const clean=hit&&!a.misses
 const points=hit?max(20,100+Math.round(100*clamp(1-ms/(1000*a.limit)))+
   (center?50:ratio<=.60?20:0)+5*min(s.chain,6)-35*a.misses):0
 m.results.push(hit?ms:null)
 m.trials++;s.score+=points
 if(hit){
  s.hits++;s.chain=clean?s.chain+1:0;s.peak=max(s.peak,s.chain)
  if(clean)s.first++
  if(center)s.centers++
  m.hit=.13;m.critical=center;m.emit(center?'bull':'hit')
  m.burst(a.at,7,0x56fff0,1.85)
 }else{s.chain=0;m.emit('miss')}
 m.notice=hit?{center,ms,points}:'KAÇTI'
 m.kill=.38;m.prevTarget=a.at;m.target=null
 const next=stageOf(m)!==stage
 m.nextTarget=m.time+(next?1.32:.235+.36*m.trainingRandom())
 if(next){
  m.emit('wave')
  for(let i=0;i<gear.length;i++)m.p.stored[i]=gear[i].max
  m.p.ammo=gear[m.p.slot].max;m.p.reload=0
 }
 if(m.trials===m.rounds)finish(m,true)
}
function targetShot(m,o,d,wall,flag=false){
 const a=m.target
 if(!a)return
 const delta=sub(a.at,o),dist=hypot(...delta),cosine=dot(delta,d)/dist
 const depth=dist/cosine
 const ratio=cosine>0&&depth<wall?hypot(...sub(mul(d,depth),delta))/a.r:-1
 const hit=ratio>=0&&ratio<=1
 if(!hit&&flag)return false
 if(hit)m.fx[m.fx.length-1].end=add(o,mul(d,depth))
 if(hit||stageOf(m)===2)closeTrial(m,ratio)
 else{a.misses++;m.stats.chain=0;m.emit('miss')}
 return hit
}
