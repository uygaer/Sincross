// Check shutter distance and history invalidation independently of the GPU.
require('./core.cjs')(()=>{
 const player={},bot={},other={}
 const a={player,cam:I,recall:0,width:1920,height:1080,visible:[bot]}
 const b={...a,cam:frame(I,[.04,0,.04],.05)}
 const step=(overrides={},dt=1/60,amount=35)=>motionFrame(a,{...b,...overrides},dt,amount)
 assert(!motionFrame(null,a,1/60,35))
 assert(!step({},0)&&!step({},.15)&&!step({},1/60,0))
 for(const cut of [{player:{}},{recall:1},{width:1280},{height:720},
     {cam:frame(I,[10,0,0])},{cam:frame(I,O,2)}])assert(!step(cut))
 assert(step().sameBots)
 assert(!step({visible:[other]}).sameBots&&!step({visible:[]}).sameBots)
 for(const hz of [30,60,144,280]){
  const length=amount=>{
   const {gain,span}=step({},1/hz,amount)
   return min(1,650/hz*gain)*span
  }
  assert(abs(length(100)-10.4)<1e-6)
  assert(abs(length(35)-3.64)<1e-6)
 }
 console.log('PASS motion timing, strength, cuts, resize, recall, respawn and bot visibility')
})
