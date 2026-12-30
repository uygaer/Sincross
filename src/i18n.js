// Turkish source strings are the lookup keys. Keep UI copy here, not in the frame loop.
// For context-dependent text (e.g. SERİ) use a named message below.
const englishUI = Object.freeze({

  // Navigation and accessibility
  "SIKTIĞIN YERE DİKKAT ET": "WATCH WHERE YOU SHOOT",
  "Dil": "Language",
  "Tam ekran": "Fullscreen",
  "TAM EKRAN": "FULLSCREEN",
  "TAM EKRANDAN ÇIK": "EXIT FULLSCREEN",
  "ANTRENMAN ARENASI": "TRAINING ARENA",
  "Oyun modu": "Game mode",
  "AKIN": "ASSAULT",
  "ISINMA": "WARMUP",
  "Akın süresi": "Assault round length",
  "60 saniye": "60 seconds",
  "90 saniye": "90 seconds",
  "120 saniye": "120 seconds",
  "SN": "SEC",
  "OYNA": "PLAY",
  "AYARLAR": "SETTINGS",
  "Arena seçimi": "Arena selection",
  "Önceki arena": "Previous arena",
  "Sonraki arena": "Next arena",
  "Giresun Adası": "Giresun Island",
  "Yük limanı": "Cargo Port",
  "Hareket": "Move",
  "Eğil": "Lean",
  "Ekipman": "Loadout",
  "Koş": "Sprint",
  "Çömel": "Crouch",
  "Kay": "Slide",
  "Menü": "Menu",
  "GENEL": "GENERAL",
  "TUŞ ATAMALARI": "KEY BINDINGS",
  "NİŞANGAH": "CROSSHAIR",
  "SKİNLER": "SKINS",
  "Hareket bulanıklığı": "Motion Blur",
  "Bulanıklık miktarı": "Blur Amount",
  "Otomatik tam ekran": "Automatic Fullscreen",
  "Nasıl oynanır": "How to Play",
  "Bot sayısını azalt": "Decrease bot count",
  "Bot sayısını artır": "Increase bot count",
  "Bot zorluğu": "Bot Difficulty",
  "Normal": "Normal",
  "Rekabetçi": "Competitive",
  "Antrenman Seçenekleri": "Training Options",
  "Yalnızca Isınma’da aktiftir. Diğer oyun modlarında çalışmaz.": "Available in Warmup only. Disabled in all other modes.",
  "Botlar sabit dursun": "Stationary Bots",
  "TÜM AŞAMALAR TAMAMLANDI": "ALL WAVES COMPLETE",
  "Sınırsız mermi": "Infinite Ammo",
  "FPS, kare süresi ve hız": "FPS, Frame Time & Speed",
  "Bıçak": "Knife",
  "Kelebek": "Butterfly",
  "KELEBEK": "BUTTERFLY",
  "Eldiven": "Gloves",
  "Mavi": "Blue",
  "Gri": "Gray",
  "Koyu kırmızı": "Dark Red",
  "Kum": "Sand",
  "MODEL KAYNAKLARI": "MODEL CREDITS",
  "· Silah ve animasyonlar ortak UZO iskeletine uyarlandı.": "· Weapon and animations adapted to the shared UZO rig.",
  "GX-9 · Kaynak model": "GX-9 · Original model",
  "Kelebek · Kaynak model": "Kelebek · Original model",
  "· Silah, pompa ve fişek hareketleri UZO ellerine uyarlandı.": "· Weapon, pump and shell animations adapted to the UZO hands.",
  "· Ateşli silahlarda ve Kelebek’te ortak el, kol, eldiven ve saat. UZO modeli ve animasyonları.": "· UZO model and animations. Hands, arms, gloves and watch shared by all firearms and Kelebek.",
  "El ve kol modeli ·": "Hand and arm model ·",
  "· Tutuş ve kaplama uyarlandı.": "· Grip and texture adapted.",
  "DURUŞ": "STANDING STILL",
  "HAREKET": "MOVING",
  "Hazır ayar": "Preset",
  "Renk": "Color",
  "Özel renk": "Custom color",
  "Kalınlık": "Thickness",
  "Boşluk": "Gap",
  "Opaklık": "Opacity",
  "Merkez nokta": "Center dot",
  "Dış çizgi": "Outline",
  "Stil": "Style",
  "Turkuaz artı": "Cyan Cross",
  "Yeşil nokta": "Green Dot",
  "Beyaz artı": "White Cross",
  "Sarı T": "Yellow T",
  "Halka ve nokta": "Circle Dot",
  "Mor elmas": "Purple Diamond",
  "İnce yeşil": "Thin Green Cross",
  "Kırmızı çentik": "Red Chevron",
  "Boyut": "Size",
  "Dinamik dağılım": "Dynamic Spread",
  "Dinamik modda açıklık, hareket ve seri atışla büyür. Sabit modda yalnızca işaretin görünümü değişir.": "A dynamic crosshair expands as you move or fire successive shots. A static crosshair stays the same size. Neither setting affects accuracy.",
  "Yana eğilme": "Lean Mode",
  "Basılı tut": "Hold",
  "Aç / kapat": "Toggle",
  "Tekerlekle zıplama": "Scroll to Jump",
  "Tekerlekle silah değiştirme": "Scroll to Switch Weapons",
  "Kapalı": "Off",
  "Yukarı": "Scroll Up",
  "Aşağı": "Scroll Down",
  "İki Yön": "Both Directions",
  "TAMAM": "APPLY",
  "VARSAYILAN": "RESET TO DEFAULTS",
  "Ayrıntılı istatistikler": "Detailed Stats",
  "DEVAM ET": "RESUME",
  "YENİDEN": "RESTART",
  "ANA MENÜ": "MAIN MENU",
  "Bot sayısı": "Bot Count",
  "Hassasiyet": "Sensitivity",
  "ADS çarpanı": "ADS Sensitivity Multiplier",
  "Yatay FOV": "Horizontal FOV",
  "Ana ses (%)": "Master Volume (%)",
  "Ses efektleri (%)": "Sound Effects (%)",
  "Ortam sesi (%)": "Ambience (%)",
  "Çözünürlük (%)": "Render Scale (%)",

  // Controls
  "İleri": "Move Forward",
  "Geri": "Move Backward",
  "Sola": "Strafe Left",
  "Sağa": "Strafe Right",
  "Sola eğil": "Lean Left",
  "Sağa eğil": "Lean Right",
  "Zıpla": "Jump",
  "Çömel / kay": "Crouch / Slide",
  "Sadece çömel": "Crouch Only",
  "Ateş / kes": "Fire / Slash",
  "Nişan / çevir": "Aim Down Sights / Spin",
  "Mermi değiştir": "Reload",
  "Ateş modu": "Fire Mode",
  "Tutun ve tırman": "Mantle",
  "İncele / çevir": "Inspect Weapon / Spin",
  "FPS göstergesi": "Performance Overlay",
  "Bir komutu seç ve yeni tuşa bas. Çakışan tuşlar yer değiştirir.": "Select an action, then press a key. If it’s already bound, the two bindings will swap.",
  "Klavye veya fare tuşuna bas. Esc ile iptal edebilirsin.": "Press a key or mouse button. Press Esc to cancel.",
  "Bu tuş sistem tarafından kullanılıyor. Başka bir tuş seç.": "That key is reserved. Choose a different key.",
  "Tuşlar yer değiştirdi. Kaydetmek için TAMAM’a bas.": "Bindings swapped. Select APPLY to save.",
  "Atandı. Kaydetmek için TAMAM’a bas.": "Key bound. Select APPLY to save.",
  "Varsayılan tuşlar seçildi.": "Default bindings restored.",
  "Her yön bir işlevde. Değiştirmek için önce birini kapat.": "Both directions are bound. Turn one off before reassigning it.",
  "Her tekerlek yönüne yalnızca bir işlev atayabilirsin.": "Each scroll direction can only be bound to one action.",

  // Menu and pause
  "SERBEST": "FREE PLAY",
  "3 × 8 HEDEF": "3 × 8 TARGETS",
  "Hız, takip ve tek atış": "Speed, tracking and one-shot drills",
  "Önce sabit, sonra hareketli hedefleri vur. Son sette hedef başına tek atışın var. Hızlı ve merkezden vurmak ek puan kazandırır.": "Start with stationary targets, then track moving ones. In the final set, you get one shot per target. Hit the center and react fast for bonus points.",
  "Süre sınırı olmadan atış ve hareket çalış. Botlar ateş etmez. Tek başına çalışmak için bot sayısını sıfırla.": "Practice aim and movement at your own pace. Bots won’t shoot back. Set Bot Count to zero to train solo.",
  "2,8 saniye içinde bir bot daha öldürerek seriyi sürdür. Her üçlü seride +100, son 10 saniyede öldürme başına +50 puan kazan.": "Get another kill within 2.8 seconds to keep your streak alive. Every third kill earns +100 points. In the last 10 seconds, each kill earns an extra 50.",
  "İki tur, iki farklı rota": "Two laps, two different routes",
  "Arena boş.": "No bots in the arena.",
  "Puan toplamak için ana menüden bot ekle.": "Add bots in the main menu to start scoring.",
  "NORMAL": "NORMAL",
  "REKABETÇİ": "COMPETITIVE",
  "SINIRSIZ": "NO TIME LIMIT",
  "REKOR": "BEST",
  "∞ MERMİ": "∞ AMMO",
  "Geri sayımda hareket edebilir ve silah değiştirebilirsin. Maç BAŞLA yazısıyla başlar.": "Move and switch weapons during the countdown. The round starts on GO.",
  "Son 10 saniye! Her öldürme fazladan 50 puan kazandırır.": "Final 10 seconds! Each kill earns 50 extra points.",
  "Seriyi 2,8 saniye içinde sürdür. Her üçüncü öldürmede +100 puan.": "Chain kills within 2.8 seconds. Every third kill earns 100 bonus points.",
  "Süre dolmadan sabit hedefi vur.": "Hit the stationary target before time runs out.",
  "Hareketli hedefi takip et ve ilk atışta vur.": "Track the moving target and hit it on your first shot.",
  "Hedef başına tek atışın var. Merkeze isabet +50 puan.": "One shot per target. A bullseye earns 50 bonus points.",
  "Süre sınırı yok. Botlar karşılık vermez.": "No time limit. Bots won’t shoot back.",

  // Scoreboard
  "PUAN": "SCORE",
  "İSABET": "ACCURACY",
  "En iyi seri": "Best Streak",
  "ÖLDÜRME": "KILLS",
  "Kafadan öldürme": "Headshot Rate",
  "AŞAMA": "STAGE",
  "ORT. TEPKİ": "AVG. REACTION",
  "SÜRE": "TIME",
  "HALKA": "CHECKPOINT",
  "ZİRVE HIZ": "TOP SPEED",
  "CAN": "HP",
  "Zıplama": "Jumps",
  "Tırmanış": "Mantles",
  "Ardışık hop": "Chained Hops",
  "En uzun seri": "Longest Streak",
  "Geri dönüş": "Checkpoint Resets",
  "İlk tur": "First Lap",
  "Vurulan hedef": "Targets Hit",
  "En hızlı tepki": "Fastest Reaction",
  "İlk atışta isabet": "First-Shot Accuracy",
  "Merkez": "Bullseyes",
  "Kaçan hedef": "Targets Missed",
  "Hareketli isabet": "Moving Accuracy",
  "Sabit isabet": "Stationary Accuracy",
  "Öldürme / dk": "Kills per Minute",
  "Ölüm": "Deaths",
  "Bonus puan": "Bonus Points",
  "Kalan can": "HP Remaining",
  "Kaçtı": "Miss",
  "DURAKLATILDI": "PAUSED",
  "PARKUR TAMAM": "COURSE COMPLETE",
  "ARENA BAŞARILI": "ARENA CLEARED",
  "ÖLDÜN": "ELIMINATED",
  "ANTRENMAN BİTTİ": "DRILL COMPLETE",
  "SÜRE DOLDU": "TIME’S UP",
  "Önceki tur": "Last round",
  "Yeni rekor!": "New personal best!",
  "Kişisel rekor": "Personal best",
  "Tur içinde bot sayısı değişti. Bu tur rekorlara eklenmedi.": "Bot count changed mid-round. This score won’t count toward your personal best.",

  // HUD
  "YENİDEN DOĞUYORSUN": "RESPAWNING",
  "BAŞLA": "GO",
  "KALAN": "LEFT",
  "AÇIK ALANA BAK": "LOOK AT AN OPEN AREA",
  "FİŞEK": "LOADING SHELLS",
  "ŞARJÖR": "RELOADING",
  "HIZ": "SPEED",
  "TAKİP": "TRACKING",
  "TEK ATIŞ": "ONE SHOT",
  "HIZLI VUR": "SHOOT FAST",
  "HAREKETİ TAKİP ET": "TRACK THE TARGET",
  "HEDEF BAŞINA TEK ATIŞ": "ONE SHOT PER TARGET",
  "HIZLAN": "SPRINT",
  "SIÇRA": "JUMP",
  "ZIPLA": "JUMP",
  "TIRMAN": "MANTLE",
  "HALKAYA İN": "LAND IN THE CHECKPOINT",
  "ZIPLA BEBEĞİM - SÜRE BAŞLASIN": "JUMP TO START THE CLOCK",
  "TUR": "LAP",
  "TURUNCU HALKAYA GİT": "REACH THE ORANGE CHECKPOINT",
  "SON HALKAYA DÖN": "RESET TO LAST CHECKPOINT",
  "BIÇAĞA GEÇ": "EQUIP KNIFE",
  "SONRAKİ AŞAMA": "NEXT STAGE",
  "ÖLDÜRME +50": "+50 PER KILL",
  "KORUMA": "PROTECTED",
  "İNCELE": "INSPECT",
  "ÇEVİR": "SPIN",
  "TEKLİ": "SEMI",
  "SERİ": "AUTO",
  "%1 LOW": "1% LOW",
  "TIRMANIŞ": "MANTLING",
  "HAVADA": "AIRBORNE",
  "İNİŞ": "LANDING",
  "KAYMA": "SLIDING",
  "SABİT": "STILL",
  "HALKAYA DÖNDÜN": "CHECKPOINT RESET",
  "2. TUR   ·   İÇ ROTA": "LAP 2   ·   INNER ROUTE",
  "MERKEZ": "BULLSEYE",
  "KAÇTI": "MISS",
  "KAFA VURUŞU": "HEADSHOT",
  "ÜÇLÜ SERİ": "TRIPLE KILL",
  "AKIŞ": "FLOW",
  "MERMİ": "AMMO",

  // System messages
  "Tam ekran açılamadı · Ctrl+W sekmeyi kapatabilir": "Fullscreen unavailable · Ctrl+W may close this tab",
  "Klavye izni bekleniyor": "Waiting for keyboard permission",
  "Uyarlanmıştır": "Adapted",
  "Klavye kilidi desteklenmiyor · Ctrl+W sekmeyi kapatabilir": "Keyboard lock unavailable · Ctrl+W may close this tab",
  "Klavye kilidi kapalı · Ctrl+W sekmeyi kapatabilir": "Keyboard lock off · Ctrl+W may close this tab",
  "Fare kilidi açılamadı. Dosyayı Chrome veya Edge’de doğrudan açıp tekrar tıkla.": "Couldn’t capture the mouse. Open the file directly in Chrome or Edge and click again.",
  "Tam ekran açılamadı. HTML dosyasını doğrudan Chrome’da açıp tekrar dene.": "Couldn’t enter fullscreen. Open the HTML file directly in Chrome and try again.",
  "Fare kilidi için bir saniye bekle ve yeniden tıkla.": "Wait a second, then click again to capture the mouse.",
  "Grafik bağlantısı kesildi. Oyunu yenile.": "Graphics context lost. Reload the game.",
  "WebGL 2 gerekli. Chrome veya Edge’de donanım hızlandırmayı açıp yeniden dene.": "WebGL 2 is required. Enable hardware acceleration in Chrome or Edge and try again.",
  "Gölge haritası oluşturulamadı.": "Couldn’t create the shadow map.",
})

