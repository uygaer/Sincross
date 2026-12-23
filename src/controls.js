// Each action uses its original input as a stable ID. Stored mappings translate
// physical keys to those IDs, including key-up events and optional mouse buttons.
const commands=[
 ['KeyW','İleri'],['KeyS','Geri'],['KeyA','Sola'],['KeyD','Sağa'],
 ['KeyQ','Sola peek'],['KeyE','Sağa peek'],['ShiftLeft','Koş'],['Space','Zıpla'],
 ['KeyC','Çömel / kay'],['ControlLeft','Sadece çömel'],['Mouse0','Ateş / kes'],['Mouse2','Nişan / çevir'],
 ['Digit1','MP7A1'],['Digit2','GX-9'],['Digit3','Bıçak'],['Digit4','UZO'],['Digit5','Showgun'],['KeyR','Mermi değiştir'],['KeyB','Ateş modu'],
 ['KeyT','Tutun ve tırman'],['KeyF','İncele / çevir'],['KeyV','FPS göstergesi']
]
const factoryKeys={
 ...Object.fromEntries(commands.map(([id])=>[id,id])),
 KeyQ:'KeyC',KeyC:'KeyV',KeyV:'KeyQ'
}
// Apply saved bindings as swaps so even a partial older profile retains
// unique physical keys when the factory layout changes.
function restoreKeys(saved){
 const map={...factoryKeys}
 if(saved)for(const [id] of commands)if(saved[id])remap(map,id,saved[id])
 return map
}
function keyName(code){
 const pretty={ControlLeft:'L CTRL',ControlRight:'R CTRL',ShiftLeft:'SHIFT',ShiftRight:'R SHIFT',
  Space:'SPACE',ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',
  Mouse0:'M1',Mouse1:'M3',Mouse2:'M2',Mouse3:'M4',Mouse4:'M5',AltLeft:'L ALT',AltRight:'R ALT'}
 return pretty[code]||code.replace(/^(Key|Digit)/,'').toUpperCase()
}
function remap(map,action,key){
 const other=Object.keys(map).find(id=>map[id]===key)
 if(other)map[other]=map[action]
 map[action]=key
 return other&&other!==action?other:null
}
function actionFor(map,key){
 return commands.find(([action])=>map[action]===key)?.[0]
}
// Saved masks are independent of the menu order. Down = 1, up = 2.
function normalizeWheel(o){
 for(const k of ['wheelJump','wheelWeapon']){
  if(!Number.isInteger(o[k])||o[k]<0||o[k]>3)o[k]=defaults[k]
 }
 o.wheelWeapon&=~o.wheelJump
}
function setWheel(o){
 $('wheelJump').value=String(o.wheelJump)
 $('wheelWeapon').value=String(o.wheelWeapon)
 refreshWheel()
}
function refreshWheel(){
 const jump=$('wheelJump'),weapon=$('wheelWeapon')
 for(const [select,other,action] of [[jump,weapon,'silah değiştirmeye'],[weapon,jump,'zıplamaya']]){
  for(const opt of select.options){
   opt.disabled=!!(+opt.value & +other.value)
   opt.title=opt.disabled?'Bu yön zaten '+action+' atanmış.':''
  }
 }
 const j=+jump.value,w=+weapon.value
 const dir=['','Aşağı','Yukarı','İki yön']
 $('wheelHint').textContent=j&&w?'Her yön bir işlevde. Değiştirmek için önce birini kapat.':
   j||w?dir[j||w]+(j?' zıplamaya':' silah değiştirmeye')+' atanmış. Aynı yön iki işlevde kullanılamaz.':
   'Her tekerlek yönüne yalnızca bir işlev atayabilirsin.'
}
let stagedKeys={},capture=null
const settingsTabs={general:'tabGeneral',layout:'tabKeys',sight:'tabSight',skins:'tabSkins'}
function switchPanel(active){
 capture=null
 for(const [section,button] of Object.entries(settingsTabs)){
  $(section).hidden=section!==active
  $(button).classList.toggle('active',section===active)
 }
 if(active==='layout')renderKeys()
 if(active==='sight')previewSight()
}
function renderKeys(hint='Bir komutu seç ve yeni tuşa bas. Çakışan tuşlar yer değiştirir.'){
 const list=$('bindings')
 list.textContent=''
 $('hint').textContent=hint
 for(const [action,label] of commands){
  const button=document.createElement('button')
  button.className='binding'+(capture===action?' listening':'')
  button.textContent=label
  const tag=document.createElement('b')
  tag.textContent=capture===action?'…':keyName(stagedKeys[action])
  button.append(tag)
  button.onclick=()=>{
   capture=action
   renderKeys('Klavye veya fare tuşuna bas. Esc ile iptal edebilirsin.')
  }
  list.append(button)
 }
}
function assignKey(code){
 if(!code||['MetaLeft','MetaRight','CapsLock','Unidentified','F5','F11','F12','NumLock'].includes(code)){
  $('hint').textContent='Bu tuş sistem tarafından kullanılıyor. Başka bir tuş seç.'
  return
 }
 const other=remap(stagedKeys,capture,code)
 capture=null
 renderKeys(other?'Tuşlar yer değiştirdi. Kaydetmek için TAMAM’a bas.':'Atandı. Kaydetmek için TAMAM’a bas.')
}
function wireControls(){
 $('wheelJump').onchange=$('wheelWeapon').onchange=refreshWheel
 for(const [section,button] of Object.entries(settingsTabs))$(button).onclick=()=>switchPanel(section)
 for(const id of ['reticle','sightScale','dynamic'])$(id).oninput=previewSight
 const physical=(code,down,e)=>{
  if(panel&&capture&&down){
   e.preventDefault()
   if(e.repeat)return
   if(code==='Escape'){capture=null;renderKeys()}else assignKey(code)
   return
  }
  if(code==='Escape'&&down){
   if(panel){panel=false;show(state)}
   else if(state==='play')summary()
   return
  }
  if(state!=='play')return
  // Suppress the browser default, never the matching in-game action.
  if((e.ctrlKey||e.metaKey||code==='Tab')&&fullscreenPlay()&&code!=='F11')e.preventDefault()
  const action=actionFor(options.keys,code)
  if(!action)return
  e.preventDefault()
  // Some shortcut handlers consume the first Ctrl+Space keydown. Accept
  // the first delivered repeat or a lone keyup only within a held crouch.
  if(action==='Space'&&code==='Space'&&e.ctrlKey&&
     (game.keys.has('ControlLeft')||game.keys.has('KeyC'))){
   if((down&&!e.repeat)||(!spaceHeld&&!game.keys.has(action)))game.input(action,true)
   if(!down)game.input(action,false)
   return
  }
  if(!down||!e.repeat)game.input(action,down)
 }
 // Track physical Space even outside play so a menu key or a key pressed
 // during a mantle cannot trigger a delayed jump when it is released.
 let spaceHeld=false
 const keyboard=(e,down)=>{
  let code=e.code
  if(!code||code==='Unidentified'){
   if(e.key===' '||e.key==='Spacebar'||e.keyCode===32)code='Space'
   else if(e.key==='Control')code=e.location===2?'ControlRight':'ControlLeft'
  }
  physical(code,down,e)
  if(code==='Space')spaceHeld=down
 }
 window.addEventListener('keydown',e=>keyboard(e,true),true)
 window.addEventListener('keyup',e=>keyboard(e,false),true)
 window.addEventListener('blur',()=>{spaceHeld=false})
 document.addEventListener('mousedown',e=>physical('Mouse'+e.button,true,e))
 document.addEventListener('mouseup',e=>physical('Mouse'+e.button,false,e))
 // A wheel tick queues one jump without releasing the keyboard binding.
 document.addEventListener('wheel',e=>{
  if(state!=='play'||document.pointerLockElement!==world||!e.deltaY)return
  const direction=e.deltaY>0?1:2
  if(options.wheelJump&direction){
   e.preventDefault()
   game.queueJump()
  }else if(options.wheelWeapon&direction){
   e.preventDefault()
   game.cycleWeapon(direction===1?1:-1)
  }
 },{passive:false})
 document.addEventListener('contextmenu',e=>e.preventDefault())
 document.addEventListener('auxclick',e=>e.preventDefault())
}
