// Start on the fifth pad. Sprint diagonally, release W, tuck using either
// low-stance binding and steer onto the sixth pad without invoking mantle.
require('./core.cjs')(()=>{
 let n=0
 for(const hz of [60,144,240,280])for(const dir of [-1,1])for(const duck of ['KeyC','ControlLeft'])for(const delay of [.06,.17,.26]){
  const m=new Match({...defaults,arena:2},()=>{},rng(553))
  m.reset('parkour')
  const a=m.route[4],b=m.route[5],p=m.p
  const yaw=atan2(a.x-b.x,a.z-b.z),x=-sin(yaw),z=-cos(yaw)
  m.splits=[1,2,3,4,5]
  Object.assign(p,{x:a.x-x*1.34,y:a.y,z:a.z-z*1.34,yaw:yaw+dir*PI/4})
  m.input('KeyW',true);m.input('ShiftLeft',true);m.input(dir>0?'KeyD':'KeyA',true)
  for(let i=0;i<hz&&gap(p,b)>gap(a,b)-1.42;i++)m.advance(1/hz)
  assert.equal(p.y,a.y)
  m.input('Space',true)
  for(let i=0;i<hz*1.4&&m.splits.length<6;i++){
   if(i/hz>=.07)m.input('KeyW',false)
   if(i/hz>=delay)m.input(duck,true)
   m.advance(1/hz)
  }
  assert.equal(m.splits.length,6,JSON.stringify({hz,dir,duck,delay,x:p.x,y:p.y,z:p.z}))
  assert.equal(p.y,b.y);assert.equal(m.stats.vaults,0)
  n++
 }
 console.log('PASS Boztepe 5 -> 6 with run, strafe, jump, tuck and no T:',n,'runs')
})
require('./core.cjs')(()=>{
 let low=0,tall=0,cuts=0,blocked=0
 for(let arena=0;arena<3;arena++){
  const m=new Match({...defaults,arena,bots:0},()=>{},rng(553))
  const axes=[[1,0],[-1,0],[0,1],[0,-1]]
  for(const wall of cover){
   const [x,z,w,d,h,,cut]=wall
   for(const [a,b] of axes){
    const span=a?w/2:d/2
    const setup=offset=>{
     m.reset('warmup')
     const p=m.p
     Object.assign(p,{x:x-a*(span+offset),z:z-b*(span+offset),yaw:atan2(-a,-b)})
     return p
    }
    const valid=p=>abs(p.x)<limits[0]-.315&&abs(p.z)<limits[1]-.315&&!cover.some(c=>inside(p,c,.3149))
    let p=setup(.49)
    if(valid(p)){
     if(h>2)m.input('Space',true)
     m.input('KeyT',true)
     for(let i=0;i<200&&p.y!==h;i++)m.advance(1/120)
     assert.equal(p.y,h,JSON.stringify({arena,wall,a,b}))
     tall++
    }
    if(h>tuckedRise)continue
    p=setup(2.13)
    if(!valid(p)){blocked++;continue}
    p.vx=a*6.64;p.vz=b*6.64
    m.input('Space',true);m.input('KeyW',true)
    let landed=false
    for(let i=0;i<87;i++){
     if(i===14)m.input('ControlLeft',true)
     m.advance(1/120)
     if(p.ground&&p.y===h){landed=true;break}
    }
    assert(landed,JSON.stringify({arena,wall,a,b,p:[p.x,p.y,p.z]}))
    low++
   }
   if(!cut)continue
   for(const a of [-1,1])for(const b of [-1,1]){
    m.reset('warmup')
    const p=m.p
    Object.assign(p,{x:x-a*(w/2-cut/2+.36),z:z-b*(d/2-cut/2+.36),yaw:atan2(-a,-b)})
    const hit=surfaceHit([p.x,h*.55,p.z],[a,0,b])
    assert(hit&&hit.t<.38&&abs(hit.n[0])>.6&&abs(hit.n[2])>.6)
    if(h>2)m.input('Space',true)
    m.input('KeyT',true)
    for(let i=0;i<200&&!m.stats.vaults;i++)m.advance(1/120)
    assert.equal(m.stats.vaults,1,JSON.stringify({arena,wall,a,b}))
    assert.equal(p.y,h)
    cuts++
   }
  }
 }
 console.log('PASS',low,'ground jump approaches,',tall,'axial and',cuts,'diagonal grabs;',blocked,'run-ups outside deck or obstructed')
})
require('./core.cjs')(()=>{
 for(let id=0;id<3;id++){
  setArena(id)
  for(const wall of bevels){
   const [x,z,w,d,h,,cut]=wall
   const p=Object.assign(player(),{x:x+w/2-cut/2+.315*Math.SQRT1_2,z:z+d/2-cut/2+.315*Math.SQRT1_2,vx:-6})
   const oldX=p.x,oldZ=p.z
   movement(p,new Set(['KeyA']),false,1/240)
   assert(!inside(p,wall,.31499))
   assert(p.x<oldX&&p.z>oldZ&&abs(p.vx+p.vz)<1e-5&&p.vz>2.7)
  }
 }
 console.log('PASS tangential slide on every chamfer')
})

require('./core.cjs')(()=>{
 let count=0
 for(const arena of [0,1,2]){
  const m=new Match({...defaults,bots:0,arena},()=>{},rng(83))
  for(const [x,z,w,d,h] of cover.filter(w=>w[5]))for(const yaw of [0,PI/2,PI,PI*1.5]){
   for(const hz of [60,144,280])for(const delay of [0,.13,.25]){
    m.reset('warmup')
    const p=m.p
    Object.assign(p,{yaw,x:x+sin(yaw)*(w/2+.315),z:z+cos(yaw)*(d/2+.315)})
    assert(!cover.some(c=>inside(p,c,.314)))
    m.input('KeyW',true)
    m.input('Space',true)
    for(let i=0;i<hz*.55;i++){
     if(i/hz>=delay)m.input('ControlLeft',true)
     m.advance(1/hz)
    }
    assert.equal(p.launchSpeed,0)
    assert(p.ground&&p.y===h,[arena,x,z,h,yaw,hz,delay,p.x,p.z,p.y].join('/'))
    count++
   }
  }
 }
 console.log('PASS',count,'stationary starts against all four sides of every marked crate')
})
