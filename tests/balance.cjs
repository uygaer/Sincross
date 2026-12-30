// Optional paired benchmark. Reuse the same weapon, input policy and seeds
// when comparing builds. This is a stress test, not a player win-rate estimate.
const root=process.env.BASELINE||'./core.cjs'
require(root)(()=>{
 const difficulty=Number(process.env.LEVEL??2),runs=Number(process.env.RUNS||4)
 const fast=process.env.FAST==='1'
 const delay=Number(process.env.DELAY||(fast?.20:.39))
 for(const arena of [0,1,2])for(const mode of process.env.MODE?[process.env.MODE]:['survival','blitz']){
  let wins=0,deaths=0,kills=0,hurt=0,shots=0,landed=0
  const waves=[],low=[],late=[]
  for(let rep=0;rep<runs;rep++){
   const seed=438+rep*117+arena*17
   const m=new Match({...defaults,arena,difficulty,duration:60,bots:2},event=>{
    if(event==='hurt')hurt++
   },rng(seed))
   const aim=rng(seed+2345)
   m.reset(mode)
   let target=null,next=0,side='',floor=100,lateHits=0
   // A target change costs reaction and turn time. Strafe while acquiring,
   // stop to fire, then allow aim error, recoil and magazine changes.
   for(let frame=0;frame<30*360&&!m.finished;frame++){
    const p=m.p,o=eyePos(p)
    if(p.down){target=null;side=''}
    else if(!m.nextWave&&m.time>=next){
     const visible=b=>b&&!b.wait&&barrier(o,sub(botHead(b),o))>1
     if(!visible(target)){
      target=m.bots.filter(visible).sort((a,b)=>gap(a,p)-gap(b,p))[0]
      if(target){
       const yaw=atan2(p.x-target.x,p.z-target.z)
       const turn=abs(atan2(sin(yaw-p.yaw),cos(yaw-p.yaw)))
       next=m.time+delay+turn*.095+aim()*.09
       side=aim()<.5?'KeyA':'KeyD';m.input(side,true)
      }else next=m.time+.08
     }else if(!p.reload&&!p.fireCD){
      const [x,y,z]=sub(botHead(target),o),d=hypot(x,z)
      const yaw=atan2(-x,-z)+(aim()-.5)*(fast?.041:.047)
      const pitch=atan2(y-(aim()<(fast?.55:.4)?.04:.42)+(aim()-.5)*.39,d)
      const gain=.022*rad*defaults.sens
      m.look((p.yaw-yaw)/gain,(p.pitch+p.recoil-pitch)/gain)
      m.input('Mouse0',true)
      next=m.time+.145
     }
    }
    if(side&&m.time>=next-.145){m.input(side,false);side=''}
    const hp=p.hp
    m.advance(1/30);m.input('Mouse0',false)
    floor=min(floor,p.hp)
    if(m.wave>=6&&p.hp<hp)lateHits++
   }
   assert(m.finished,JSON.stringify([m.wave,m.stats,m.p.x,m.p.z]))
   wins+=Number(m.cleared);deaths+=m.stats.deaths;kills+=m.stats.kills
   shots+=m.stats.shots;landed+=m.stats.hits
   if(m.survival){waves.push(m.wave);low.push(floor);late.push(lateHits)}
  }
  console.log(JSON.stringify({arena,mode,difficulty,runs,wins,waves,low,late,kills,deaths,hurt,shots,landed}))
 }
})
