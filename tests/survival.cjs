// Complete each survival course with ordinary input and a deterministic aim driver.
require('./core.cjs')(()=>{
 for(const [hp,enemyHP,expected] of [[61,1,71],[98,1,100],[61,500,61]]){
  const m=new Match({...defaults,arena:0},()=>{},rng(72))
  m.reset('survival')
  const b=bot(0,8,0)
  b.hp=enemyHP;m.bots=[b]
  m.p=player();m.p.pitch=-.1;m.p.hp=hp
  m.shoot()
  assert.equal(m.stats.hits,1)
  assert.equal(m.p.hp,expected)
 }
 console.log('PASS Survival +10 health on kill only, capped at 100')
 for(const difficulty of [1,2])for(const arena of [0,1,2]){
  const m=new Match({...defaults,arena,difficulty,bots:0},()=>{},rng(428))
  m.reset('survival')
  let next=0
  for(let i=0;i<180*120&&!m.finished;i++){
   const p=m.p
   if(!m.nextWave&&m.time>=next&&!p.reload&&!p.fireCD){
    const eye=eyePos(p)
    const candidate=m.bots.filter(b=>!b.wait).sort((a,b)=>gap(a,p)-gap(b,p)).find(b=>{
     const d=sub(botHead(b),eye)
     return barrier(eye,d)>1
    })
    if(candidate){
     const [x,y,z]=sub(botHead(candidate),eye)
     const yaw=atan2(-x,-z),pitch=atan2(y,hypot(x,z))
     m.look((p.yaw-yaw)/(.022*rad*defaults.sens),(p.pitch+p.recoil-pitch)/(.022*rad*defaults.sens))
     m.input('Mouse0',true)
     next=m.time+.24
    }else next=m.time+.05
   }
   m.advance(1/120)
   m.input('Mouse0',false)
  }
  assert(m.finished&&m.cleared,JSON.stringify([arena,m.wave,m.p.hp,m.stats,m.bots.map(b=>[b.stage,b.x,b.z,b.wait])]))
  assert.equal(m.stats.kills,44)
  assert.equal(m.stats.deaths,0)
  console.log('PASS',arenas[arena].name,difficulty,'44 eliminations across eight waves via match input')
 }
})

require('./core.cjs')(()=>{
for(const arena of [0,1,2]){
 const m=new Match({...defaults,arena,bots:0},()=>{},rng(88));m.reset('survival')
 const p=m.p
 let space=Infinity,n=0,near=Infinity,maxSeen=0
 for(const a of grid.filter(a=>a.open).filter((a,i)=>i%7===0).concat(cover.map(([x,z,w,d,y])=>({x,z,y})))){
  Object.assign(p,{x:a.x,z:a.z,y:a.y||0,yaw:m.random()*2*PI})
  const spots=wavePositions(m,9)
  assert.equal(spots.length,9)
  const angles=spots.map(b=>atan2(b.z-p.z,b.x-p.x)).sort((x,y)=>x-y)
  angles.push(angles[0]+2*PI)
  assert(angles.some((a,i)=>i&&a-angles[i-1]>PI))
  maxSeen=max(maxSeen,spots.filter(b=>visibleFrom(b,eyePos(p))).length)
  for(const b of spots){
   near=min(near,gap(p,b))
   for(const c of spots)if(c!==b)space=min(space,gap(b,c))
  }
  n++
 }
 assert(near>=10&&space>=4.9)
 console.log('PASS',arenas[arena].name,n,'late-wave setups. Min range',near,'m, min spacing',space.toFixed(2),'m. Retreat sector open')
}
})
