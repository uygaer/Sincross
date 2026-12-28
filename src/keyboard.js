// Only request keyboard capture while the game has both fullscreen and pointer lock.
// Escape and the browser's fullscreen toggle are intentionally never requested.
function createPlayKeyboard(env,eligible,status){
 let current=null
 function unlock(api){try{api.unlock()}catch{}}
 function stop(){
  const request=current
  current=null
  if(request?.api)unlock(request.api)
  status('off')
 }
 function sync(){
  if(!eligible()){stop();return}
  if(current)return
  const api=env()
  const request=current={api}
  if(!api||typeof api.lock!=='function'||typeof api.unlock!=='function'){
   status('unsupported')
   return
  }
  const codes=[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(k=>'Key'+k)
  codes.push(...Array.from({length:10},(_,i)=>'Digit'+i),'Space','Tab','ControlLeft','ControlRight','ShiftLeft','ShiftRight','ArrowUp','ArrowDown','ArrowLeft','ArrowRight')
  status('pending')
  const failed=()=>{if(current===request)status('denied')}
  try{
   Promise.resolve(api.lock(codes)).then(()=>{
    if(current!==request){
     // A grant can arrive after exiting, or after a new match has begun.
     if(!current)unlock(api)
    }else if(!eligible())stop()
    else status('active')
   },failed)
  }catch{failed()}
 }
 return {stop,sync}
}
function fullscreenPlay(){
 return state==='play'&&!!document.fullscreenElement&&document.pointerLockElement===world&&
  !document.hidden&&(!document.hasFocus||document.hasFocus())
}
const playKeyboard=createPlayKeyboard(
 ()=>{try{return navigator.keyboard}catch{return null}},
 fullscreenPlay,
 mode=>{
  const el=$('keyStatus')
  if(mode==='off'&&state==='play'&&autoFullDenied&&!document.fullscreenElement)mode='windowed'
  el.hidden=mode==='off'||mode==='active'
  el.textContent=uiText(({off:'',active:'',pending:'Klavye izni bekleniyor',
   windowed:'Tam ekran açılamadı · Ctrl+W sekmeyi kapatabilir',
   unsupported:'Klavye kilidi desteklenmiyor · Ctrl+W sekmeyi kapatabilir',
   denied:'Klavye kilidi kapalı · Ctrl+W sekmeyi kapatabilir'})[mode])
  el.className=mode
 }
)
function installPlayKeyboard(){
 document.addEventListener('fullscreenchange',()=>{
  syncFullLabel()
  if(state==='play'&&!document.fullscreenElement)summary()
  else playKeyboard.sync()
 })
 window.addEventListener('pagehide',()=>{
  playKeyboard.stop()
  if(state==='play')summary()
 })
 window.addEventListener('focus',()=>playKeyboard.sync())
}
