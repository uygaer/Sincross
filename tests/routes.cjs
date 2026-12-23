// End-to-end runs. Only look deltas and bound actions change the player.
// Navigation is for the test driver, not a special path in the game.
require('./core.cjs')(()=>{
function route(m,goal){
 const p=m.p
 const free=grid.filter(a=>a.open&&gap(p,a)<2.5)
 const start=free.sort((a,b)=>gap(p,a)-gap(p,b))[0]
 assert(start,'No path to the deck')
 const seen=new Map([[start,null]]),queue=[start]
 let end=start
 for(const a of queue){
  if(gap(a,goal)<gap(end,goal))end=a
  for(const next of a.links)if(!seen.has(next)){queue.push(next);seen.set(next,a)}
 }
 const points=[goal]
 for(let a=end;a;a=seen.get(a))points.unshift(a)
 return points
}
for(let arena=0;arena<3;arena++)for(const hz of [60,144,280]){
 const m=new Match({...defaults,arena},()=>{},rng(141))
 m.reset('parkour')
 const p=m.p
 m.advance(.12);assert.equal(m.elapsed,0)
 for(const [index,goal] of m.route.entries()){
  let line=[],jumped=false,leg=0
  const start=m.time
  m.input('KeyW',true)
  while(m.splits.length===index&&m.time-start<12){
   if(!p.mantle){
    // Depart the previous roof toward the next point, then find a path.
    
    if(!line.length)line=[goal]
    while(line.length>1&&gap(p,line[0])<.6)line.shift()
    if(!leg&&p.y===0&&p.ground){
     leg=1
     line=route(m,goal)
    }
    if(line.length>1){
     for(let k=line.length-1;k>=1;k--)if(walkable(p,line[k])){
      line.splice(0,k);break
     }
    }
    const aim=line[0]
    const angle=Math.atan2(p.x-aim.x,p.z-aim.z)
    const diff=Math.atan2(Math.sin(angle-p.yaw),Math.cos(angle-p.yaw))
    m.look(-diff/(.022*rad*m.options.sens),0)
    if(line.length===1&&goal.y>0&&p.y<goal.y-.025){
     m.input('KeyT',true)
     if(goal.y>2.16&&p.ground){
      const obj=arenas[arena].walls[goal.wall]
      const edge=max(abs(goal.x-p.x)-obj[2]/2,abs(goal.z-p.z)-obj[3]/2)
      if(edge<1.35){m.queueJump();jumped=true}
     }
    }else m.input('KeyT',false)
   }
   m.advance(1/hz)
  }
  m.input('KeyT',false)
  assert.equal(m.splits.length,index+1,JSON.stringify({arena,hz,index,x:p.x,z:p.z,y:p.y,line:line.map(a=>[a.x,a.z]),goal,jumped}))
 }
 assert(m.finished&&m.cleared)
 assert(m.splits.every((v,i)=>!i||v>m.splits[i-1]))
 console.log('PASS',arenas[arena].name,hz+' Hz',m.splits.length,'gates',m.stats.vaults,'vaults',m.elapsed.toFixed(2)+'s')
}
})

require('./core.cjs')(()=>{
 for(const arena of [0,1,2]){
  const m=new Match({...defaults,arena},()=>{},rng(31))
  m.reset('parkour')
  const a=m.route[0],p=m.p
  Object.assign(p,{x:a.x,y:a.y,z:a.z,vz:-8,equip:0})
  m.advance(.01)
  assert.equal(m.splits.length,1)
  m.input('Space',true);m.advance(.005);m.input('Space',false)
  assert(p.vy>liftSpeed&&p.vy<=11.65)
  const at=m.elapsed
  m.input('KeyR',true)
  assert(p.ground&&gap(p,a)<.001&&p.y===a.y)
  assert.equal(m.recalls,1)
  assert.equal(m.flow,0)
  m.advance(.05)
  assert(m.elapsed>at&&m.splits.length===1)
  m.input('Space',true);m.advance(.005)
  assert(p.vy<=liftSpeed)
 }
 console.log('PASS timely lift, checkpoint recovery, clock continuity and normal jump after recall')
})
