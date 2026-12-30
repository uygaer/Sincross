const $=id=>document.getElementById(id)
function read(key,fallback){
 try{
  const saved=JSON.parse(localStorage.getItem('sincross.09.'+key))
  if(saved!=null)return saved
  if(key!=='options')return fallback
  const preview=JSON.parse(localStorage.getItem('sincross.08preview.options'))
  if(preview)return preview
  const v7=JSON.parse(localStorage.getItem('sincross.07.options'))
  if(v7)return v7
  const v6=JSON.parse(localStorage.getItem('sincross.06.options'))
  if(v6)return v6
  const v5=localStorage.getItem('cw.05.'+key)
  const legacy=v5??localStorage.getItem('cw.04.'+key)??localStorage.getItem('cw.03.'+key)
  const previous=JSON.parse(legacy??localStorage.getItem('cw.02.'+key))
  if(key==='options'&&previous){
   if(v5==null&&previous.sens===1.25)previous.sens=defaults.sens
   const k=previous.keys
   if(k&&k.KeyV&&k.KeyF){
    // Preserve customized controls and migrate the untouched pair to F/V.
    if(k.KeyF!=='KeyF'||k.KeyV!=='KeyV'){
     const fps=k.KeyF
     k.KeyF=k.KeyV;k.KeyV=fps
    }
   }
  }
  return previous??fallback
 }catch{return fallback}
}
function save(key,value){
 try{localStorage.setItem('sincross.09.'+key,JSON.stringify(value))}catch{}
}
// Keep known settings and key bindings when loading older profiles.
const options={...defaults}
const sightColors=['#55fff1','#67ff64','#ffffff','#ffe52a','#ffffff','#e999ff','#88ff30','#ff614e']
function sightPreset(i){
 return {reticle:i,sightColor:sightColors[i],sightWidth:[1.5,2.25,1.5,2,1.5,1.5,1,2][i],
  sightGap:[3,0,3,3.5,7,7,3,0][i],sightAlpha:255,sightOutline:true,sightDot:i===1||i===4}
}
const savedOptions=read('options',{})
// New names take priority when an older profile contains both keys.
for(const [legacy,current] of [['deltaForce','combatGloves'],['deltaAccent','combatAccent']]){
 if(Object.hasOwn(savedOptions,legacy)&&!Object.hasOwn(savedOptions,current))options[current]=savedOptions[legacy]
}
for(const [key,value] of Object.entries(savedOptions)){
 if(key==='keys'||Object.hasOwn(defaults,key))options[key]=value
}
if(!Number.isInteger(options.reticle)||!sightColors[options.reticle])options.reticle=defaults.reticle
const presetFallback=sightPreset(options.reticle)
for(const key of Object.keys(presetFallback)){
 if(!Object.hasOwn(savedOptions,key)||typeof options[key]!==typeof presetFallback[key])options[key]=presetFallback[key]
}
if(!/^#[a-f0-9]{6}$/i.test(options.sightColor))options.sightColor=presetFallback.sightColor
for(const [key,lo,hi] of [['sightScale',25,200],['sightWidth',.5,5],['sightGap',0,12],['sightAlpha',0,255]]){
 options[key]=Number.isFinite(options[key])?clamp(options[key],lo,hi):defaults[key]
}
options.motionBlur=options.motionBlur===true
options.karambit=options.karambit===true
options.combatGloves=options.combatGloves===true
if(![0,1,2].includes(options.combatAccent))options.combatAccent=defaults.combatAccent
options.blurAmount=Number.isFinite(options.blurAmount)?clamp(Math.round(options.blurAmount),0,100):defaults.blurAmount
normalizeWheel(options)
options.bots=Number.isFinite(options.bots)?clamp(Math.round(options.bots),0,maxBots):defaults.bots
options.duration=validDuration(options.duration)
// A custom T binding from a previous build keeps its original action.
if(options.keys&&!options.keys.KeyT&&Object.values(options.keys).includes('KeyT')){
 const used=new Set(Object.values(options.keys))
 options.keys.KeyT=[...'TGHBJNMUYIKLOPZXCVASDFQWER'].map(c=>'Key'+c).find(k=>!used.has(k))
}
options.keys=restoreKeys(options.keys)
// Map selection lasts for the current session. Start each new one on Aretias.
options.arena=defaults.arena
// Keep legacy IDs 1 and 2 for stored profiles and personal records.
options.difficulty=botLevel(options.difficulty)
const audio=new AudioBus(),game=new Match(options,(...args)=>audio.play(...args))
const world=$('world'),hud=$('hud'),ui=hud.getContext('2d')
let state='home',mode='survival',panel=false,fps=0,frameMs=0
function resize(){
 const dpr=min(devicePixelRatio||1,2)
 // Reassigning even an unchanged dimension clears the backing store.
 const w=Math.round(innerWidth*dpr*options.scale/100),h=Math.round(innerHeight*dpr*options.scale/100)
 const hw=Math.round(innerWidth*dpr),hh=Math.round(innerHeight*dpr)
 if(world.width!==w)world.width=w
 if(world.height!==h)world.height=h
 if(hud.width!==hw)hud.width=hw
 if(hud.height!==hh)hud.height=hh
}
let critical=false
function healthFeedback(){
 const p=game.p
 const live=state==='play'&&!game.finished&&!p.down&&p.hp>0
 const low=live&&p.hp<=20
 if(low===critical)return
 critical=low
 $('criticalEdge').classList.toggle('low',low)
 audio.scene?.heartbeat(low)
}
function show(next){
 draw?.resetMotion()
 state=next
 const eliminated=next==='end'&&game.survival&&!!game.death
 $('shade').classList.toggle('eliminated',eliminated)
 $('shade').classList.toggle('completed',next==='end'&&!panel&&!eliminated)
 if(next==='play'&&hud.style)hud.style.opacity='1'
 healthFeedback();audio.location()
 $('front').hidden=next!=='home'||panel
 $('shade').hidden=!panel&&(next==='home'||next==='play')
 $('settings').hidden=!panel
 $('break').hidden=panel
 hud.hidden=next!=='play'
 if(next!=='play'){
  if(!eliminated)audio.feet?.reset()
  playKeyboard.stop();game.release()
 }
 else playKeyboard.sync()
 if(next==='home')selectMode(mode)
}
const upper=s=>s.toLocaleUpperCase(locale==='en'?'en-US':'tr-TR')
const fmtTime=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')+'.'+String(Math.floor(t*100)%100).padStart(2,'0')
function recordKey(level,infinite,count,seconds=options.duration){
 const base=['110',mode,options.arena]
 if(mode==='blitz'||mode==='survival')base.push(level)
 if(mode==='blitz')base.push(count,seconds)
 if(mode!=='parkour')base.push(+(mode==='warmup'&&infinite))
 return base.join('.')
}
function mapPanel(){
 const map=arenas[options.arena]
 document.title='Sincross 1.3 · '+map.name
 const title=upper(map.name)
 $('where').textContent=$('mapFooter').textContent=$('mapName').textContent=title
 $('mapCount').textContent='ARENA   '+(options.arena+1)+' / '+arenas.length
 $('zone').textContent=uiText(map.zone)
 const [w,d]=map.size
 $('plan').setAttribute?.('viewBox',[-w-1,-d-1,2*w+2,2*d+2].join(' '))
 const plan=map.walls.map(([x,z,w,d,h,,cut])=>{
  const points=footprint(w,d,cut).map(([a,b])=>(a+x)+','+(b+z)).join(' ')
  return '<polygon points="'+points+'" fill="'+(h>2?'#90acbe':'#456174')+'"/>'
 })
 // Gold denotes a second level. Dashed lines mark the open archways.
 for(const [x,z,w,d,,,,kind] of map.spans){
  if(kind==='gantry'||kind==='terrace')plan.push(`<rect x="${x-w/2}" y="${z-d/2}" width="${w}" height="${d}" fill="#ffc25b" fill-opacity=".78"/>`)
 }
 for(const f of map.flights)for(const [x,z,w,d] of f.treads)
  plan.push(`<rect x="${x-w/2}" y="${z-d/2}" width="${w}" height="${d}" fill="#ffc25b" stroke="#233449" stroke-width=".09"/>`)
 if(!map.day)for(const [x,z] of arcades)
  plan.push(`<path d="M${x-1.2} ${z}h2.4" stroke="#ffc25b" stroke-width=".5" stroke-dasharray=".45 .16"/>`)
 if(mode==='parkour'){
  for(const lap of [0,1]){
   const line=courseFor(map).filter(g=>g.lap===lap).map(g=>g.x+','+g.z).join(' ')
   const color=lap?'#58ffe4':'#ff8445'
   plan.push('<polyline points="0,11 '+line+'" fill="none" stroke="'+color+'" stroke-width=".52"/>')
  }
 }
 plan.push('<path d="M0 9L1.35 12.6 0 12 -1.35 12.6Z" fill="#ff7235"/>')
 $('plan').innerHTML=plan.join('')
}
function selectMode(id){
 if(mode!==id)$('howTo').open=false
 mode=id
 $('botPicker').hidden=id!=='blitz'&&id!=='warmup'
 $('botCount').textContent=copy.bots(options.bots)
 $('botLess').disabled=options.bots===0
 $('botMore').disabled=options.bots===maxBots
 const names=(...ids)=>ids.map(id=>keyName(options.keys[id])).join(' ')
 $('moveHint').textContent=names('KeyW','KeyA','KeyS','KeyD')
 $('peekHint').textContent=names('KeyQ','KeyE')
 $('slotsHint').textContent=names('Digit1','Digit2','Digit3','Digit4','Digit5')
 $('sprintHint').textContent=names('ShiftLeft')
 $('slideHint').textContent=names('KeyC')
 $('duckHint').textContent=names('ControlLeft')
 for(const seconds of roundChoices){
  const choice=$('time'+seconds),selected=options.duration===seconds
  choice.classList.toggle('chosen',selected)
  choice.setAttribute?.('aria-pressed',String(selected))
 }
 for(const key of Object.keys(modeNames)){
  $(key).classList.toggle('active',key===mode)
  $(key).setAttribute?.('aria-pressed',String(key===mode))
 }
 mapPanel()
 const map=arenas[options.arena]
 const title=copy.warmup(map.name,options.arena)
 const info={
  blitz:['',copy.assault(options.duration),'2,8 saniye içinde bir bot daha öldürerek seriyi sürdür. Her üçlü seride +100, son 10 saniyede öldürme başına +50 puan kazan.'],
  warmup:['SERBEST',title,'Süre sınırı olmadan atış ve hareket çalış. Botlar ateş etmez. Tek başına çalışmak için bot sayısını sıfırla.'],
  reflex:['3 × 8 HEDEF','Hız, takip ve tek atış','Önce sabit, sonra hareketli hedefleri vur. Son sette hedef başına tek atışın var. Hızlı ve merkezden vurmak ek puan kazandırır.'],
  survival:[copy.stages(waveCount),copy.survival(waveCount),copy.healing(survivalHeal,waveHeal)],
  parkour:[copy.gates(courseFor(map).length),'İki tur, iki farklı rota',copy.route(names('KeyR'))]
 }[id]
 $('times').hidden=id!=='blitz'
 $('modeTag').textContent=uiText(modeNames[id])
 $('ruleTag').textContent=uiText(info[0])
 $('modeLead').textContent=uiText(info[1])
 $('modeDetail').textContent=uiText(info[2])
 if(!options.bots&&(id==='blitz'||id==='warmup')){
  $('modeLead').textContent=id==='blitz'?uiText('Arena boş.'):info[1]
  $('modeDetail').textContent=id==='blitz'?uiText('Puan toplamak için ana menüden bot ekle.'):copy.solo(names('KeyT'))
 }
 const best=read(recordKey(options.difficulty,options.unlimited,options.bots),0)
 const level=options.difficulty===1?'NORMAL':'REKABETÇİ'
 const tag=id==='blitz'||id==='survival'?uiText(level):''
 const line=id==='warmup'?uiText('SINIRSIZ'):uiText('REKOR')+'   /   '+(best?(id==='parkour'?fmtTime(best):best):'—')
 $('record').textContent=[line,tag,options.unlimited&&id==='warmup'?uiText('∞ MERMİ'):''].filter(Boolean).join('    ·    ')
}
const rate=(n,d)=>d?copy.percent(Math.round(n*100/d)):'—'
function pauseGuide(){return uiText(pauseMessage())}
function pauseMessage(){
 if(game.countdown)return 'Geri sayımda hareket edebilir ve silah değiştirebilirsin. Maç BAŞLA yazısıyla başlar.'
 if(game.mode==='blitz'){
  if(!game.bots.length)return 'Puan toplamak için ana menüden bot ekle.'
  if(game.duration-game.time<=10)return 'Son 10 saniye! Her öldürme fazladan 50 puan kazandırır.'
  return 'Seriyi 2,8 saniye içinde sürdür. Her üçüncü öldürmede +100 puan.'
 }
 if(game.survival)return game.nextWave?copy.waveClear(waveHeal):
  copy.left(game.bots.filter(b=>!b.wait).length,survivalHeal)
 if(game.race)return copy.lap(game.route[game.splits.length].lap+1,keyName(options.keys.KeyR))
 if(game.practice)return ['Süre dolmadan sabit hedefi vur.','Hareketli hedefi takip et ve ilk atışta vur.','Hedef başına tek atışın var. Merkeze isabet +50 puan.'][stageOf(game)]
 return 'Süre sınırı yok. Botlar karşılık vermez.'
}
function summary(end=false){
 if(game.finished&&(!end||game.death&&game.death.age<game.death.duration))return
 game.release()
 renderSummary(end)
 show(end?'end':'pause')
 if(document.pointerLockElement)document.exitPointerLock()
}
function renderSummary(end){
 const won=!!(end&&game.survival&&game.cleared)
 $('break').classList.toggle('victory',won)
 $('victoryBadge').hidden=!won
 if(won)$('victorySteps').innerHTML='<i></i>'.repeat(waveCount)
 const s=game.stats,acc=rate(s.hits,s.shots)
 const hits=game.results.filter(x=>x!==null)
 const avg=hits.length?hits.reduce((sum,x)=>sum+x,0)/hits.length:0
 const score=['PUAN',s.score],accuracy=['İSABET',acc],combo=['En iyi seri',s.peak]
 const kills=['ÖLDÜRME',s.kills],heads=['Kafadan öldürme',rate(s.heads,s.kills)]
 const wave=['AŞAMA',(game.wave||'—')+' / '+waveCount]
 const reaction=['ORT. TEPKİ',hits.length?Math.round(avg)+' ms':'—']
 const core=game.race?[
  ['SÜRE',fmtTime(game.elapsed)],['HALKA',game.splits.length+' / '+game.route.length],['ZİRVE HIZ',s.top.toFixed(1)+' m/s']
 ]:game.practice?[score,reaction,accuracy]:game.survival?[wave,kills,end?score:['CAN',Math.ceil(game.p.hp)]]:[score,kills,accuracy]
 const rows=game.race?[
  ['Zıplama',s.jumps],['Tırmanış',s.vaults],['Ardışık hop',s.hops],['En uzun seri',game.bestFlow],
  ['Geri dönüş',game.recalls],['İlk tur',game.splits[arenas[game.map].route.length]?fmtTime(game.splits[arenas[game.map].route.length]):'—']
 ]:game.practice?[
  ['Vurulan hedef',hits.length+' / '+game.trials],['En hızlı tepki',hits.length?min(...hits)+' ms':'—'],
  ['İlk atışta isabet',rate(s.first,game.trials)],['Merkez',s.centers],['Kaçan hedef',game.trials-hits.length],combo
 ]:[
  heads,combo,['Hareketli isabet',rate(s.movingHits,s.moving)],['Sabit isabet',rate(s.hits-s.movingHits,s.shots-s.moving)],
  ['Öldürme / dk',game.time?(s.kills*60/game.time).toFixed(1):'—']
 ]
 if(game.mode==='blitz')rows.push(['Ölüm',s.deaths],['Bonus puan',s.bonus])
 if(game.survival)rows.unshift(accuracy,end?['Kalan can',max(0,Math.ceil(game.p.hp))]:score)
 $('moreStats').open=false
 for(const [id,values] of [['stats',core],['statRows',rows]]){
  $(id).textContent=''
  for(const [k,v] of values){
   const item=document.createElement('div')
   item.innerHTML='<span>'+uiText(k)+'</span><strong>'+v+'</strong>'
   $(id).append(item)
  }
 }
 $('history').textContent=''
 for(const v of game.results){
  const bar=document.createElement('span')
  bar.className=v===null?'bad':''
  if(bar.style)bar.style.height=(v===null?10:max(18,100*(1-v/1450)))+'%'
  bar.title=v===null?uiText('Kaçtı'):v+' ms'
  $('history').append(bar)
 }
 $('breakMap').textContent=upper(arenas[game.map].name)
 $('mode').textContent=uiText(modeNames[mode])+(game.race?'':'  /  '+fmtTime(game.time))
 $('breakTitle').textContent=uiText(!end?'DURAKLATILDI':game.race?'PARKUR TAMAM':game.survival?(game.cleared?'ARENA BAŞARILI':'ÖLDÜN'):game.practice?'ANTRENMAN BİTTİ':'SÜRE DOLDU')
 if(!end)$('advice').textContent=pauseGuide()
 $('resume').hidden=end
 $('edit').hidden=end
 if(end){
  const key=recordKey(game.level,game.usedUnlimited,game.bots.length,game.duration)
  const best=read(key,0),last=read(key+'.last',null)
  const metric=game.race?game.elapsed:s.score
  const better=!best?metric>0:game.race?metric<best:metric>best
  const delta=last==null?'':'   ·   '+uiText('Önceki tur')+' '+(game.race?fmtTime(last):copy.points(last))
  if(!game.changedCount){
   if(better){
    save(key,metric)
    if(game.race)save(key+'.splits',game.splits)
   }
   save(key+'.last',metric)
   const value=better?metric:best
   $('advice').textContent=(better?uiText('Yeni rekor!')+'  ':uiText('Kişisel rekor')+'  ·  ')+(game.race?fmtTime(value):copy.points(value))+delta
  }else $('advice').textContent=uiText('Tur içinde bot sayısı değişti. Bu tur rekorlara eklenmedi.')
  if(!game.survival)audio.play('end')
 }
}
const fields=[
 ['sens','Hassasiyet',.05,5,.01],
 ['zoom','ADS çarpanı',.25,1.5,.01],
 ['fov','Yatay FOV',85,120,1],
 ['volume','Ana ses (%)',0,100,1],
 ['effects','Ses efektleri (%)',0,100,1],
 ['ambience','Ortam sesi (%)',0,100,1],
 ['scale','Çözünürlük (%)',50,125,5]
]
function setSkins(current){
 $('handModel').selectedIndex=current.combatGloves?0:1
 $('knifeModel').selectedIndex=current.karambit?1:0

 $('combatAccent').selectedIndex=current.combatAccent
}
function settings(current){
 $('modelCredits').open=false
 stagedKeys={...factoryKeys,...current.keys}
 $('peekMode').selectedIndex=+current.togglePeek
 setWheel(current)
 switchPanel('general')
 setSkins(current)
 setSight(current)
 setGeneral(current)
 panel=true;show(state)
}
function refreshBlur(){
 const slider=$('blurAmount')
 slider.disabled=!$('motionBlur').checked
 $('blurValue').textContent=copy.percent(slider.value)
}
function setGeneral(current){
 $('motionBlur').checked=current.motionBlur
 $('blurAmount').value=current.blurAmount
 refreshBlur()
 $('sliders').textContent=''
 for(const [key,source,lo,hi,step] of fields){
  const title=uiText(source)
  const row=document.createElement('label')
  row.innerHTML=title+'<input type="range" aria-label="'+title+'"><input type="number" aria-label="'+copy.value(title)+'" id="'+key+'">'
  const [slider,number]=row.querySelectorAll('input')
  for(const input of [slider,number])Object.assign(input,{min:lo,max:hi,step,value:current[key]})
  slider.oninput=()=>number.value=slider.value
  number.oninput=()=>slider.value=number.value
  number.onchange=()=>number.value=clamp(+number.value,lo,hi)
  $('sliders').append(row)
 }
 $('difficulty').selectedIndex=(state==='pause'?game.level:current.difficulty)-1
 $('difficulty').disabled=state==='pause'
 $('fps').checked=current.fps
 $('autoFull').checked=!!current.autoFull
 const practice=(state==='pause'?game.mode:mode)==='warmup'
 for(const key of ['unlimited','stationary']){
  $(key).disabled=!practice
  $(key).checked=practice&&!!current[key]
 }
}
function drawHud(){
 const p=game.p,s=game.stats,c=ui,W=hud.width,H=hud.height,D=min(W/1440,H/810)
 const w=W/D,h=H/D,x=w/2,y=h/2
 const white='#fff',hot='#ff7437',blue='#56fff0',navy='rgba(6,21,36,.68)',caption='#d2e3ed'
 c.setTransform(D,0,0,D,0,0);c.clearRect(0,0,w,h)
 function label(str,x,y,size=22,col=white,align='left',italic=false,maxWidth=4096){
  c.font=(italic?'italic ':'')+'700 '+size+'px Barlow, sans-serif'
  c.textAlign=align;c.fillStyle=col;c.fillText(str,x,y,maxWidth)
 }
 function rect(x,y,a,b,col){c.fillStyle=col;c.fillRect(x,y,a,b)}
 function stroke(ax,ay,bx,by,col,l){
  c.beginPath();c.moveTo(ax,ay);c.lineTo(bx,by);c.lineWidth=l;c.strokeStyle=col;c.stroke()
 }
 // Mirrored, chamfered corners match the health and ammunition panels.
 function plate(left,top,width,height,cutL=0,cutR=0,fill=navy){
  const right=left+width,bottom=top+height
  c.beginPath();c.moveTo(left,top);c.lineTo(right,top)
  c.lineTo(right,bottom-cutR);c.lineTo(right-cutR,bottom)
  c.lineTo(left+cutL,bottom);c.lineTo(left,bottom-cutL);c.closePath()
  c.fillStyle=fill;c.fill()
 }
 // Center the visible glyphs, including italic overhang and accents.
 function introText(text,size){
  c.font='italic 700 '+size+'px Barlow, sans-serif'
  c.textAlign='left';c.textBaseline='alphabetic';c.fillStyle=white
  const m=c.measureText(text)
  const dx=(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2
  const dy=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2
  c.fillText(text,dx,dy)
 }
 const introY=h*.15
 if(game.countdown){
  const left=game.countdown,num=max(1,Math.ceil(left-1e-9)),age=clamp(num-left)
  const pulse=phase(age,0,.16),out=phase(age,.82,1)
  const scale=.90*(1.09-.09*pulse-.05*out)
  c.save()
  c.translate(x,introY);c.scale(scale,scale)
  c.globalAlpha=.95*phase(left,0,.1)
  c.beginPath();c.arc(0,0,57,0,2*PI);c.fillStyle='#07152591';c.fill()
  c.lineCap='round'
  c.beginPath();c.arc(0,0,53,0,2*PI);c.lineWidth=3;c.strokeStyle='#b8dce635';c.stroke()
  c.beginPath();c.arc(0,0,53,-PI/2,-PI/2+2*PI*left/3);c.strokeStyle=hot;c.stroke()
  c.globalAlpha=(.26+.74*pulse)*(1-out)
  introText(String(num),68)
  c.restore()
  return
 }
 if(p.hurt>0){
  const fade=c.createRadialGradient(x,y,h*.21,x,y,h*.72)
  fade.addColorStop(0,'#fa360000');fade.addColorStop(1,'#ef2704')
  c.globalAlpha=p.hurt*1.9;rect(0,0,w,h,fade);c.globalAlpha=1
  c.save();c.translate(x,y);c.rotate(p.yaw-p.attacker)
  c.beginPath();c.arc(0,0,114,-1.9,-1.24);c.strokeStyle='#ff4b20';c.lineWidth=7;c.stroke();c.restore()
 }
 if(p.down){
  const fall=game.death
  const age=fall?.age||0
  const impact=fall?sin(PI*phase(age,fall.hit-.045,fall.hit+.19)):0
  const shade=c.createRadialGradient(x,y,h*.15,x,y,h*.85)
  shade.addColorStop(0,'rgba(7,16,30,0)')
  shade.addColorStop(1,'rgba(9,16,30,.78)')
  c.globalAlpha=phase(age,0,.28)
  rect(0,0,w,h,shade)
  if(impact>0){c.globalAlpha=.17*impact;rect(0,0,w,h,'#101623')}
  if(fall?.flag){
   const enter=phase(age,0,.16),top=h*.26+14*(1-enter)
   c.globalAlpha=enter*(1-(game.finished?phase(age,1.34,1.72):phase(age,1.65,2.18)))
   plate(x-229,top,458,61,12,12,'rgba(7,17,30,.87)')
   rect(x-132,top,264,3,hot)
   label(uiText('SIKTIĞIN YERE DİKKAT ET'),x,top+41,32,white,'center',true,426)
  }
  if(!game.finished){
   c.globalAlpha=phase(age,.36,.65)
   label(uiText('YENİDEN DOĞUYORSUN'),x,h-109,25,white,'center',true)
   rect(x-92,h-89,184,4,navy)
   rect(x-92,h-89,184*p.down/respawnDelay,4,hot)
  }
  c.globalAlpha=1
  return
 }
 // Competition HUD: fixed shapes so score and time do not move the center.
 const clock=game.mode==='blitz'?Math.ceil(max(0,game.duration-game.time)):0
 const starting=game.roundIntro&&game.time<.64
 // Keep live cues in the vacant scoreboard area while BAŞLA fades.
 const cueY=starting?-56:0
 if(starting){
  const t=game.time,enter=phase(t,0,.12),fade=phase(t,.28,.64)
  const scale=1.5*(1.06-.06*enter-.035*fade)
  c.save()
  c.translate(x,introY);c.scale(scale,scale)
  c.globalAlpha=(.72+.28*enter)*(1-fade)
  c.beginPath();c.roundRect(-60,-22,120,44,22)
  c.fillStyle='#07152599';c.fill()
  rect(-18,19,36,3,hot)
  introText(uiText('BAŞLA'),29)
  c.restore()
 }else{
  // The three translucent backgrounds share a baseline without overdraw.
  plate(x-180,24,116,46,10,0)
  plate(x+64,24,116,46,0,10)
  plate(x-61,24,122,52,6,6,'rgba(5,18,32,.76)')
  rect(x-55,73,110,3,hot)
  const timer=game.mode==='warmup'?'∞':Math.floor(clock/60)+':'+String(clock%60).padStart(2,'0')
  const top=game.race?fmtTime(game.elapsed):game.survival?uiText('AŞAMA')+' '+game.wave+'/'+waveCount:game.practice?game.trials+' / '+game.rounds:timer
  label(top,x,game.survival?57:59,game.survival?24:game.race?25:30,clock>0&&clock<11?hot:white,'center',false,110)
  label(game.race?uiText('HALKA'):uiText('PUAN'),x-168,52,15,caption,'left',false,49)
  label(game.race?game.splits.length+'/'+game.route.length:s.score,x-75,56,game.race?21:26,white,'right',true,game.race?41:53)
  const metric=game.race?'m/s':game.practice?copy.hits:game.survival?uiText('KALAN'):uiText('ÖLDÜRME')
  const value=game.race?hypot(p.vx,p.vz).toFixed(1):game.practice?s.hits:game.survival?game.bots.reduce((n,b)=>n+!b.wait,0):s.kills
  label(metric,x+75,52,15,caption,'left',false,54)
  label(value,x+168,56,game.race?23:26,white,'right',true,game.race?48:36)
 }
 const ribbon=text=>{
  plate(x-136,84+cueY,272,30,7,7)
  label(text,x,105+cueY,18,blue,'center',false,252)
 }
 if(game.practice){
  const stage=stageOf(game),a=game.target
  const cue=game.blocked?uiText('AÇIK ALANA BAK'):p.reload?(p.slot===4?uiText('FİŞEK'):uiText('ŞARJÖR')):uiText(stages[stage])+'   ·   '+(stage+1)+' / 3     |     '+copy.streak+'  '+s.chain
  ribbon(cue)
  if(a)rect(x-55,73+cueY,110*clamp(1-(game.time-a.born)/a.limit),4,blue)
  for(let i=0;i<8;i++){
   const k=stage*8+i
   rect(x-135+34*i,116+cueY,32,4,k<game.trials?(game.results[k]===null?hot:blue):k===game.trials?white:navy)
  }
  if(!a&&!game.kill&&!game.blocked&&!p.reload&&game.trials%8===0)
   label([uiText('HIZLI VUR'),uiText('HAREKETİ TAKİP ET'),uiText('HEDEF BAŞINA TEK ATIŞ')][stage],x,y-86,23,white,'center',true)
 }
 if(game.race&&!game.finished){
  const i=game.splits.length,goal=game.route[i],next=game.route[i+1],last=game.route[i-1]
  const distance=gap(goal,p),rise=goal.y-(p.ground?p.y:p.launchY)
  const since=game.time-game.gateFlash+.56
  const boost=last&&last.wall>=0&&game.flowUntil>game.time&&game.launched!==i&&p.ground&&abs(last.y-p.y)<.05
  const climb=keyName(options.keys.KeyT),jump=keyName(options.keys.Space)
  const cue=boost?(hypot(p.vx,p.vz)<5.8?uiText('HIZLAN')+'   '+keyName(options.keys.ShiftLeft):uiText('SIÇRA')+'   '+jump):rise>2.16?uiText('ZIPLA')+' + '+climb:rise>tuckedRise?uiText('TIRMAN')+'   '+climb:rise>freeRise?uiText('ZIPLA')+' + '+keyName(options.keys.ControlLeft):rise>.4?uiText('ZIPLA'):uiText('HALKAYA İN')
  if(game.runStart===null)ribbon(uiText('ZIPLA BEBEĞİM - SÜRE BAŞLASIN'))
  else if(i&&since<.48){
   const split=game.bestSplits?.[i-1],time=game.splits[i-1],delta=time-split
   ribbon(uiText('HALKA')+' '+i+'   /   '+fmtTime(time)+(split?'   '+(delta>0?'+':'')+delta.toFixed(2)+copy.seconds:''))
  }else ribbon(cue+'    ·    '+distance.toFixed(1)+' m')
  const dir=(goal,col,r,size)=>{
   const dx=goal.x-p.x,dz=goal.z-p.z
   const angle=atan2(dx*cos(p.yaw)-dz*sin(p.yaw),-dx*sin(p.yaw)-dz*cos(p.yaw))
   c.save();c.translate(x,y);c.rotate(angle)
   for(const side of [-1,1]){
    stroke(side*size,-r,0,-r-size,'#102638',6)
    stroke(side*size,-r,0,-r-size,col,3)
   }
   c.restore()
  }
  if(next)dir(next,blue,137,6)
  dir(goal,hot,113,10)
  plate(w-242,24,200,78,10,0)
  rect(w-45,24,3,78,blue)
  label(uiText('TUR')+'   '+(goal.lap+1)+' / 2',w-230,48,18,white)
  label(copy.streak+'  ×'+(game.time<game.flowUntil?game.flow:0),w-54,48,18,blue,'right')
  const left=game.flowUntil-game.time
  rect(w-230,58,176,4,'#466177')
  if(left>0)rect(w-230,58,176*clamp(left/(1.18+gap(goal,last)/6.45)),4,blue)
  label(!i?uiText('TURUNCU HALKAYA GİT'):p.slot===2?keyName(options.keys.KeyR)+'   '+uiText('SON HALKAYA DÖN'):uiText('BIÇAĞA GEÇ')+'   '+keyName(options.keys.Digit3),w-230,87,16,'#ddecf4','left',false,175)
  for(let j=0;j<game.route.length;j++){
   const spacing=330/game.route.length
   rect(x-165+j*spacing,122+cueY,spacing-2,4,j<i?blue:j===i?hot:navy)
  }
 }
 if(game.nextWave)ribbon(uiText('SONRAKİ AŞAMA')+'   /   '+(game.nextWave-game.time).toFixed(1)+copy.seconds)
 if(game.mode==='blitz'&&game.bots.length){
  const final=clock<=10,chain=game.chain?s.chain:0
  if(final||chain){
   const width=final?264:153
   plate(x-width/2,87+cueY,width,27,5,5)
   label(copy.streak+'  ×'+chain,x-width/2+9,106+cueY,17,white)
   const fill=chain?(chain-1)%3+1:0
   for(let i=0;i<3;i++)rect(x-width/2+87+i*19,97+cueY,15,7,i<fill?blue:'#425669')
   if(final)label(uiText('ÖLDÜRME +50'),x+width/2-9,106+cueY,17,hot,'right')
   if(chain)rect(x-width/2,114+cueY,width*game.chain/chainWindow,3,blue)
  }
 }else if(game.chain&&!game.race&&!game.nextWave){
  rect(x-55,79,110*game.chain/chainWindow,3,blue)
  if(s.chain>1){
   plate(x-57,88,114,26,5,5)
   label(copy.streak+'   ×'+s.chain,x,108,19,blue,'center',true)
  }
 }
 // Clip the inside corners, keeping both readouts on the same baseline.
 function panel(x,width,side,accent){
  const y=h-100,edge=x+(side>0?width:0)
  c.beginPath();c.moveTo(edge-side*14,y);c.lineTo(edge,y+14)
  c.lineTo(edge,y+70);c.lineTo(edge-side*width,y+70)
  c.lineTo(edge-side*width,y);c.closePath()
  c.fillStyle='rgba(6,21,36,.72)';c.fill()
  c.strokeStyle='rgba(182,230,243,.17)';c.lineWidth=1;c.stroke()
  rect(edge-side*width,y,side*4,70,accent)
 }
 function meter(x,width,count,fraction,color){
  const step=(width+2)/count
  rect(x,h-43,width,5,'#324758')
  for(let i=0;i<count;i++){
   const amount=clamp(fraction*count-i)
   if(amount)rect(x+i*step,h-43,(step-2)*amount,5,color)
  }
 }
 const health=p.hp<31?hot:blue
 panel(42,202,1,health)
 rect(57,h-88,34,34,p.hp<31?'#ff74372b':'#56fff01c')
 rect(64,h-74,20,6,health);rect(71,h-81,6,20,health)
 label(Math.ceil(p.hp),101,h-54,45,p.hp<31?hot:white,'left',true,69)
 label(p.guard?uiText('KORUMA'):uiText('CAN'),231,h-60,17,'#c5dae5','right',false,58)
 meter(56,174,10,p.hp/100,health)
 const item=gear[p.slot],rail=w-284
 panel(rail,242,-1,hot)
 label(p.slot===2?(p.karambit?'KARAMBIT':uiText(item.name)):item.name,rail+16,h-61,p.slot===2?22:28,white,'left',true,p.slot===2?112:104)
 if(item.max&&game.unlimited){
  label('∞',w-61,h-54,46,blue,'right')
  meter(rail+14,214,1,1,blue)
 }else if(item.max){
  label(p.ammo,w-109,h-54,45,p.ammo<5?hot:white,'right',true,53)
  label('/',w-94,h-57,21,'#7994a8','center')
  label('∞',w-61,h-56,29,'#c5dae5','right')
  if(p.reload)meter(rail+14,214,1,1-p.reload/loadTime(p),blue)
  else meter(rail+14,214,item.max,p.ammo/item.max,hot)
 }else{
  const flipLabel=keyName(options.keys.KeyF)+'   '+uiText('İNCELE')
  label(flipLabel,w-60,h-62,17,'#c5dae5','right',false,88)
  meter(rail+14,214,1,1-p.fireCD/butterflySwing,hot)
 }
 if(item.selectable){
  const key=keyName(options.keys.KeyB),bw=max(29,key.length*9+14)
  plate(w-111,h-163,69,26,0,6)
  rect(w-111-bw,h-163,bw,26,hot)
  label(key,w-111-bw*.5,h-145,16,'#09192b','center')
  label(p.semi?uiText('TEKLİ'):uiText('SERİ'),w-77,h-145,17,'#ff965d','center')
 }
 const slots=game.practice?4:5,width=246/slots
 for(let k=0;k<slots;k++){
  const i=game.practice&&k>=2?k+1:k
  const selected=p.slot===i,px=rail+k*width
  rect(px,h-132,width-4,26,selected?'rgba(255,116,55,.87)':navy)
  label(keyName(options.keys['Digit'+(i+1)]),px+(width-4)*.5,h-113,17,selected?'#102030':'#d0e0e8','center',false,width-11)
 }
 if(options.fps){
  // Keep four stable columns even while the timing sample warms up.
  c.save();c.translate(24,25);c.scale(.92,.92);c.translate(-24,-25)
  plate(24,25,338,31,0,8,'rgba(6,21,36,.63)')
  rect(24,25,3,31,blue)
  label((fps||'—')+' FPS',36,46,17,white)
  label((frameMs?frameMs.toFixed(1):'—')+' ms',117,46,16,'#c8dbea')
  label(uiText('%1 LOW')+'  '+(timing.low||'—'),194,46,16,white)
  label(hypot(p.vx,p.vz).toFixed(1)+' m/s',351,46,17,blue,'right')
  for(let i=0;i<3;i++)rect(105+i*78+(i===2?24:0),33,1,15,'#ffffff35')
  c.restore()
 }
 if(game.kill>0){
  c.globalAlpha=min(1,game.kill*4)
  const text=noticeText(game.notice),wd=game.practice?268:game.notice.added?340:212
  plate(x-wd/2,h-150,wd,40,0,9);rect(x-wd/2,h-150,4,40,hot)
  label(text,x,h-123,21,white,'center',true,wd-16);c.globalAlpha=1
 }
 c.save();c.translate(x,y)
 const focal=w/(2*tan((options.fov+3.2*p.boost)*rad/2)*mix(1,.57,p.ads))
 const fixedDot=p.ads>.74&&p.slot!==0
 const radius=options.dynamic&&!fixedDot?spreadRadius(p)*focal:0
 if(!p.mantle)drawSight(c,options.reticle,options.sightScale/100,radius,p.ads>.74,options)
 if(game.hit){
  c.globalAlpha=min(1,game.hit*18)
  c.rotate(PI/4)
  for(let i=0;i<4;i++){
   const b=11+game.hit*41
   stroke(0,b,0,b+10,'#1119',5);stroke(0,b,0,b+10,game.critical?'#ff763b':white,3)
   c.rotate(PI*.5)
  }
 }
 c.restore()
}
const sightRanges=['sightScale','sightWidth','sightGap','sightAlpha']
const sightFlags=['sightDot','sightOutline','dynamic']
const swatches=['#55fff1','#67ff64','#ffffff','#ffe52a','#ff614e','#e999ff','#4fa8ff','#111820']
function wireSight(){
 for(const id of [...sightRanges,...sightFlags,'sightColor'])$(id).oninput=previewSight
 $('reticle').oninput=()=>{
  const i=$('reticle').selectedIndex
  setSight({...defaults,...sightPreset(i),sightScale:+$('sightScale').value,dynamic:$('dynamic').checked})
  previewSight()
 }
 swatches.forEach((color,i)=>$('swatch'+i).onclick=()=>{
  $('sightColor').value=color;previewSight()
 })
}
function setSight(current){
 $('reticle').selectedIndex=current.reticle
 for(const id of sightFlags)$(id).checked=current[id]
 for(const id of [...sightRanges,'sightColor'])$(id).value=current[id]
}
function readSight(){
 const data={reticle:$('reticle').selectedIndex,sightColor:$('sightColor').value}
 for(const id of sightRanges)data[id]=+$(id).value
 for(const id of sightFlags)data[id]=$(id).checked
 return data
}
function previewSight(){
 const data=readSight(),style=data.reticle
 $('scaleText').textContent=copy.percent(data.sightScale)
 for(const id of sightRanges.slice(1))$(id+'Text').textContent=String(data[id])
 $('colorText').textContent=data.sightColor.toUpperCase()
 swatches.forEach((color,i)=>$('swatch'+i).classList.toggle('picked',color===data.sightColor))
 $('sightGap').disabled=$('sightDot').disabled=style===1
 const c=$('sample').getContext('2d')
 c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,800,214)
 for(const x of [200,600]){
  const zoom=min(4,81/(max(1,data.sightScale/100)*(data.sightGap+8)+11))
  c.setTransform(zoom,0,0,zoom,x,91)
  drawSight(c,style,data.sightScale/100,data.dynamic&&x===600?8:0,false,data)
 }
}
function drawSight(c,style,scale,radius,ads,config=sightPreset(style)){
 const color=config.sightColor,edge='#06131fe0'
 // Cross and T arms change length independently of their width and gap.
 const arms=style===0||style===2||style===3||style===6
 const gap=config.sightGap*(arms?1:scale)+radius,width=config.sightWidth*(arms?1:scale)
 const outline=config.sightOutline
 c.save()
 c.globalAlpha=config.sightAlpha/255
 function dot(r){
  c.beginPath();c.arc(0,0,r,0,PI*2);c.fillStyle=color;c.fill()
  if(outline){c.lineWidth=1.2;c.strokeStyle=edge;c.stroke()}
 }
 if(ads||style===1){
  dot((ads?2.65:config.sightWidth)*scale)
  if(radius>3){
   c.globalAlpha*=.65
   c.beginPath()
   for(let i=0;i<4;i++){c.moveTo(0,gap);c.lineTo(0,gap+3);c.rotate(PI/2)}
   c.lineWidth=scale;c.strokeStyle=color;c.stroke()
  }
 }else{
  c.beginPath()
  if(style===4)c.arc(0,0,max(.1,gap),0,PI*2)
  else if(style===7){
   for(const side of [-1,1]){c.moveTo(side*gap,gap);c.lineTo(side*(gap+7*scale),gap+7*scale)}
  }else if(style===5){
   const r=gap+scale
   c.moveTo(0,r);c.lineTo(r,0);c.lineTo(0,-r);c.lineTo(-r,0);c.closePath()
  }else{
   const length=(style===6?5:7)*scale
   for(let i=0;i<4;i++){
    if(style!==3||i!==2){c.moveTo(0,gap);c.lineTo(0,gap+length)}
    c.rotate(PI/2)
   }
  }
  if(outline){c.strokeStyle=edge;c.lineWidth=width+1.65;c.stroke()}
  c.strokeStyle=color;c.lineWidth=width;c.stroke()
  if(config.sightDot)dot(max(.6,width*.78))
 }
 c.restore()
}
