// Seeded in-game accuracy checks. Run with node tests/handling.cjs.
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const scripts=['geometry','arena','landscape','aretias','dock','boztepe','models','armory-data','armory','loadout-data','karambit-data','loadout','modes','tactics','simulation','death','controls']
const app=scripts.map(f=>require('./source.cjs').read('src/'+f+'.js')).join('\n')
const {Match,player,bot,gear,defaults,rng,spreadRadius,updateAccuracy,movement,inside,cover,limits,grid,actionFor,factoryKeys,maxMomentum,butterflyDisplay}=new Function(app+
 '\nreturn {Match,player,bot,gear,defaults,rng,spreadRadius,updateAccuracy,movement,inside,cover,limits,grid,actionFor,factoryKeys,maxMomentum,butterflyDisplay}')()
const make=()=>new Match({...defaults,unlimited:true},()=>{},rng(693))
const degrees=p=>Math.atan(spreadRadius(p))*180/Math.PI
const poses={crouch:{crouch:1},standing:{},walk:{vx:6.64},sprint:{vx:8.95},air:{vx:8.95,ground:false}}
for(const slot of [0,1]){
 const rows={}
 for(const [name,pose] of Object.entries(poses)){
  const m=make(),p=m.p
  // A stationary 15-unit sensor, tested from the same origin with fresh
  // first-shot state. Vary only the animation and motion state under test.
  Object.assign(p,{x:8.55,z:11,pitch:0,slot,ammo:gear[slot].max},pose)
  p.y=1.706-1.62+p.crouch*.625
  updateAccuracy(p,1/240)
  const radius=spreadRadius(p),n=1000
  let headCount=0,sum=0,sumX=0,sumY=0,max=0
  for(let i=0;i<n;i++){
   m.bots=[bot(p.x,-4.044,0)]
   m.fx.length=0;p.heat=p.kick=p.fireCD=p.recoil=0
   m.shoot();if(m.bots[0].hp<100&&m.critical)headCount++
   const end=m.fx[0].end,depth=11-end[2]
   const x=(end[0]-p.x)/depth,y=(end[1]-1.706)/depth,r=Math.hypot(x,y)
   assert(r<=radius+1e-8)
   sum+=r*r;sumX+=x;sumY+=y;max=Math.max(max,r)
  }
  const rms=Math.sqrt(sum/n)
  assert(rms>.66*radius&&rms<.75*radius)
  assert(Math.hypot(sumX,sumY)/n<radius*.075)
  rows[name]={rms,heads:headCount}
  console.log(gear[slot].name,name,'RMS deviation at 15 units', (rms*15).toFixed(4),'sensor hits',headCount+'/'+n)
 }
 assert(rows.crouch.rms<rows.standing.rms*.45)
 assert(rows.standing.rms<rows.walk.rms&&rows.walk.rms<rows.sprint.rms&&rows.sprint.rms<rows.air.rms)
 assert(rows.standing.heads>990&&rows.sprint.heads<200)
}
for(const rate of [60,144,240,280]){
 const m=make();m.reset('warmup');m.resizeBots(0)
 m.input('KeyA',true);m.input('ShiftLeft',true)
 for(let i=0;i<rate*.28;i++)m.advance(1/rate)
 assert(degrees(m.p)>2)
 m.input('KeyA',false);m.input('ShiftLeft',false)
 for(let i=0;i<rate*.20;i++)m.advance(1/rate)
 assert(degrees(m.p)<.1&&m.p.vx===0)
 m.input('KeyC',true)
 for(let i=0;i<rate*.21;i++)m.advance(1/rate)
 assert(degrees(m.p)<.03)
 m.input('Mouse0',true)
 for(let i=0;i<rate*.4;i++)m.advance(1/rate)
 assert(degrees(m.p)>.15&&m.marks.length>1)
 m.input('Mouse0',false)
 for(let i=0;i<rate;i++)m.advance(1/rate)
 assert(degrees(m.p)<.031)
}
console.log('PASS motion, recovery, sustained spread and crouch at 60/144/240/280 Hz')
const m=make();m.reset('warmup')
assert.equal(actionFor(factoryKeys,'KeyF'),'KeyF')
m.select(2);for(let i=0;i<6;i++)m.advance(.12)
m.input('KeyF',true)
assert(m.p.spin===butterflyDisplay&&butterflyDisplay===7.79/1.05&&m.options.fps)
m.input('KeyV',true);assert(!m.options.fps)
assert.equal(spreadRadius(m.p),0)
assert(grid.length===4*limits[0]*limits[1])
for(const count of [0,1,5,10,4,10]){
 m.resizeBots(count);assert.equal(m.bots.length,count)
 for(let i=0;i<140;i++)m.advance(1/60)
 for(const b of m.bots){
  assert(!cover.some(c=>inside(b,c,.349)))
  assert(Math.abs(b.x)<limits[0]&&Math.abs(b.z)<limits[1])
 }
}
m.options.bots=10;m.reset('blitz')
for(const b of m.bots)assert(!cover.some(c=>inside(b,c,.35)))
for(let i=0;i<6;i++){
 const p=Object.assign(player(),{vx:9,vz:-4,jump:.1})
 for(let j=0;j<125;j++){
  p.yaw+=i*.005
  movement(p,new Set(['KeyA','KeyC']),false,1/240)
  assert(Math.hypot(p.vx,p.vz)<=maxMomentum+1e-9)
 }
}
console.log('PASS velocity cap, bot population, obstacles, F and V')