// Parameterized copy stays in sentence order for each locale.
const messages={
 tr:{
  assault:n=>n+' saniyede en yüksek puanı topla.',
  warmup:(map,i)=>map+['’ta','’te','’de'][i]+' serbest antrenman',
  stages:n=>n+' AŞAMA',
  survival:n=>'Tek canla '+n+' aşamayı tamamla.',
  waveClear:hp=>'Aşama tamamlandı. Sonraki aşamaya başlarken +'+hp+' can kazanacaksın.',
  healing:(hp,bonus)=>'İki botla başla, her aşamada bir bot daha gelir. Öldürme başına +'+hp+' can, aşamalar arasında +'+bonus+' can kazan.',
  gates:n=>n+' HALKA',
  route:key=>'Turuncu halkaya in. Turkuaz halka sonraki hedefin. Bıçak elindeyken '+key+' ile son halkaya dön. Süre durmaz.',
  solo:key=>'Rotanı dene, nişanını geliştir ve '+key+' ile tırman.',
  bots:n=>n+' BOT',
  left:(n,hp)=>n+' bot kaldı. Her öldürmede +'+hp+' can kazanırsın.',
  lap:(n,key)=>'Tur '+n+' / 2   ·   Turuncu halkaya in. Bıçakla '+key+' tuşu son halkaya döndürür.',
  wheelTaken:jump=>'Bu yön zaten '+(jump?'zıplamaya':'silah değiştirmeye')+' atanmış.',
  wheel:(dir,jump)=>['','Aşağı','Yukarı','İki yön'][dir]+(jump?' zıplamaya':' silah değiştirmeye')+' atanmış. Aynı yön iki işlevde kullanılamaz.',
  value:title=>title+' değeri',
  percent:n=>'%'+n, points:n=>n+' puan',
  streak:'SERİ',hits:'İSABET',kill:'ÖLDÜRME',seconds:' sn'
 },
 en:{
  assault:n=>'Score as many points as you can in '+n+' seconds.',
  warmup:map=>'Free practice on '+map,
  stages:n=>n+' STAGES',
  survival:n=>'Clear all '+n+' stages on one life.',
  waveClear:hp=>'Stage clear. Recover '+hp+' HP at the start of the next stage.',
  healing:(hp,bonus)=>'Start against two bots. Each stage adds one more. Recover '+hp+' HP per kill and '+bonus+' HP between stages.',
  gates:n=>n+' CHECKPOINTS',
  route:key=>'Land in the orange checkpoint. The teal ring marks the next checkpoint. With your knife out, press '+key+' to return to the last checkpoint. The clock keeps running.',
  solo:key=>'Explore the arena, practice your aim and press '+key+' to mantle.',
  bots:n=>n+(n===1?' BOT':' BOTS'),
  left:(n,hp)=>n+(n===1?' bot':' bots')+' left. Recover '+hp+' HP per kill.',
  lap:(n,key)=>'Lap '+n+' / 2   ·   Land in the orange checkpoint. With your knife out, press '+key+' to return to the last checkpoint.',
  wheelTaken:jump=>'Already bound to '+(jump?'jump.':'weapon switching.'),
  wheel:(dir,jump)=>['','Scroll down','Scroll up','Both directions'][dir]+(dir===3?' are':' is')+' bound to '+(jump?'jump':'weapon switching')+'. Each direction can only have one action.',
  value:title=>title+' value',
  percent:n=>n+'%',points:n=>n+(n===1?' pt':' pts'),
  streak:'STREAK',hits:'HITS',kill:'KILL',seconds:' s'
 }
}
let locale='tr',copy=messages.tr
function uiText(source){
 return locale==='en' ? englishUI[source] ?? source : source
}
// Events retain their original data so changing language while paused also
// updates a notice that is still fading out. Format only once per event.
let lastEvent,lastLocale,lastNotice
function noticeText(event){
 if(lastEvent===event&&lastLocale===locale)return lastNotice
 lastEvent=event;lastLocale=locale
 if(typeof event==='string')return lastNotice=uiText(event)
 if(event.ms!=null)return lastNotice=(event.center?uiText('MERKEZ')+'   ':'')+event.ms+' ms   +'+event.points
 const reward=event.added?uiText('AKIŞ')+'   +'+event.added+' '+uiText('MERMİ')+'   •   ':''
 return lastNotice=reward+(event.label==='ÖLDÜRME'?copy.kill:uiText(event.label))+'   +'+event.points
}

