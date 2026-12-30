// Run with node tests/vault.cjs. Drive the real match loop, no teleports after setup.
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const src=['geometry','arena','landscape','aretias','dock','boztepe','models','armory-data','armory','loadout-data','karambit-data','loadout','modes','tactics','simulation','death','controls'].map(file=>require('./source.cjs').read('src/'+file+'.js')).join('\n')
const {Match,defaults,cover,inside,eyePos,rng,cameraOf}=new Function(src+'\nreturn {Match,defaults,cover,inside,eyePos,rng,cameraOf}')()
function match(){
 const events=[]
 const m=new Match({...defaults,bots:0},e=>events.push(e),rng(81))
 m.reset('warmup');m.events=events
 return m
}
function setup(wall,nx,nz,offset){
 const [x,z,w,d]=wall,m=match()
 Object.assign(m.p,{x:x-nx*(w/2+offset),z:z-nz*(d/2+offset),yaw:Math.atan2(-nx,-nz)})
 return m
}
let attempts=0,peak=0
for(const hz of [60,144,240,280])for(const wall of cover){
 for(const [nx,nz] of [[1,0],[-1,0],[0,1],[0,-1]]){
  for(const approach of [.315,.85]){
   const m=setup(wall,nx,nz,approach),p=m.p
   if(wall[4]>2)m.input('Space',true)
   m.input('KeyT',true)
   let contact=false
   for(let frame=0;frame<hz*1.6;frame++){
    const before=eyePos(p)
    m.advance(1/hz)
    const speed=Math.hypot(...eyePos(p).map((x,i)=>x-before[i]))*hz
    peak=Math.max(speed,peak)
    assert(speed<10)
    if(p.mantle){
     assert.equal(p.mantle.wall,wall)
     if(!contact){
      contact=true
      m.input('KeyT',false)
      m.input('Mouse0',true);m.input('Digit2',true);m.input('Space',true)
     }
    }
   }
   const id=JSON.stringify({wall,nx,nz,approach,hz})
   assert(contact&&p.ground&&p.y===wall[4]&&inside(p,wall,-.31),id)
   assert.equal(m.events.filter(e=>e==='grip').length,1)
   assert.equal(m.stats.shots,0)
   assert.equal(p.slot,0)
   assert(!p.mantle&&p.climbOffset===0)
   attempts++
  }
 }
}
console.log('PASS all',cover.length,'obstacles from four faces, two ranges and four update rates:',attempts,'landings. Peak eye speed',peak.toFixed(2))
for(const test of ['empty','back','high','edge','top']){
 const a=match(),b=match()
 for(const m of [a,b]){
  if(test==='back')Object.assign(m.p,{x:1.2,z:4.2,yaw:Math.PI})
  if(test==='high')Object.assign(m.p,{x:-7,z:8.7})
  if(test==='edge')Object.assign(m.p,{x:-.35,z:4.2})
  if(test==='top')Object.assign(m.p,{x:1.2,z:3.6,y:.94})
 }
 a.input('KeyT',true)
 for(let j=0;j<180;j++){
  a.advance(1/120);b.advance(1/120)
  assert.deepEqual(a.p,b.p,test)
  assert.deepEqual(cameraOf(a.p),cameraOf(b.p))
 }
 assert.deepEqual(a.events,[])
}
console.log('PASS no changes to player, view or audio for empty space, wrong face, unreachable height, missed corner or same roof')
for(const w of cover.filter(w=>w[4]<2)){
 for(const distance of [.48,1,1.75,2.38]){
  const dir=w[1]>11?1:-1
  const m=setup(w,0,dir,distance)
  m.p.vz=dir*6.64
  m.input('Space',true);m.input('KeyW',true)
  let landed=false
  for(let i=0;i<150;i++){
   if(i===23)m.input('ControlLeft',true)
   m.advance(1/240)
   if(m.p.ground&&m.p.y===w[4])landed=true
  }
  assert(landed,JSON.stringify([w,distance,m.p.x,m.p.z,m.p.y]))
 }
}
console.log('PASS nine crates including early collisions with crouch jump')
const m=setup(cover[0],0,-1,.48)
m.input('KeyT',true);m.advance(.1);assert(!m.p.mantle)
m.input('Space',true);m.advance(.14);assert(m.p.mantle)
m.release()
for(let i=0;i<20;i++)m.advance(.1)
assert.equal(m.p.y,cover[0][4]);assert(!m.p.mantle)
console.log('PASS jump from a missed high grab, release on pause and finish on roof')
