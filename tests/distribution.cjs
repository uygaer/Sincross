// Boot the actual packed artifact with a small DOM/WebGL harness. This checks
// the WebGL call graph and attributes. Native shader compilation is separate.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const html=require('./source.cjs').artifact()
assert(!/<script src=|<link rel="stylesheet"|YENİLENİYOR|url\(fonts\//i.test(html))
assert(html.includes('UYGAER'))
assert(!html.includes('id="intelligence"')&&html.includes('<option>Normal</option><option>Rekabetçi</option>'))
const ids=new Set([...html.matchAll(/ id="([^"]+)"/g)].map(m=>m[1]))
const events={},controls={},store=new Map()
const noop=()=>{}
const methods=(target)=>new Proxy(target,{get:(obj,key)=>key in obj?obj[key]:noop})
const countLabels=[],fireLabels=[]
const canvas=methods({
 measureText:()=>({actualBoundingBoxLeft:1,actualBoundingBoxRight:29,actualBoundingBoxAscent:47,actualBoundingBoxDescent:1}),
 fillText(t,x,y){
  if(t==='TEKLİ'||t==='SERİ')fireLabels.push(t)
  if(["3","2","1","BAŞLA"].includes(t)&&x===-14&&y===23&&this.globalAlpha>.5){
   assert.equal(this.fillStyle,'#fff')
   countLabels.push(t)
  }
 },createRadialGradient:()=>({addColorStop:noop})
})
const art=__dirname+'/../assets/'
let switchedMaps=0,uploads=0,mips=0,extraMaps=0,extraCount=0
class Image {
 set src(value){
  if(switchedMaps){
   assert(value.startsWith('data:image/')&&value.length>300)
   uploads++;extraCount++;switchedMaps--;this.onload();return
  }
  if(extraMaps&&uploads>=extraMaps){
   assert(value.startsWith('data:image/jpeg;base64,')&&value.length>30000)
   uploads++;extraCount++;if(uploads===extraMaps+2)extraMaps=0;this.onload();return
  }
  const slot=(uploads++-extraCount)%11
  if(slot<3&&value.startsWith('data:image/webp;base64,'))assert(value.length>30000)
  else if(slot===8||slot===9){
   const file=slot===8?'detail.jpg':'logo.webp'
   assert(value.startsWith('data:image/'+(slot===8?'jpeg':'webp')+';base64,'))
   const bytes=Buffer.from(value.split(',')[1],'base64')
   assert.equal(require('node:crypto').createHash('sha256').update(bytes).digest('hex'),{'detail.jpg': '5c0a16afb66d5e40938eceaac09bf951432a17cc979c9b3c1d7fe5bff9d14fe0', 'logo.webp': '7853b119295593178638dca98a57b07607b27e2e442e5d288ee2c10c8ae8103b'}[file])
  }else assert(value.startsWith('data:image/jpeg;base64,')&&value.length>(slot===2?300:20000))
  this.onload()
 }
}
const weaponCounts=new Set([13374,38874,957,9609,7173,4074,122313])
let combatCount,gunOffset,gunCount,armCount=0,bareCount=0
let indexedWeapons=0,indexedHands=0,frames=0,draws=0,sky=0
// Uniforms default to unit zero at link time. Do not let a deferred 2D
// texture alias the shadow sampler on the first draw (WebGL error 1282).
let program
const gl=methods({
 createTexture:()=>({}),
 createProgram:()=>({units:new Map()}),
 useProgram:p=>{program=p},
 getUniformLocation:(p,name)=>({p,name}),
 uniform1i:({p,name},value)=>p.units.set(name,value),
 generateMipmap:()=>mips++,
 FRAMEBUFFER_COMPLETE:1,checkFramebufferStatus:()=>1,getProgramParameter:()=>true,getShaderParameter:()=>true,
 drawArrays:(_,first,n)=>{
  const {units}=program
  if(units.has('gloveColor')&&!program.checked){
   const depth=units.get('depthMap')??0
   for(const name of ['karTex','karDetail'])assert.notEqual(units.get(name)??0,depth,name+' aliases depthMap')
   assert.notEqual(units.get('karTex'),units.get('karDetail'))
   program.checked=true
  }
  assert(Number.isInteger(n)&&n>0);if(n>50000)sky++
 },
 drawElementsInstanced:(_,n,t,offset,count)=>{assert(count>0&&count<=2);if(offset){assert.equal(offset,gunOffset);assert.equal(n,gunCount);indexedWeapons++;return}if(n===combatCount||n===armCount||n===bareCount)indexedHands++;else {assert(weaponCounts.has(n));indexedWeapons++}},
 drawArraysInstanced:(_,first,n,count)=>{assert(n>0&&count>0&&count<=80);draws++},
 uniform1f:(_,v)=>assert(Number.isFinite(v)),uniform3fv:(_,v)=>assert(v.every(Number.isFinite)),
 bufferSubData:(_,offset,values,from=0,size=values.length)=>{
  assert(values.subarray(from,from+size).every(Number.isFinite))
 }
})
const element=()=>{
 const inputs=[{},{}]
 return {classList:{toggle:noop},append:noop,style:{},querySelectorAll:()=>inputs,addEventListener:noop,getContext:()=>canvas}
}
for(const id of ids)controls[id]=element()
for(const id of ['wheelJump','wheelWeapon']){
 const markup=html.match(new RegExp('<select id="'+id+'"[^>]*>(.*?)</select>'))[1]
 controls[id].options=Array.from(markup.matchAll(/<option value="(\d)">(.*?)<\/option>/g),m=>({value:m[1],text:m[2]}))
 assert.deepEqual(controls[id].options.map(o=>o.text),['Kapalı','Yukarı','Aşağı','İki Yön'])
}
assert(!html.split('<div id="general">')[1].split('<div id="skins"')[0].includes('wheelJump'))
assert(html.includes('>TUŞ ATAMALARI</button>')&&html.includes('>NİŞANGAH</button>'))
const shown={stats:[],statRows:[]}
for(const [id,rows] of Object.entries(shown)){
 controls[id].append=item=>rows.push(item.innerHTML)
 Object.defineProperty(controls[id],'textContent',{set:()=>{rows.length=0}})
}
const $=id=>{assert(id in controls,'missing DOM id '+id);return controls[id]}
const document={
 getElementById:$,createElement:element,addEventListener:(k,fn)=>events[k]=fn,
 exitPointerLock(){this.pointerLockElement=null;events.pointerlockchange()}
}
const world=$('world')
world.getContext=()=>gl
world.requestPointerLock=()=>{document.pointerLockElement=world;events.pointerlockchange()}
const ctx=vm.createContext({fireLabels,Image,navigator:{},innerWidth:1280,innerHeight:720,devicePixelRatio:1,performance,
 document,window:{addEventListener:noop},localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},
 console,assert,setTimeout,requestAnimationFrame:()=>frames++})
const run=src=>vm.runInContext(src,ctx)
for(const script of html.matchAll(/<script>([\s\S]*?)<\/script>/g))run(script[1])
assert.equal(uploads,11);assert.equal(mips,11)
for(const n of run('[uzoMesh].map(m=>m.indices.length)'))weaponCounts.add(n)
combatCount=run('combatData.mesh.indices.length')
gunOffset=0
gunCount=run('uzoMesh.indices.length')
armCount=run("decodeAsset(tacticalData.i).byteLength/2")
for(const n of run('rigs125.filter(x=>x?.mesh).map(x=>x.mesh.indices.length)'))weaponCounts.add(n)
assert.equal(frames,1)
assert.equal($('peekHint').textContent,'Q E')
assert.equal($('slideHint').textContent,'C')
const credits=html.match(/<details id="modelCredits">([\s\S]*?)<\/details>/)[1]
assert(credits.includes('<summary>MODEL KAYNAKLARI</summary>'))
assert.equal((credits.match(/class="artCredit"/g)||[]).length,10)
assert(credits.includes('Combat Gloves')&&credits.includes('chris. (mesh &amp; rig)')&&credits.includes('Design inspiration: Team Jade'))
assert(html.includes('ZIPLA BEBEĞİM - SÜRE BAŞLASIN'))
assert.equal(document.title,'Sincross 1.3 · Aretias')
assert.equal(run('mode'),'survival')
run(`sightColors.forEach((color,i)=>{
 const c={save(){},beginPath(){},arc(){},fill(){assert.equal(this.fillStyle,color)},stroke(){},restore(){}}
 drawSight(c,i,1,0,true)
})`)
assert.match(html,/<nav class="modes"[^>]*>\s*<button id="survival"/)
assert.match($('modeDetail').textContent,/\+20 can/)
assert.equal($('times').hidden,true)
assert.deepEqual(Array.from(run('Object.keys(armory)')),['uzo'])
const mainStats={
 warmup:['PUAN','ÖLDÜRME','İSABET'],blitz:['PUAN','ÖLDÜRME','İSABET'],
 reflex:['PUAN','ORT. TEPKİ','İSABET'],survival:['AŞAMA','ÖLDÜRME','CAN'],parkour:['SÜRE','HALKA','ZİRVE HIZ']
}
for(let arena=0;arena<3;arena++){
 assert.equal(run('options.arena'),arena)
 for(const mode of ['blitz','warmup','reflex','survival','parkour']){
  $(mode).onclick()
  if(arena===1){
   assert.equal(document.title,'Sincross 1.3 · Mendirek')
   assert.equal($('zone').textContent,'Yük limanı')
   for(const id of ['where','mapName','mapFooter'])assert.equal($(id).textContent,'MENDİREK')
   if(mode==='warmup')assert.equal($('modeLead').textContent,'Mendirek’te serbest antrenman')
  }
  if(arena===2){
   assert.equal(document.title,'Sincross 1.3 · Boztepe')
   for(const id of ['where','mapName','mapFooter'])assert.equal($(id).textContent,'BOZTEPE')
   assert.equal($('zone').textContent,'Ordu Boztepe')
   if(mode==='warmup')assert.equal($('modeLead').textContent,'Boztepe’de serbest antrenman')
  }
  countLabels.length=0
  $('start').onclick()
  assert.equal(run('state'),'play')
  assert.equal(run('game.mode'),mode)
  if(!arena&&mode==='warmup')run(`{
   const p=game.p,original=p.hp
   for(const hp of [21,20,19,20,21,1,0]){
    p.hp=hp;healthFeedback()
    assert.equal(critical,hp>0&&hp<=20)
   }
   p.hp=original;healthFeedback()
  }`)
  run('for(let n=0;n<18;n++)loop(previous+42)')
  const waiting=run('game.countdown')
  if(mode==='warmup'){assert.equal(waiting,0);assert(!countLabels.includes('BAŞLA'))}
  else{
   assert(Math.abs(waiting-2.244)<.001)
   assert.equal(run('game.time'),0)
   assert.equal(countLabels[0],'3')
   assert(run('!game.bots.length&&!game.target&&!game.wave&&!game.fx.length&&!game.splits.length&&game.runStart===null'))
   run('game.resizeBots(options.bots)')
   assert.equal(run('game.bots.length'),0)
  }
  document.exitPointerLock()
  assert.equal(run('state'),'pause')
  assert.equal($('moreStats').open,false)
  assert.deepEqual(shown.stats.map(v=>v.match(/<span>(.*?)<\/span>/)[1]),mainStats[mode])
  assert(shown.statRows.length>=5)
  assert(!shown.statRows.join('').toUpperCase().includes('ELEME'))
  $('moreStats').open=true
  if(arena===2)assert.equal($('breakMap').textContent,'BOZTEPE')
  $('resume').onclick()
  assert.equal(run('state'),'play')
  assert.equal(run('game.countdown'),waiting)
  run('loop(previous+16)')
  if(mode!=='warmup'){
   run('for(let i=0;i<23;i++)loop(previous+100)')
   assert.equal(run('game.countdown'),0)
   if(mode==='survival')assert(run('game.bots.length===2&&game.wave===1'))
   if(mode==='reflex')assert(run('game.target&&game.target.born===0'))
   if(mode==='blitz')assert(run('game.bots.length===options.bots'))
   if(mode==='parkour')assert(run('game.runStart===0&&game.elapsed===game.time'))
   assert(Math.abs(run('game.time')-.072)<.0001)
   assert.deepEqual([...new Set(countLabels)].slice(0,4),['3','2','1','BAŞLA'])
   countLabels.length=0
   run('for(let j=0;j<6;j++)loop(previous+100)')
   assert(countLabels.includes('BAŞLA'))
   countLabels.length=0
   run('loop(previous+15)')
   assert(!countLabels.includes('BAŞLA'))
  }
  if(mode==='warmup'){
   run(`for(const slot of [1,2,3,4,0]){
    game.select(slot)
    for(let j=0;j<30&&(game.p.equip||game.p.stow);j++)loop(previous+60)
    assert.equal(game.p.slot,slot)
    assert.equal(game.p.equip,0)
    fireLabels.length=0;drawHud()
    assert.equal(fireLabels.length,slot===0||slot===3?1:0,'fire selector on slot '+slot)
    if(slot!==2){
     const p=game.p,prev=[p.ads,p.heat,options.dynamic],sight=drawSight
     let gap
     drawSight=(c,style,scale,radius,ads)=>{gap=radius;sight(c,style,scale,radius,ads)}
     options.dynamic=true;p.heat=1;p.ads=0;drawHud()
     assert(gap>0)
     p.ads=1;drawHud()
     assert.equal(gap===0,slot!==0)
     drawSight=sight
     ;[p.ads,p.heat,options.dynamic]=prev
    }
    game.inspect()
    if(slot===2)assert(game.p.spin>0)
    else assert(game.p.check>0,'inspect slot '+slot+' not ready')
    for(let j=0;j<5;j++)loop(previous+63)
    game.input('Mouse0',true);loop(previous+5);game.input('Mouse0',false)
    assert.equal(game.p.check,0)
    if(slot===2)assert(game.p.spin===0&&game.p.slash>0)
   }`)
   document.exitPointerLock()
  }else{
   if(arena===0){
    document.exitPointerLock()
    $('again').onclick()
    assert(run("game.countdown===3&&!game.bots.length&&!game.wave&&!game.target&&!game.time&&!game.fx.length"))
    run("loop(previous+95)")
    document.exitPointerLock()
    $('again').onclick()
    assert(run('game.countdown===3&&!game.time&&!game.bots.length&&!game.wave&&!game.target&&game.runStart===null'))
    run('game.advance(3.04)')
    assert(run('Math.abs(game.time-.04)<1e-7'))
    if(mode==='survival')assert(run('game.bots.length===2&&game.wave===1'))
   }
   run("game.stats.score=400;game.elapsed=12.3;game.finished=true;summary(true)")
   assert.equal(run('state'),'end')
   assert.equal($('moreStats').open,false)
   assert.equal(shown.stats.length,3)
   assert($('advice').textContent.includes('rekor'))
  }
  $('leave').onclick()
  assert.equal(run('state'),'home')
 }
 $('nextMap').onclick()
}
assert.equal(run('options.arena'),0)
assert.equal(run("timing.reset(0);for(let i=1;i<=100;i++)timing.sample(i===10?20:5,10*i);timing.low"),50)
assert(sky>300&&draws>400)
assert(indexedHands>0&&indexedWeapons>0)
console.log('PASS packed demo, 3-2-1-BAŞLA and fade completion, 15 mode/map combinations, pause/resume, results, inspect cancellation, rolling frame times')

// Interrupt pointer lock halfway through a fall. Results must still wait
// for the camera, and the live background must not mutate the record.
let eliminated=false
$('shade').classList.toggle=(k,on)=>{if(k==='eliminated')eliminated=on}
for(const [lang,title] of [['en','ELIMINATED'],['tr','ÖLDÜN']]){
 run("applyLanguage('"+lang+"',false);selectMode('survival')")
 $('start').onclick()
 run('game.advance(3.02);game.stats.score=546;game.p.ads=1;game.eliminate()')
 const endTime=run('game.time')
 run('loop(previous+100)')
 assert(run('scene(false,game.time,16/9).view!==null'))
 document.exitPointerLock()
 run('for(let i=0;i<4;i++)loop(previous+100)')
 assert.equal(run('state'),'play')
 assert($('shade').hidden&&!eliminated)
 assert(run('scene(false,game.time,16/9).view===null'))
 run('while(game.death.age+.02<game.death.duration)loop(previous+20)')
 assert.equal(run('state'),'play')
 run('loop(previous+30)')
 assert.equal(run('state'),'end')
 assert(eliminated&&!$('shade').hidden&&$('resume').hidden&&$('edit').hidden)
 assert.equal($('breakTitle').textContent,title)
 assert(shown.stats.join('').includes('546')&&shown.statRows.length>=7)
 const prior=run('game.bots[0].step'),clock=run('game.death.age'),summaryText=$('advice').textContent
 const drawn=sky
 run('for(let i=0;i<24;i++)loop(previous+42)')
 assert(sky>drawn&&run('game.death.age')>clock+.95&&run('game.bots[0].step')>prior)
 assert.equal(run('game.time'),endTime)
 assert.equal($('advice').textContent,summaryText)
 assert.equal(run('read(recordKey(game.level,game.usedUnlimited)+".last",null)'),546)
 $('again').onclick()
 assert(!eliminated&&$('shade').hidden&&run("state==='play'&&!game.death&&game.countdown===3&&game.p.hp===100&&!game.stats.score"))
 document.exitPointerLock();$('leave').onclick()
}
console.log('PASS TR/EN death timing, viewmodel exit, lock loss, animated results, records and restart')

// Exercise settings through the shipped menu, then boot another instance
// with the same browser storage to check the saved profile.
const profile={
 combatGloves:true,combatAccent:1,karambit:false,effects:100,ambience:10,bots:2,sens:1.2,zoom:.8,fov:100,volume:100,scale:100,
 difficulty:2,stationary:false,wheelJump:1,wheelWeapon:0,unlimited:false,
 fps:true,togglePeek:false,reticle:7,sightScale:65,dynamic:false
}
for(const [key,value] of Object.entries(profile))assert.equal(run('options.'+key),value,key)
assert.equal(run('commands.map(([id])=>keyName(options.keys[id])).join(",")'),
 'W,S,A,D,Q,E,SHIFT,SPACE,C,L CTRL,M1,M2,1,2,3,4,5,R,B,T,F,O')
assert.equal(run("commands.find(([id])=>id==='KeyR')[1]"),'Mermi değiştir')
for(const [key] of run('fields')){
 ids.add(key)
 controls[key]=element()
}
controls.sliders.append=row=>{
 const key=row.innerHTML.match(/id="([^"]+)"/)[1]
 controls[key]=row.querySelectorAll('input')[1]
}
assert.equal(run('options.motionBlur'),true)
assert.equal(run('options.blurAmount'),40)
assert.equal(run('options.ambience'),10)
assert(!ids.has('bots')&&ids.has('howTo'))
$('warmup').onclick()
assert(!$('botPicker').hidden)
for(let i=0;i<5;i++)$('botMore').onclick()
assert.equal(run('options.bots'),7)
assert.equal($('botCount').textContent,'7 BOT')
$('parkour').onclick()
assert($('botPicker').hidden)
assert($('ruleTag').textContent.includes('HALKA'))
$('configure').onclick()
$('autoFull').checked=true
assert($('motionBlur').checked&&!$('blurAmount').disabled)
assert.equal($('blurValue').textContent,'%40')
$('motionBlur').checked=true;$('motionBlur').onchange()
assert(!$('blurAmount').disabled)
$('blurAmount').value='72';$('blurAmount').oninput()
assert.equal($('blurValue').textContent,'%72')
run("applyLanguage('en',false)")
assert.equal($('blurValue').textContent,'72%')
assert.equal(run("uiText('Hareket bulanıklığı')"),'Motion Blur')
run("applyLanguage('tr',false)")
assert.equal($('blurValue').textContent,'%72')
assert(!run("fields.some(row=>row[0]==='cant')"))
$('volume').value=12
$('tabKeys').onclick()
const jump=$('wheelJump'),weapon=$('wheelWeapon')
assert.equal(jump.value,'1');assert.equal(weapon.value,'0')
for(const [a,b] of [[jump,weapon],[weapon,jump]]){
 for(const opt of a.options){
  b.value='0';b.onchange()
  a.value=opt.value;a.onchange()
  for(const choice of b.options){
   assert.equal(choice.disabled,!!(choice.value & opt.value))
   if(choice.disabled)assert(choice.title.length&&$('wheelHint').textContent)
  }
 }
 a.value='0';a.onchange()
}
jump.value='2';jump.onchange();weapon.value='1';weapon.onchange()
assert.equal(run('options.wheelJump'),1)
assert.equal(run('options.wheelWeapon'),0)
$('tabSkins').onclick()
assert.deepEqual(['general','layout','sight','skins'].map(k=>$(k).hidden),[true,true,true,false])
$('reset').onclick()
assert.equal($('autoFull').checked,true)
$('tabKeys').onclick()
run("capture='KeyQ';assignKey('KeyZ')")
$('peekMode').selectedIndex=1
$('tabSight').onclick()
assert.equal($('reticle').selectedIndex,7)
assert.equal($('dynamic').checked,false)
$('reticle').selectedIndex=0
$('dynamic').checked=true
$('sightScale').value=155
$('reset').onclick()
assert.equal($('reticle').selectedIndex,7)
assert.equal(+$('sightScale').value,65)
assert.equal($('dynamic').checked,false)
$('reticle').selectedIndex=1
$('sightScale').value=125
$('dynamic').checked=true
$('save').onclick()
let reloadedScope
const reload=(karambit=false)=>{
 const before=uploads
 const scope=vm.createContext({Image,navigator:{},innerWidth:1280,innerHeight:720,devicePixelRatio:1,performance,
  document,window:{addEventListener:noop},localStorage:ctx.localStorage,console,assert,setTimeout,requestAnimationFrame:noop})
 for(const script of html.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(script[1],scope)
 assert.equal(uploads,before+(karambit?13:11));assert.equal(mips,uploads)
 assert(vm.runInContext('!!draw',scope))
 reloadedScope=scope
 return JSON.parse(vm.runInContext('JSON.stringify(options)',scope))
}
$('nextMap').onclick()
assert.equal(run('options.arena'),1)
run("save('options',{...options,cant:35,butterfly:false})")
const saved=reload()
assert.equal('cant' in saved,false)
assert.equal(saved.arena,0)
assert.equal(saved.reticle,1)
assert.equal(saved.autoFull,true)
assert.equal(saved.motionBlur,true);assert.equal(saved.blurAmount,72)
assert.equal('butterfly' in saved,false)
assert.equal(run('gear[2].name'),'KELEBEK')
assert.equal(run('drawTime(2,options)'),.62)
assert.deepEqual([saved.bots,saved.volume,saved.wheelJump,saved.keys.KeyQ,saved.togglePeek,saved.sightScale,saved.dynamic],
 [7,12,2,'KeyZ',true,125,true])
assert.equal(saved.wheelWeapon,1)
assert(run("(()=>{const o={wheelJump:1,wheelWeapon:3};normalizeWheel(o);return o.wheelJump===1&&o.wheelWeapon===2})()"))
$('configure').onclick()
$('reset').onclick()
$('tabSkins').onclick()
$('reset').onclick()
$('tabKeys').onclick()
assert(jump.value==='2'&&weapon.value==='1')
$('reset').onclick()
assert(jump.value==='1'&&weapon.value==='0')
assert.deepEqual(weapon.options.filter(o=>o.disabled).map(o=>o.value),['1','3'])
$('tabSight').onclick()
$('reset').onclick()
$('save').onclick()
const restored=reload()
for(const [key,value] of Object.entries(profile))assert.equal(restored[key],key==='bots'?7:value,key)
assert.equal(restored.autoFull,true)
assert.equal(restored.motionBlur,true);assert.equal(restored.blurAmount,40)
assert.equal(restored.keys.KeyQ,'KeyQ')
assert.equal(restored.keys.KeyC,'KeyC')
assert.equal(restored.keys.KeyV,'KeyO')
$('configure').onclick()
$('tabSkins').onclick()
$('combatAccent').selectedIndex=0
$('save').onclick()
assert.equal(reload().combatAccent,0)
$('configure').onclick()
$('tabSkins').onclick()
assert.equal($('combatAccent').selectedIndex,0)
$('combatAccent').selectedIndex=1
$('save').onclick()
assert.equal(reload().combatAccent,1)
console.log('PASS default blade and legacy settings migration, independent skin reset, glove colour, settings defaults, 22 physical bindings, save, reload and restore')

// Check the same offline bundle in both languages without a second simulation.
assert.equal(run('locale'),'tr')
const labels=[]
canvas.fillText=text=>labels.push(String(text))
const modes={blitz:'ASSAULT',warmup:'WARMUP',survival:'SURVIVAL',reflex:'REFLEX',parkour:'PARKOUR'}
const englishStats={blitz:'KILLS',warmup:'ACCURACY',survival:'STAGE',reflex:'AVG. REACTION',parkour:'TOP SPEED'}
const noTurkish=text=>assert(!/[çğıöşüÇĞİÖŞÜ]|\b(?:KAPI|PUAN|SERBEST|HIZ|TAKİP|KALAN|SABİT|TEKLİ|SONRAKİ|BOT KALDI)\b/.test(text),text)
const beforeLanguage=run('JSON.stringify(options)')
run("initLanguage();$('langEN').onclick()")
assert.equal(run('locale'),'en')
assert.equal(run('JSON.stringify(options)'),beforeLanguage)
assert.equal(store.get('sincross.09.language'),'"en"')
assert.equal(run('uiText(arenas[1].zone)'),'Cargo Port')
assert.equal(run("copy.bots(1)"),'1 BOT')
assert.equal(run("copy.bots(2)"),'2 BOTS')
assert.equal(run("copy.percent(75)"),'75%')
assert.equal(run("uiText('SERİ')"),'AUTO')
assert.equal(run("copy.streak"),'STREAK')
assert.equal(run("commands.map(x=>uiText(x[1])).includes('Reload')"),true)
assert.equal(run("noticeText({center:true,ms:124,points:175})"),'BULLSEYE   124 ms   +175')
for(const [modeId,modeName] of Object.entries(modes)){
 run("selectMode('"+modeId+"');game.reset(mode);show('play')")
 assert.equal($('modeTag').textContent,modeName)
 for(const key of ['modeDetail','modeLead','record','ruleTag'])noTurkish($(key).textContent)
 labels.length=0
 run("game.time=1;game.kill=.6;game.notice={label:'KAFA VURUŞU',points:150,added:3};drawHud()")
 assert(labels.includes('FLOW   +3 AMMO   •   HEADSHOT   +150'))
 if(modeId==='parkour'){
  assert($('ruleTag').textContent.includes('CHECKPOINTS'))
  assert(labels.includes('CHECKPOINT'))
 }
 if(modeId==='reflex')for(const n of [0,8,16])run('game.trials='+n+';drawHud()')
 if(modeId==='survival'){
  run('game.nextWave=3;drawHud()')
  assert.match(run('pauseGuide()'),/20 HP/)
  assert.match($('modeDetail').textContent,/20 HP/)
 }
 if(modeId==='blitz')run("game.time=game.duration-4;game.chain=1;game.stats.chain=4;drawHud()")
 noTurkish(labels.join(' '))
 run('summary()')
 assert.equal($('breakTitle').textContent,'PAUSED')
 assert(shown.stats.join('').includes(englishStats[modeId]))
 noTurkish(shown.statRows.join(' ')+$('advice').textContent)
 const frozen=run('game.time')
 run("settings(options);$('language').onchange({target:{value:'tr'}})")
 assert.equal($('breakTitle').textContent,'DURAKLATILDI')
 assert.equal(run('noticeText(game.notice)'),'AKIŞ   +3 MERMİ   •   KAFA VURUŞU   +150')
 run("applyLanguage('en');panel=false;show('pause')")
 assert.equal(run('game.time'),frozen)
 assert.equal($('breakTitle').textContent,'PAUSED')
 run('summary(true)')
 noTurkish($('breakTitle').textContent+' '+$('advice').textContent)
 run("show('home')")
}
run("applyLanguage('unknown',false)")
assert.equal(run("locale"),'tr')
reload()
assert.equal($('language').value,'en')
console.log('PASS bilingual HUD, menus, pause, notices, records, stored preference and fallback')
run('connect()') 
for(const stateName of ['home','pause'])for(const id of ['warmup','blitz','reflex','parkour','survival','warmup']){
 run("panel=false;show('home');selectMode('"+id+"');game.reset(mode);show('"+stateName+"');settings(options)")
 for(const key of ['unlimited','stationary']){
  assert.equal($(key).disabled,id!=='warmup')
  if(id!=='warmup')assert(!$(key).checked)
  $(key).checked=id==='warmup'
 }
 $('save').onclick()
 assert(run('options.unlimited&&options.stationary'))
 assert.equal(run('game.stationary&&game.unlimited'),id==='warmup')
}
for(const [lang,title] of [['en','ARENA CLEARED'],['tr','ARENA BAŞARILI']]){
 run("show('home');applyLanguage('"+lang+"',false);selectMode('survival');game.reset(mode);game.wave=waveCount;game.cleared=true;renderSummary(true)")
 assert.equal($('breakTitle').textContent,title)
 assert(!$('victoryBadge').hidden&&$('victorySteps').innerHTML==='<i></i>'.repeat(8))
 run('renderSummary(false)');assert($('victoryBadge').hidden)
 run('game.cleared=false;renderSummary(true)');assert($('victoryBadge').hidden)
}
console.log('PASS training controls, saved preferences and bilingual victory screen')
run("show('home');applyLanguage('tr',false)")
assert(credits.includes('Artem Dubinin')&&credits.includes('www.fab.com/eula'))
assert(!run('karambitData.mesh'))
$('configure').onclick();$('tabSkins').onclick()
assert.equal($('knifeModel').selectedIndex,0)
$('knifeModel').selectedIndex=1
extraMaps=uploads
$('save').onclick()
assert.equal(extraMaps,0)
assert(run('!!karambitData.mesh&&options.karambit'))
extraMaps=uploads+11
assert(reload(true).karambit)
assert.equal(extraMaps,0)
vm.runInContext("game.reset('warmup');game.select(2);show('pause');settings(options)",reloadedScope)
$('tabSkins').onclick()
assert.equal($('knifeModel').selectedIndex,1)
$('reset').onclick()
assert.equal($('knifeModel').selectedIndex,0)
$('save').onclick()
assert(!vm.runInContext('game.p.karambit',reloadedScope))
assert(!reload().karambit)
console.log('PASS optional knife maps, persistence, paused change and reset')

// A saved Combat selection should start without decoding the legacy textures.
// Rapid swapping must reuse the cached GPU maps and retain the old colour.
let evaluate=code=>vm.runInContext(code,reloadedScope)
assert(evaluate('options.combatGloves&&!!combatData.mesh'))
evaluate("save('options',{...options,combatGloves:false,motionBlur:false,blurAmount:35,keys:{...factoryKeys,KeyQ:'KeyC',KeyC:'KeyV',KeyV:'KeyQ'}})")
const prior=reload()
assert(!prior.combatGloves&&!prior.motionBlur&&prior.blurAmount===35)
assert.deepEqual([prior.keys.KeyQ,prior.keys.KeyC,prior.keys.KeyV],['KeyC','KeyV','KeyQ'])
assert(evaluate('!options.combatGloves&&!!tacticalData.mesh&&!combatData.mesh'))
let beforeMaps=uploads
for(let i=0;i<3;i++){
 $('configure').onclick();$('tabSkins').onclick()
 const enabled=i!==1
 $('handModel').selectedIndex=Number(!enabled)
 assert(!$('combatGlove').hidden)
 assert.equal($('combatAccent').selectedIndex,1)
 if(enabled)$('combatAccent').selectedIndex=i?2:1
 if(!i)switchedMaps=3
 $('save').onclick()
 assert.equal(evaluate('options.combatGloves'),enabled)
 assert.equal(evaluate('options.combatAccent'),i===2?2:1)
 assert.equal(uploads,beforeMaps+3)
 assert(evaluate('!!combatData.mesh'))
}
assert(reload().combatGloves)
assert(evaluate('!!combatData.mesh&&!karambitData.mesh'))
$('configure').onclick();$('tabSkins').onclick()
assert.equal($('handModel').selectedIndex,0)
assert.equal($('combatAccent').selectedIndex,2)
assert(!$('combatGlove').hidden)
$('reset').onclick()
assert.equal($('handModel').selectedIndex,0)
assert(!$('combatGlove').hidden)
assert.equal($('combatAccent').selectedIndex,1)
$('save').onclick()
assert(reload().combatGloves)
console.log('PASS tactical-gloves and combat-gloves selection, initial maps, caching, persistence and reset')
