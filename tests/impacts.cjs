require('./core.cjs')(()=>{
 setArena(0)
 const edgeX=limits[0]-3,o=[edgeX,3.1,16.9]
 assert.equal(surfaceHit(o,[1,0,0]),null,'Sky through side wall opening')
 assert.equal(surfaceHit([edgeX,1.55,16.9],[1,0,0]).t,3)
 assert(surfaceHit([edgeX,5.2,4],[1,0,0]).t<3)
 for(const arena of [0,1,2,1,0]){
  const m=new Match({...defaults,bots:0,arena,unlimited:true},()=>{},rng(484))
  const [w,d]=limits
  // Between the last pair of balusters. Neither sky nor water is a wall.
  for(const h of [.63,.93,1.31,4.1]){
   assert.equal(surfaceHit([w-1,h,d-.8],[0,0,1]),null)
  }
  for(const h of [.33,.74,1.05])assert(surfaceHit([w-1,h,d-.8],[0,0,1]))
  const post=surfaceHit([w-2,.94,d-.8],[0,0,1])
  assert(post&&post.n[2]<-.99)
  for(const mode of ['blitz','warmup','survival','parkour','reflex']){
   m.reset(mode);m.bots=[];m.p.slot=0
   if(m.practice)m.target={at:[3,2,10],r:.3,born:0,limit:2}
   m.p.pitch=-1.35;m.shoot()
   assert.equal(m.marks.length,1,mode)
   const mark=m.marks[0]
   assert(Math.abs(mark.at[1])<.03&&mark.n[1]>.99&&mark.mesh.every(Number.isFinite))
   assert.equal(mark.mesh.length,480)
   m.reset(mode);assert.equal(m.marks.length,0)
  }
  m.reset('warmup')
  m.p.pitch=1.46;m.shoot()
  assert(!m.marks.length&&!m.fx.some(e=>e.v))
  for(let k=0;k<90;k++){m.p.pitch=-1.1;m.shoot()}
  assert.equal(m.marks.length,80)
  m.reset('warmup')
  m.p.slot=1;m.p.pitch=-1.19;m.shoot()
  assert.equal(m.marks.length,1)
  // Every static footprint has a roof at its collision height.
  for(const [x,z,,,h] of cover){
   const actual=surfaceHit([x,h+.5,z],[0,-1,0])
   assert(actual&&abs(actual.t-.5)<.023&&actual.n[1]>.99,JSON.stringify([arena,x,z,h,actual]))
  }
  console.log('PASS',arenas[arena].name,'rail, sky, deck, roofs, five modes, restart, cap and pistol')
 }
})

// Detect coincident visible planes independently of depth-buffer precision.
require('./core.cjs')(()=>{
 for(const [id,map] of arenas.entries()){
  setArena(id);cached(buildArena)
  const v=surfaceVertices
  function layers(point,axis){
   const a=(axis+1)%3,b=(axis+2)%3,colors=new Set()
   for(let i=0;i<v.length;i+=30){
    if(abs(v[i+3+axis])<.99999||abs(v[i+axis]-point[axis])>1e-5)continue
    const signs=[]
    for(const j of [0,10,20]){
     const p=i+j,q=i+(j+10)%30
     signs.push((v[q+a]-v[p+a])*(point[b]-v[p+b])-(v[q+b]-v[p+b])*(point[a]-v[p+a]))
    }
    if(min(...signs)>=0||max(...signs)<=0)colors.add(v.slice(i+6,i+9).join())
   }
   assert.equal(colors.size,1,map.name+' '+point)
  }
  for(const [x,z,w,d,h,,cut] of cover)if(!cut)
   for(const u of [-.3,.25])for(const r of [-.24,.29])layers([x+w*u,h,z+d*r],1)
  for(const side of [-1,1])for(const z of [-8.2,7.7])layers([side*limits[0],1.4,z],0)
  console.log('PASS',map.name,'single material on the lid and perimeter planes')
 }
})

require('./core.cjs')(()=>{
 const b={x:0,z:0,pace:0,yaw:0,step:0,hit:0,wait:0}
 const f=frame(I,O),t=botTorso(f,0,0,0,false,b)
 for(const y of [.08,.25,.45,.62]){
  assert.equal(legEntry([0,y,2],[0,0,-1],b,f,t),Infinity)
  for(const side of [-1,1])assert(legEntry([side*.14,y,2],[0,0,-1],b,f,t)<2.2)
 }
 for(const yaw of [0,1.2,2.8])for(let j=0;j<16;j++){
  const step=j*PI/8
  Object.assign(b,{yaw,step,pace:1,strideX:.8,strideZ:.6})
  const base=frame(I,O,yaw),torso=botTorso(base,step,1,0,false,b)
  for(const side of [-1,1]){
   const {knee,foot}=legPose(torso,step,1,.8,.6,side)
   const mid=pos(base,mul(add(knee,foot),.5))
   assert(legEntry(add(mid,[0,0,2]),[0,0,-1],b,base,torso)<2)
  }
 }
 console.log('PASS ankle gap, feet, knees, moving shins at three rotations')
})

require('./core.cjs')(()=>{
 setArena(0)
 const b={x:0,z:0,pace:0,yaw:0,step:0,hit:0,wait:0}
 const shot=(x,y,bots=[b])=>trace([x,y,1],[0,0,-1],bots)
 assert.equal(shot(0,.42).target,null)
 assert.equal(shot(.14,.42).target,b)
 assert.equal(shot(0,1.2).target,b)
 assert(shot(0,1.70).critical)
 const rear={...b,z:-.62,x:.14}
 assert.equal(shot(0,.42,[b,rear]).target,rear)
 console.log('PASS gap through to second target, torso and critical hit')
 // Match the flag's rendered triangles and respect nearer cover.
 {
 const options={...defaults,bots:0}
 for(const arena of [0,2,1]){
 const m=new Match({...options,arena},()=>{},rng(402))
 m.reset('warmup')
 const flag=flagBase(arena===2)
 const aim=()=>{
  const p=m.p,o=eyePos(p),v=sub(add(flag,[-.95,11.67,0]),o)
  p.yaw=atan2(-v[0],-v[2]);p.pitch=atan2(v[1],hypot(v[0],v[2]))
  return [o,norm(v)]
 }
 let [o,d]=aim()
 if(arena===1){assert(!flagEntry(o,d,70,0));continue}
 for(let i=0;i<80;i++){
  assert(flagEntry(o,d,70,i*.11))
  assert(!flagEntry(o,d,1,i*.11))
  assert(!flagEntry(o,norm(sub(add(flag,[.15,11.5,0]),o)),70,i*.11))
 }
 for(const mode of ['warmup','blitz','survival','reflex']){
  m.reset(mode)
  if(m.practice)m.advance(.1),m.target={at:[0,1,-5],r:.15,misses:0,born:0}
  m.bots=[]
  aim();m.shoot()
  assert(m.death?.flag&&m.p.down&&m.stats.deaths===1,mode)
  for(let i=0;i<195;i++)m.advance(1/60)
  if(mode==='survival')assert(m.finished&&m.death.age>=3)
  else assert(!m.death&&m.p.hp===100&&!m.p.down)
 }
 console.log('flag hits and respawns passed')
 }
 }
})
