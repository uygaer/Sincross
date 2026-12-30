// Exercise the independent first-person rig using the production clip clocks.
require('./core.cjs')(()=>{
 globalThis.options={...defaults,bots:0,combatGloves:false}
 const g=new Mesh(),reset=()=>{g.hands.reset();g.reset()}
 g.hands=new InstanceSet()
 const draw=p=>{reset();firstPerson(g,p,0)}
 const active=m=>g.hands.parts.get(m)?.count===1
 const p={...player(),slot:2}
 draw(p)
 assert(active(tacticalMesh())&&!combatData.mesh)
 options.combatGloves=true
 draw(p)
 const mesh=combatMesh()
 assert.equal(combatMesh(),mesh)
 assert.notEqual(mesh.buffer,tacticalMesh().buffer)
 assert.equal(mesh.pose.length,36*12)
 assert(mesh.indices.every(i=>i<mesh.length/10))
 assert(mesh.every(Number.isFinite)&&mesh.skin.every(Number.isFinite))
 for(let i=0;i<mesh.skin.length;i+=8){
  let sum=0
  for(let j=0;j<4;j++){
   assert(mesh.skin[i+j]<36)
   sum+=mesh.skin[i+j+4]
  }
  assert(abs(sum-1)<1e-6)
 }
 let frames=0,gap=0
 function verify(){
  assert(active(mesh)&&!active(tacticalMesh()))
  assert(mesh.pose.every(Number.isFinite))
  // Both sides of every knuckle must produce the same point, including
  // during cross-fades and at the ends of the authored inspection clips.
  for(let side=0;side<2;side++){
   const chain=combatData.frames[side][3],base=216*side
   for(let i=0;i<15;i++){
    const k=base+36+12*i,prev=i%3?k-12:base
    const row=chain[i]
    for(let r=0;r<12;r+=4){
     let d=mesh.pose[k+r+3]-mesh.pose[prev+r+3]
     for(let j=0;j<3;j++)d+=row[j+1]*(mesh.pose[k+r+j]-mesh.pose[prev+r+j])
     assert(abs(d)<.000005)
    }
   }
  }
  frames++
 }
 // Test the closed, reversed and caught grips in the hand's own frame.
 // This also catches a displaced prop when the wrist is turned away.
 const handFrame=()=>blockFrame(mesh.pose)
 const point=i=>pos(blockFrame(mesh.pose,(3+i)*12),combatData.frames[0][3][i].slice(1,4))
 const separation=(i,j)=>hypot(...sub(point(i),point(j)))
 function inspectAt(t){
  draw({...player(),slot:2,spin:t?(7.79-t)/butterflySpeed:0})
  verify()
 }
 const frameOfHand=combatPalm()
 const distanceToPalm=()=>{
  const m=loadout.bf.mesh
  const tr=g.hands.parts.get(m).frames
  const center=pos(blockFrame(m.pose,12),[0,-.0845,0])
  const f=handFrame(),dir=vec(f,frameOfHand[1])
  return dot(dir,sub(add(center,tr.subarray(9,12)),f[3]))
 }
 for(const t of [0,1.34,1.6,2,2.4,3.4,3.88,4.4,6.7,7.02]){
  inspectAt(t)
  assert(abs(distanceToPalm()-.034)<.002,'handle depth at '+t)
  for(let j=0;j<9;j+=3){
   assert(separation(1+j,4+j)>.019,'knuckles at '+t)
   assert(separation(2+j,5+j)>.018,'fingers at '+t)
  }
  assert(separation(2,14)>.019,'thumb at '+t)
 }
 for(let i=345;i<=410;i++){
  inspectAt(i/100)
  assert(separation(2,14)>.018,'thumb on reversal at '+i)
 }
 // Limit the projected rise into idle after the two takes meet.
 let prevY,peakRise=0
 for(let ms=7370;ms<=7770;ms+=2){
  inspectAt(ms/1000)
  const [,y,z]=handFrame()[3],v=-y/z
  if(prevY!==undefined)peakRise=max(peakRise,(v-prevY)*500)
  prevY=v
 }
 assert(peakRise<4.55,'fast grip return '+peakRise)
 draw({...player(),slot:3,check:inspectTime(3)-.95})
 verify()
 const lift=dot(vec(handFrame(),frameOfHand[0]),sub(point(14),point(12)))
 assert(lift<.05&&lift>.02,'UZO thumb extension '+lift)
 console.log('PASS palm contact, finger spacing, UZO thumb, peak wrist rise',peakRise.toFixed(3))
 // Verify the index position against the moving, equally weighted
 // charging handle. Sample approach, pull and release independently.
 for(const hz of [60,144,280]){
  let lastIndex,pulls=0
  for(let i=Math.floor(hz*1.6);i<=Math.ceil(hz*2.21);i++){
   const age=i/hz
   draw({...player(),slot:3,ammo:0,reload:uzoEmpty-age})
   verify()
   const index=pos(blockFrame(mesh.pose,22*12),combatData.frames[1][3][1].slice(1,4))
   if(lastIndex)assert(hypot(...sub(index,lastIndex))*hz<3.5,'support hand jump at '+age)
   lastIndex=index
   if(age<1.77||age>2.10)continue
   const body=blockFrame(uzoPose,53*12),slide=blockFrame(uzoPose,58*12)
   const handle=[-.0562,1.444,.5576]
   const base=mul(add(pos(body,handle),pos(slide,handle)),.5)
   const origin=add(base,g.hands.parts.get(uzoMesh).frames.subarray(9,12))
   const v=sub(index,origin)
   const depth=dot(v,norm(body[2])),height=dot(v,norm(body[1]))
   assert(depth>.016&&depth<.020&&height>.009&&height<.013,'lost UZO contact at '+age)
   pulls++
  }
  assert(pulls>hz*.30)
 }
 console.log('PASS UZO empty reload contact at 60/144/280 Hz')
 for(const hz of [60,144,280]){
  for(const karambit of [false,true]){
   const m=new Match({...options,karambit},()=>{},rng(hz));m.reset('warmup')
   const step=seconds=>{
    while(seconds>1e-8){
     let dt=min(seconds,1/hz)
     seconds-=dt;m.advance(dt);draw(m.p);verify()
     if(active(uzoMesh)){
      const part=g.hands.parts.get(uzoMesh)
      assert(!part.indexOffset&&!part.indexCount)
     }
     if(karambit&&m.p.slot===2&&(m.p.kDraw||m.p.spin)&&!m.p.slash){
      const d=karambitData.mesh
      const pin=add(blockFrame(d.pose)[3],g.hands.parts.get(d).frames.subarray(9,12))
      const at=i=>pos(blockFrame(mesh.pose,(3+i)*12),combatData.frames[0][3][i].slice(1,4))
      const distance=(a,b)=>{
       const dir=sub(b,a),v=sub(pin,a)
       return hypot(...sub(v,mul(dir,clamp(dot(v,dir)/dot(dir,dir)))))
      }
      gap=max(gap,min(distance(at(0),at(1)),distance(at(1),at(2))))
     }
    }
   }
   m.select(2);step(1.2);m.inspect();assert(m.p.spin>0);step(m.p.spin+.02)
   m.shoot();step(.48)
   const select=i=>{m.select(i);step(gear[i].draw+.3);assert.equal(m.p.slot,i)}
   if(!karambit)for(let slot of [3,0,1,4]){
    select(slot)
    m.input('Mouse2',true);step(.36);m.input('Mouse2',false);step(.25)
    m.input('Mouse0',true);step(.06);m.input('Mouse0',false);step(.7)
    m.input('KeyR',true);m.input('KeyR',false);step(loadTime(m.p)+.12)
    m.inspect();step(inspectTime(slot)+.15)
   }
   m.reset('parkour');step(.7)
  }
 }
 assert(gap<.003,'ring distance '+gap)
 for(let i=13;i<=73;i++){
  p.mantle={t:i/100,nx:0,nz:1,h:1,edgeX:0,edgeZ:-.4}
  reset();mantleView(g,p,0,frame(I,[0,1.13,0]),1.25);verify()
 }
 options.combatGloves=false
 draw({...player(),slot:3})
 assert(active(uzoMesh)&&!active(mesh)&&!g.hands.parts.get(uzoMesh).indexOffset)
 assert(!g.hands.parts.get(uzoMesh).indexCount)
 console.log('PASS',frames,'Combat poses at 60/144/280 Hz, native joint continuity, hand switch, vault and UZO ranges. Peak ring gap (mm)',(gap*1000).toFixed(2))
})
