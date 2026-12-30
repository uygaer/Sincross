class AudioBus{
 start(){
  if(!window.AudioContext)return
  if(!this.ac){
   const ac=this.ac=new AudioContext({latencyHint:'interactive'})
   this.master=ac.createGain()
   this.ambient=ac.createGain()
   this.scene=new SceneAudio(ac,this.master,this.ambient)
   this.feet=new Footsteps(ac,this.master)
   const limit=ac.createDynamicsCompressor()
   limit.threshold.value=-5;limit.knee.value=4;limit.ratio.value=4
   limit.attack.value=.004;limit.release.value=.105
   this.master.connect(limit);this.ambient.connect(limit);limit.connect(ac.destination)
   this.levels(true)
   this.noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate)
   const a=this.noise.getChannelData(0)
   for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
  }
  if(this.ac.state!=='running')this.ac.resume().catch(()=>{})
  this.location()
 }
 levels(initial=false){
  if(!this.ac)return
  const set=(node,level)=>{
   if(initial)node.gain.value=level
   else node.gain.setTargetAtTime(level,this.ac.currentTime,.018)
  }
  const volume=clamp(options.volume/100)
  set(this.master,.81*volume*clamp(options.effects/100))
  set(this.ambient,volume*clamp(options.ambience/100))
 }
 location(){
  if(!this.scene)return
  const inArena=state==='play'||(state==='end'&&(game.death||game.outro))
  const room=document.hidden?null:state==='home'?'atmosphere':inArena?arenas[game.map].room:null
  this.scene.room(room)
  if(state!=='play'){this.scene.stopBlade();this.scene.stopMechanical();this.scene.stopAim()}
 }
 play(event,pan=0,levelScale=1,muffled=false){
  if(!this.ac||!options.volume)return
  const ac=this.ac,now=ac.currentTime
  if(event==='menu'||event==='waveClear'){this.scene.cue(event==='menu'?'click':'gold');return}
  if(event==='hurt'&&game.p.hp<=0){this.scene.stopBlade();this.scene.stopMechanical();this.scene.stopAim()}
  if(this.scene.weapon(event,game.p.slot))return
  if(event==='drawKnife'){this.scene.knife(game.p);return}
  if(event==='switch'){this.scene.stopBlade();return}
  if(event==='land'){this.feet.contact=levelScale;return}
  // One spatial bus per event keeps the attack and body in the same place.
  const spatial=pan!==0||muffled||levelScale!==1
  const out=spatial?ac.createGain():this.master
  if(spatial){
   out.gain.value=levelScale
   let node=out
   if(muffled){
    const low=ac.createBiquadFilter()
    low.frequency.value=1360
    node.connect(low);node=low
   }
   if(ac.createStereoPanner){
    const leftRight=ac.createStereoPanner()
    leftRight.pan.value=clamp(pan,-1,1)
    node.connect(leftRight);node=leftRight
   }
   node.connect(this.master)
  }
  const pitch=.94+Math.random()*.12
  const layer=(type,freq,end,duration,level,offset=0)=>{
   const t=now+offset,g=ac.createGain()
   let s,source
   if(type==='noise'){
    source=ac.createBufferSource();source.buffer=this.noise
    s=ac.createBiquadFilter();s.type='lowpass'
    source.connect(s)
   }else{source=s=ac.createOscillator();s.type=type}
   s.frequency.setValueAtTime(freq,t)
   s.frequency.exponentialRampToValueAtTime(end,t+duration*.86)
   g.gain.setValueAtTime(.0001,t)
   g.gain.linearRampToValueAtTime(level,t+.002)
   g.gain.exponentialRampToValueAtTime(.0001,t+duration)
   s.connect(g)
   g.connect(out)
   source.start(t,type==='noise'?Math.random()*.4:0);source.stop(t+duration+.01)
  }
  const tone=(...a)=>layer('sine',...a),noise=(...a)=>layer('noise',...a)
  switch(event){
   case 'ready':noise(3700,680,.048,.26);tone(192,73,.071,.12);noise(2000,390,.047,.14,.034);break
   case 'launch':noise(8000,260,.23,.24);tone(394,111,.114,.12);break
   case 'head':case 'kill':
    tone(920,1260,.103,.31);tone(event==='head'?1740:1370,1320,.231,.26,.047)
    if(event==='head')tone(2440,2470,.23,.17,.075)
    noise(5600,440,.093,.27);break
   case 'hit':noise(8200,2400,.057,.38);tone(1420,820,.083,.24);break
   case 'enemy':noise(5420,360,.179,.49);tone(315*pitch,87,.14,.31);noise(2140,135,.16,.19,.03);break
   case 'bodyFall':noise(485,90,.31,.49);tone(91,37,.255,.25);noise(1620,290,.19,.12,.039);break
   case 'hurt':noise(1250,160,.24,.54);tone(98,43,.221,.43);break
   case 'open':noise(880,230,.134,.13);break
   case 'releaseCell':noise(5400,720,.066,.27);tone(285,128,.041,.10);noise(3200,380,.157,.139,.033);break
   case 'insert':noise(6200,800,.053,.38);tone(210,64,.091,.23);noise(1870,260,.093,.24,.024);break
   case 'grip':noise(425,155,.093,.16);noise(960,410,.065,.095,.044);tone(113,63,.078,.07);break
   case 'bull':tone(1280,1340,.105,.27);tone(2030,2310,.14,.12,.045);break
   case 'miss':noise(520,230,.084,.21);tone(179,111,.12,.12);break
   case 'signal':tone(840,1090,.067,.086);break
   case 'gate':tone(774,810,.134,.19);tone(1120,1240,.147,.17,.052);break
   case 'triple':tone(540,660,.085,.115);tone(810,980,.11,.12,.074);break
   case 'wave':tone(327,380,.23,.2);tone(520,630,.21,.19,.128);break
   case 'ricochet':noise(5900,1790,.062,.15);tone(2300*pitch,1020,.093,.047);break
   case 'end':for(let i=0;i<3;i++)tone(440*1.26**i,440*1.26**i,.54,.22,.13*i);break
   default:tone(614,936,.085,.18);noise(7100,3700,.035,.15)
  }
 }
}