// Capture static text nodes once. Updating their data preserves SVGs, focus,
// input values and listeners. Generated labels use uiText() when rendered.
const languageBindings=[]
function bindStaticCopy(){
 const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT)
 for(let node;node=walker.nextNode();){
  if(node.parentElement.matches('script,style,#breakTitle,#modeTag,#fullText,#pauseFullText'))continue
  const original=node.data,key=original.trim()
  if(Object.hasOwn(englishUI,key))languageBindings.push(()=>{node.data=original.replace(key,uiText(key))})
 }
 for(const el of document.querySelectorAll('[aria-label],[title]')){
  for(const attr of ['aria-label','title']){
   const key=el.getAttribute(attr)
   if(key&&Object.hasOwn(englishUI,key))languageBindings.push(()=>el.setAttribute(attr,uiText(key)))
  }
 }
}
function syncFullLabel(){
 const label=uiText(document.fullscreenElement?'TAM EKRANDAN ÇIK':'TAM EKRAN')
 $('fullText').textContent=$('pauseFullText').textContent=label
 $('full').setAttribute?.('aria-label',label)
 $('full').title=label
}
function applyLanguage(next,persist=true){
 locale=next==='en'?'en':'tr'
 copy=messages[locale]
 if(persist)save('language',locale)
 if(document.documentElement)document.documentElement.lang=locale
 for(const refresh of languageBindings)refresh()
 $('language').value=locale
 for(const lang of ['tr','en'])$('lang'+lang.toUpperCase()).setAttribute?.('aria-pressed',String(locale===lang))
 syncFullLabel()
 if(warningSource)$('warning').textContent=uiText(warningSource)
 if(state==='home')selectMode(mode)
 if(state==='pause')renderSummary(false)
 if(panel){
  // Never rebuild sliders from committed options: the user may have pending edits.
  for(const [key,source] of fields){
   const number=$(key),row=number.parentElement
   if(!row)continue
   row.firstChild.data=uiText(source)
   row.querySelector('input').setAttribute('aria-label',uiText(source))
   number.setAttribute('aria-label',copy.value(uiText(source)))
  }
  refreshBlur()
  refreshWheel()
  if(!$('layout').hidden)renderKeys()
  if(!$('sight').hidden)previewSight()
 }
}
function initLanguage(){
 if(document.createTreeWalker)bindStaticCopy()
 $('langTR').onclick=()=>applyLanguage('tr')
 $('langEN').onclick=()=>applyLanguage('en')
 $('language').onchange=e=>applyLanguage(e.target.value)
 applyLanguage(read('language','tr'),false)
}
