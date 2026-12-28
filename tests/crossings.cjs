// Ordinary movement input only, with no jump or mantle assistance.
require('./core.cjs')(()=>{
 for(const rate of [60,144,280]){
  const paths=[
   [0,[[15.98,12,0],[15.98,-12,0]]],
   [0,[[-15.98,-12,0],[-15.98,12,0]]],
   [0,[[15.98,.35,0],[12.92,.35,0]]],
   [0,[[-15.98,-1.38,0],[-10,-1.38,0]]],
   [1,[[11.9,16.8,0],[11.9,-13,2.6],[11.9,16.85,0]]],
   [1,[[-13.8,-8.1,0],[-13.8,4.54,2.6],[-6.5,4.54,2.6]]],
   [1,[[8,2,0],[14.2,2,0]]],
   [1,[[-10.3,2.2,0],[-10.3,7.3,0]]],
   [2,[[-14,-4.85,0],[-14,-13.82,3.2],[-2.95,-13.82,3.2],[4.05,-13.82,0]]],
   [2,[[4.05,-13.82,0],[-13.94,-13.82,3.2],[-13.94,-5.4,0]]],
   [2,[[-11.65,-11.5,0],[-11.65,-15.85,0]]]
  ]
  // Traverse both expanded outer lanes, turning along the shore on foot.
  for(const id of [0,2])for(const side of [-1,1]){
   const x=side*(arenas[id].size[0]-.81)
   paths.push([id,[[x,-18.93,0],[x,0,0],[x,18.93,0],[0,18.93,0]]])
  }
  for(const [id,points] of paths){
   const m=new Match({...defaults,arena:id,bots:0},()=>{},rng(31))
   m.reset('warmup')
   const p=m.p
   Object.assign(p,{x:points[0][0],z:points[0][1]})
   for(const [x,z,y] of points.slice(1)){
    m.input('KeyW',true)
    for(let i=0;i<rate*6&&hypot(x-p.x,z-p.z)>.15;i++){
     p.yaw=atan2(p.x-x,p.z-z)
     const before=eyePos(p)[1]
     m.advance(1/rate)
     assert(abs(eyePos(p)[1]-before)*rate<9,'stair camera discontinuity')
     assert(p.ground&&!p.mantle,'interrupted stride')
    }
    m.release()
    assert(hypot(x-p.x,z-p.z)<.16&&abs(p.y-y)<.001,JSON.stringify({rate,id,x,z,y,at:[p.x,p.y,p.z]}))
   }
  }
  console.log('PASS',rate,'Hz: flank and center exits, both gantries, return stairs, terrace and underpasses')
 }
 for(const [id,x,z,h] of [[1,11.65,2,2.34],[1,-10.22,4.54,2.34],[2,-12.05,-14,2.88]]){
  const m=new Match({...defaults,arena:id,bots:0},()=>{},rng(1))
  m.reset('warmup')
  const p=m.p
  Object.assign(p,{x,z})
  const ray=[x,1.62,z]
  assert(abs(barrier(ray,Y)-(h-1.62))<.001)
  assert(abs(surfaceHit(ray,Y).t-(h-1.62))<.10)
  assert(!visibleFrom({x,z},[x,h+1,z]))
  m.queueJump()
  for(let i=0;i<144;i++){
   m.advance(1/144)
   assert(p.y+bodyHeight<h+.001)
  }
  assert(p.ground&&p.y===0)
 }
 for(let id=0;id<3;id++){
  setArena(id)
  assert(!grid.some(a=>a.open&&!a.reachable), 'Disconnected grid '+id)
  for(const a of spawnFloor)assert(routeTo(player(),a).length>0)
  for(const [x,z] of spawns)assert(!groundCover.some(w=>inside({x,z},w,.35)))
 }
 console.log('PASS underside impact, blocked sight, jump clearance, connected bot navigation and spawns')
})
