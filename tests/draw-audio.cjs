// Switching is silent except for the chosen draw and its mechanical contacts.
require('./core.cjs')(()=>{
 const settings={...defaults,bots:0},events=[]
 const m=new Match(settings,name=>events.push(name),rng(18))
 for(const hz of [60,144,280]){
  m.reset('warmup');m.bots=[]
  for(const slot of [1,0,2,3,4,2,0]){
   events.length=0
   const stowing=m.p.slot===3
   m.select(slot)
   if(stowing){
    m.advance(.15)
    assert.equal(events.length,0)
   }
   for(let k=0;k<hz*1.3;k++)m.advance(1/hz)
   assert.equal(m.p.slot,slot)
   assert.equal(m.p.equip,0)
   assert.equal(events.filter(e=>e==='uzoRack').length,+(slot===3))
   assert.deepEqual(events.filter(e=>['switch','mpLift','gxLift','drawKnife','ready','ringCatch'].includes(e)),[['mpLift','gxLift','drawKnife','switch','switch'][slot]])
  }
 }
 assert(weaponPCM.uzoRack&&mechanicalSounds.uzoRack==='uzoRack')
 const [rate,channels,data]=weaponPCM.uzoRack
 const pcm=new Int16Array(decodeAsset(data)),stride=channels*rate
 for(const [lo,hi,contact] of [[0,.21,16.5],[.21,.45,25]]){
  let peak=0,t=0
  for(let k=Math.round(lo*stride);k<hi*stride;k++)if(abs(pcm[k])>peak){peak=abs(pcm[k]);t=k/stride}
  assert(peak>1000&&abs(uzoDrawFrame((uzoRackAt+t)/gear[3].draw)-contact)<.75)
 }
 m.reset('warmup');m.select(3);m.advance(.12);m.select(1);events.length=0
 for(let i=0;i<7;i++)m.advance(.1)
 assert(!events.includes('uzoRack'))
 const p={...player(),slot:3,uzoCycle:gear[3].draw}
 const tail=uzoFrame({...p,equip:.0001}).tip
 assert(hypot(...sub(tail,uzoFrame(p).tip))<.00001)
 console.log('PASS draw cues, both UZO contacts, cancellation and transition to idle')
})

// Exercise actual routing, including decoded clips and cancelled mechanical tails.
require('./core.cjs')(()=>{
 const fired=[]
 const gain=()=>({gain:{cancelAndHoldAtTime(){},linearRampToValueAtTime(){}},connect(){}})
 const ac={currentTime:0,createGain:gain,
  createBuffer:(n,size,rate)=>({duration:size/rate,getChannelData:()=>new Float32Array(size)}),
  createBufferSource:()=>({playbackRate:{},connect(){},stop(){this.cancelled=true},
   start(){assert(this.buffer);fired.push(this)}})}
 const s=new SceneAudio(ac,{},{}),check=(slot,event,clip)=>{
  const n=fired.length
  assert(s.weapon(event,slot))
  assert.equal(fired.length,n+(clip?1:0))
  if(clip)assert.equal(fired.at(-1).buffer,s.cues[clip])
 }
 check(0,'mpLift','mpLift');check(1,'gxLift','gxLift')
 assert(fired[0].cancelled)
 check(0,'open');check(0,'releaseCell','mpOut');check(0,'insert','mpSeat')
 check(0,'ready','mpBolt')
 for(const [,cue] of butterflyContacts){
  check(2,cue,cue)
  assert.equal(fired.at(-1).playbackRate.value,1.05)
 }
 check(0,'shot','mpShot');check(0,'shot','mpShot')
 check(3,'uzo','uzoShot')
 ac.currentTime+=gear[3].delay
 check(3,'uzo','uzoShot')
 assert(s.cues.uzoShot.duration>gear[3].delay&&s.cues.uzoShot.duration<3*gear[3].delay)
 check(1,'pistol','gxShot');check(4,'showgun','sgShot')
 check(4,'pumpCycle','pumpCycle')
 assert(fired.slice(-7).every(x=>!x.cancelled))
 check(4,'open')
 assert(!s.cues.shellStart&&!fired.at(-1).cancelled)
 check(4,'shellFeed','shell');check(4,'insert');check(4,'ready')
 check(4,'aimIn','aimIn');check(4,'aimOut','aimOut')
 assert(fired.at(-2).cancelled&&!fired.at(-3).cancelled)
 check(1,'gxLift','gxLift');assert(fired.at(-2).cancelled)
 assert(s.cues.gxShot.duration>1&&s.cues.sgShot.duration>.7&&s.cues.sgShot.duration<1)
 for(const [hz,n] of [...Object.values(weaponPCM),...movementPCM,...Object.values(cuePCM)])
  assert([44100,48000].includes(hz)&&[1,2].includes(n))
 const [hz,n,data]=weaponPCM.mpLift,pcm=new Int16Array(decodeAsset(data))
 for(const [lo,hi,peak] of [[0,.25,.166],[.25,.4,.34],[.4,.6,.49]]){
  let loud=0,at=0
  for(let i=Math.floor(lo*hz*n);i<hi*hz*n;i++)if(abs(pcm[i])>loud){loud=abs(pcm[i]);at=i/(hz*n)}
  assert(loud>750&&abs(peak-at)<.022)
 }
 check(2,'swipe','Knife_Swing')
 const voice=fired.at(-1)
 assert(voice.buffer.duration>.25&&voice.buffer.duration<gear[2].delay)
 assert(s.weapon('swipe',2))
 assert(!voice.cancelled&&fired.at(-1).playbackRate.value===1)
 assert(!s.cues.butterflyCatch&&!s.cues.butterflyTurn)
 console.log('PASS recorded shots, draw, magazine, bolt and butterfly sample routing')
})

// Test actual PCM sample order, rate preservation and pulse gain.
require('./core.cjs')(()=>{
 const ac={currentTime:0,createBuffer:(n,l,r)=>{
  const data=Array.from({length:n},()=>new Float32Array(l))
  return {duration:l/r,getChannelData:i=>data[i]}
 }}
 const buf=decodePCM(ac,[48000,2,'AIAAQAAA/38='])
 assert.equal(buf.duration,2/48000)
 assert.deepEqual(Array.from(buf.getChannelData(0)),[-1,0])
 assert.deepEqual(Array.from(buf.getChannelData(1)),[.5,32767/32768])
 const s=Object.create(SceneAudio.prototype)
 s.ac=ac;s.cues={heart:buf}
 let level
 s.voice=()=>({src:{start(){}},gain:{cancelAndHoldAtTime(){},linearRampToValueAtTime(v,t){level=[v,t]}}})
 s.heartbeat(true);assert.deepEqual(level,[1.5,1])
 console.log('PASS native stereo decoding and 1.5x heartbeat')
})
