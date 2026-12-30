// Deterministic clock. Cadence must not depend on display refresh rate.
const fs=require('node:fs'),assert=require('node:assert/strict')
const scripts=['geometry','steps-data','footsteps'].map(n=>require('./source.cjs').read('src/'+n+'.js'))
const options={volume:100}
const Feet=new Function('options','const walkSpeed=6.05,sprintSpeed=8.8;'+scripts.join('\n')+'\nreturn Footsteps')(options)
const node=()=>({connect(){},stop(t){this.stopAt=t},start(){},setPosition(...xyz){this.xyz=xyz},gain:{setTargetAtTime(level,t,tau){this.target={level,t,tau}}},playbackRate:{}})
const ac={currentTime:0,createPanner:node,createGain:node,createBufferSource:node,
 createBuffer:(_,n,r)=>({duration:n/r,getChannelData:()=>new Float32Array(n)})}
const f=new Feet(ac,{}),p={x:0,y:0,z:0,yaw:0,stride:0,ground:true,crouch:0},m={p,bots:[]}
assert.equal(f.out.gain.value,.6)
for(const clip of [...f.clips,f.slide])assert(clip.duration<=.45)
let events=[]
const play=f.voice.bind(f)
f.voice=(...args)=>{
 const v=play(...args)
 events.push({level:args[0],clip:v.src.buffer,t:ac.currentTime})
 return v
}
for(const hz of [60,144,280]){
 const dt=1/hz
 function move(speed,seconds){
  for(let i=0;i<seconds*hz;i++){
   ac.currentTime+=dt;p.stride+=speed*dt*1.87
   f.update(m,dt)
  }
 }
 let walkLevel
 const counts=[]
 for(const speed of [0,3.15,6.05,8.8]){
  events=[];f.reset();p.crouch=+(speed===3.15)
  move(speed,10)
  counts.push(events.length)
  if(speed===6.05)walkLevel=events.at(-1).level
  if(speed===8.8)assert(Math.abs(events.at(-1).level-.224*.28)<1e-6)
  for(let i=1;i<events.length;i++){
   assert.notEqual(f.clips.indexOf(events[i].clip)%2,f.clips.indexOf(events[i-1].clip)%2)
  }
 }
 assert.deepEqual(counts,[0,18,30,36])
 const last=f.local
 assert(last)
 move(0,.04)
 assert.equal(f.local,last,'braking must preserve the contact tail')
 events=[];p.ground=false;move(8,1);assert(!events.length)
 p.ground=true;p.slide=.45;move(9,.3);assert(events.length===1&&events[0].clip===f.slide)
 const slide=f.local
 p.slide=0;move(0,1);assert(!f.local)
 assert.equal(slide.gain.target.level,0)
 assert(slide.gain.target.tau>=.05&&slide.src.stopAt-slide.gain.target.t>.15)
 assert(Math.abs(walkLevel-.224*.175)<1e-7)
 for(const impact of [.25,.72,1]){
  events=[];p.ground=false;move(0,.3)
  p.ground=true;f.contact=impact;move(0,.3)
  assert.equal(events.length,1)
  assert(Math.abs(events[0].level/walkLevel-1.10)<1e-7)
 }
 console.log('PASS',hz,'Hz, landing = 110% of walking, cadence',counts)
}
const bots=m.bots=Array.from({length:10},(_,id)=>({id,step:0,x:3+id,z:0,sees:true}))
events=[]
for(let i=0;i<600;i++){
 ac.currentTime+=1/60
 for(const b of bots)b.step+=3.82*4/60
 f.update(m,1/60)
}
assert(events.length>20&&events.length<=75)
assert(events.slice(1).every((e,i)=>e.t-events[i].t>=.135))
const gain=x=>{
 f.reset();events=[];m.bots=[{step:0,id:2,x,z:0,sees:true}]
 f.update(m,.1);m.bots[0].step+=3;f.update(m,.1)
 return events[0]?.level||0
}
assert(Math.abs(gain(3)-.224*.22/(1+.024*(9+1.54**2)))<1e-6)
assert(gain(3)>gain(10)&&gain(10)>gain(16)&&gain(20)===0)
console.log('PASS crowd limit, distance attenuation and cutoff')
f.reset();events=[]
m.finished=true;p.down=3
m.death={cam:[[0,1,0],[-1,0,0],[0,0,1],[1,.158,0]]}
m.bots=[{id:1,x:3,z:2,step:0}]
for(let n=0;n<90;n++){
 ac.currentTime+=1/30;m.bots[0].step+=.42;p.stride+=.7
 f.update(m,1/30)
}
assert(!f.local&&events.length>2)
const pos=f.slots.find(s=>s.voice).pan.xyz
assert(Math.abs(pos[0]+.078)<1e-6&&pos[1]===-2&&pos[2]===2)
console.log('PASS bot audio follows the fallen camera without local footsteps')
