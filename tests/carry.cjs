// Exercise the last two ticks of an actual running switch in a clear lane.
require('./core.cjs')(()=>{
 globalThis.options={...defaults,bots:0}
 for(const hz of [60,144,280]){
  const dt=1/hz
  for(const id of [0,1,2,3,4]){
   const slot=id
   const m=new Match(options,()=>{},rng(29));m.reset('warmup')
   const p=m.p
   Object.assign(p,{x:22.2,z:18,slot:slot===0?1:0})
   m.input('KeyW',true);m.input('ShiftLeft',true)
   for(let i=0;i<hz*.51;i++)m.advance(dt)
   const before=carryPhase(p)
   m.select(slot)
   assert.equal(carryPhase(p),before)
   const point=()=>{
    if(slot===3)return uzoFrame(p).tip
    if(slot!==2)return rigPose(p,m.time).tip
    return pos(rigPose(p,m.time).f,blockFrame(loadout.bf.mesh.pose)[3])
   }
   let last=point(),seated=false
   for(let i=0;i<hz*1.5&&p.equip>0;i++){
    const remaining=p.equip
    m.advance(dt)
    const next=point()
    assert(next.every(Number.isFinite))
    if(remaining<=2*dt){
     assert((slot===3?p.uzoRun:p.rigRun)>.91,'missing carry on '+id)
     assert(hypot(...sub(next,last))<1.45*dt,'jump on '+id+' at '+hz+' Hz')
     seated=true
    }
    last=next
   }
   assert(seated&&p.equip===0)
   assert(abs(hypot(p.vx,p.vz)-sprintSpeed)<.01)
   const angle=carryPhase(p)
   m.advance(dt)
   const inc=(carryPhase(p)-angle+2*PI)%(2*PI)
   assert(abs(inc/(PI*dt)-sprintSpeed/2.45)<.01)
  }
  console.log('PASS',hz,'Hz: running draw, grip continuity and footfall cadence across five selections')
 }
})
