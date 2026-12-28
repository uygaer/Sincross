// Crash-test shell built from oval cross sections. Normals follow the profile
// so the white polymer reads as continuous surfaces instead of stacked boxes.
const ink=0x141c2a,rubber=0x293241,plate=0x485568,alloy=0x8593a0,white=0xf3efe2
const ceramic=0xe8ebeb,joint=0x26333c,signal=0xffb019
function shell(g,f,rings,color,n=14,m=0){
 const rows=rings.map(([y,w,d,z=0],i)=>{
  const lo=rings[max(0,i-1)],hi=rings[min(rings.length-1,i+1)]
  return Array.from({length:n},(_,j)=>{
   const a=j*PI*2/n,c=cos(a),s=sin(a)
   const tangent=[-s*w,0,c*d]
   const slope=[c*(hi[1]-lo[1]),hi[0]-lo[0],s*(hi[2]-lo[2])+(hi[3]||0)-(lo[3]||0)]
   return [pos(f,[w*c,y,z+d*s]),vec(f,norm(cross(slope,tangent)))]
  })
 })
 const paint=rgb(color)
 g.reserve(60*n*(rows.length-1))
 for(let i=1;i<rows.length;i++)for(let j=0;j<n;j++){
  const k=(j+1)%n,a=rows[i-1],b=rows[i]
  for(const [p,N] of [a[j],b[j],b[k],a[j],b[k],a[k]]){
   g.v.set([...p,...N,...paint,m],g.n);g.n+=10
  }
 }
}
function oval(g,f,p,x,y,z,c,n=12){
 shell(g,frame(f,p),[-1,-.83,-.48,0,.48,.83,1].map(k=>{
  const w=sqrt(max(.0001,1-k*k));return [k*y,x*w,z*w]
 }),c,n)
}
function targetDisc(g,f,r){
 g.rod(f,[0,0,-.014],[0,0,.003],r*1.11,ink,24)
 for(let i=0;i<24;i++){
  const a=i*PI/12,b=(i+1)*PI/12
  g.face([[0,0,.004],[cos(a)*r,sin(a)*r,.004],[cos(b)*r,sin(b)*r,.004]].map(p=>pos(f,p)),i%12<6?signal:ink,3)
 }
 g.rod(f,[0,0,.004],[0,0,.006],r*.14,white,8)
}
// Surface strips follow the rounded faceplate without breaking its silhouette.
function arcStrip(g,y,h,rx,rz,sweep,c,m=0,oz=0){
 const pt=(i,j)=>[rx*sin(i*sweep/12),y+h*j+.009*cos(i*sweep/12),oz+rz*cos(i*sweep/12)]
 for(let i=-12;i<12;i++)g.face([pt(i,-.5),pt(i+1,-.5),pt(i+1,.5),pt(i,.5)],c,m)
}
// Sealed range operator. Keep the animated joint centres and damage volumes.
const vest=0x354651,trim=0xb7c2bd,flare=0xff5320,carbon=0x17212a
const helmet=cached(g=>{
 shell(g,I,[[-.158,.04,.073,.025],[-.133,.089,.107,.017],[-.054,.124,.14],[.04,.136,.146],[.116,.113,.121],[.143,.02,.036]],carbon,22)
 shell(g,I,[[-.019,.144,.145,-.014],[.052,.15,.161,-.007],[.108,.139,.145,-.013],[.144,.091,.103,-.013],[.155,.048,.068,-.01],[.156,0,0]],0xd3d9d2,22,2)
 arcStrip(g,-.003,.123,.148,.167,1.18,ink)
 arcStrip(g,-.004,.092,.149,.171,1.125,0x25394a,8)
 arcStrip(g,.007,.031,.15,.173,.928,0xf5410a,3)
 arcStrip(g,.009,.011,.151,.174,.76,0xffac50,3)
 arcStrip(g,.059,.021,.154,.18,1.1,carbon)
 g.box(I,0,.096,.147,.075,.069,.029,vest,.013,2)
 g.box(I,0,.095,.164,.045,.043,.012,carbon,.006)
 g.box(I,0,.094,.171,.026,.016,.008,alloy)
 g.box(I,0,-.096,.144,.128,.105,.061,vest,.027,2)
 for(let j=0;j<4;j++)g.box(I,0,-.069-j*.018,.176,.078-j*.008,.009,.007,carbon)
 for(const s of [-1,1]){
  const cup=frame(I,[s*.14,-.005,-.019],s*PI/2)
  g.box(cup,0,0,0,.109,.144,.045,carbon,.029)
  g.box(cup,0,0,.021,.092,.115,.026,plate,.021,2)
  g.box(cup,0,0,.035,.022,.068,.009,flare)
  const mask=frame(I,[s*.079,-.093,.113],s*.73)
  g.rod(mask,[0,0,-.022],[0,0,.018],.05,ink,10)
  g.rod(mask,[0,0,.018],[0,0,.029],.039,alloy,10)
  g.rod(mask,[0,0,.029],[0,0,.03],.031,carbon,10)
  for(let i=0;i<3;i++)g.box(mask,0,.014-i*.014,.032,.039,.005,.005,plate)
 }
})
const body=cached(g=>{
 shell(g,I,[[.77,.099,.073],[.818,.175,.122],[.915,.185,.137],[1.09,.157,.125],[1.27,.217,.149],[1.388,.229,.132],[1.46,.125,.103]],vest,16)
 shell(g,I,[[1.418,.162,.126],[1.48,.135,.122],[1.53,.106,.096],[1.604,.076,.084]],carbon,14)
 arcStrip(g,1.462,.034,.156,.134,1.61,plate)
 arcStrip(g,.967,.086,.188,.14,2.95,ink)
 for(const s of [-1,1]){
  const panel=frame(I,[0,1.292,s*.131],s===1?0:PI)
  g.box(panel,0,0,0,.365,.345,.092,carbon,.061)
  g.box(panel,0,.022,.041,.333,.288,.047,trim,.044,2)
  g.box(panel,0,.069,.068,.221,.071,.014,carbon,.012)
  g.box(panel,0,.069,.076,.139,.022,.006,flare,0,3)
  for(let i=-1;i<=1;i++){
   const pack=frame(panel,[i*.099,-.125,.048])
   g.box(pack,0,0,0,.091,.171,.089,vest,.016)
   g.box(pack,0,.054,.039,.093,.054,.025,plate,.005)
   g.box(pack,0,.023,.054,.029,.066,.009,carbon)
  }
  const strap=frame(I,[s*.147,1.359,.131],s*.31,0,s*.094)
  g.box(strap,0,0,.038,.05,.226,.055,vest,.006)
  g.box(strap,0,.023,.067,.053,.045,.011,carbon,.008)
  g.box(strap,0,.023,.073,.039,.014,.008,alloy)
  g.box(I,s*.171,.921,.018,.087,.137,.149,carbon,.022)
  g.box(I,s*.171,.936,.091,.078,.039,.023,plate,.005)
 }
 g.box(I,0,.975,.143,.099,.068,.018,alloy,.01)
 g.box(I,0,.975,.153,.071,.041,.012,carbon)
})
const boot=cached(g=>{
 g.box(I,0,.034,.04,.154,.051,.259,ink,.014)
 g.box(I,0,.081,.04,.157,.097,.251,vest,.023)
 g.box(I,0,.078,.151,.16,.066,.064,carbon,.016)
 g.box(I,0,.123,-.01,.151,.169,.145,carbon,.02)
 for(let i=0;i<3;i++)g.box(I,0,.135+i*.019,.07,.111,.012,.019,plate)
})
const dummyPalm=cached(g=>{
 oval(g,I,O,.052,.071,.061,plate,10)
 for(let j=0;j<4;j++)g.box(I,0,.035-j*.021,.039,.072,.018,.043,joint,.006)
})
// Lobby gloves are posed relative to the pistol grip. The support hand
// wraps across the knuckles, below the trigger guard.
const lobbyGloves=cached(g=>{
 for(const s of [-1,1]){
  const z=s>0?-.045:-.088
  oval(g,I,[s*.043,-.131,z],.048,.067,.062,plate,12)
  g.box(I,s*.072,-.128,z,.04,.081,.072,joint,.012,2)
 }
 for(let i=0;i<3;i++){
  const y=-.119-.022*i,z=-.139+.009*i
  g.box(I,-.042,y,z,.079,.020,.038,plate,.006,2)
  g.box(I,.012,y,z-.006,.053,.020,.028,steel,.006,2)
 }
 g.bar(I,[-.073,-.109,-.082],[-.062,-.081,-.167],.03,.026,steel,.006,2)
 g.bar(I,[.065,-.096,-.032],[.048,-.085,-.128],.026,.024,plate,.005,2)
})
const ball=cached(g=>oval(g,I,O,.072,.072,.072,joint,10))
const shoulder=cached(g=>{
 oval(g,I,O,.099,.116,.105,carbon,12)
 g.box(I,0,.011,.071,.153,.164,.086,trim,.026,2)
 g.box(I,0,.025,.117,.117,.066,.015,ink,.008)
 g.box(I,0,.025,.126,.079,.025,.008,flare,0,3)
})
const limb=cached(g=>{
 shell(g,I,[[-.222,.06,.062],[-.168,.083,.077],[-.066,.085,.082],[.067,.087,.078],[.156,.076,.069],[.222,.066,.063]],vest,14)
 shell(g,I,[[-.146,.076,.072],[-.122,.093,.089],[.038,.091,.085],[.104,.083,.078],[.119,.077,.073]],trim,14,2)
 for(const y of [-.166,.113])g.rod(I,[0,y,0],[0,y+.041,0],.085,carbon,12)
 g.rod(I,[0,-.14,0],[0,-.126,0],.088,flare,14)
})
const kneepad=cached(g=>{
 oval(g,I,O,.098,.115,.1,carbon)
 g.box(I,0,.003,.078,.144,.148,.057,plate,.033,2)
 for(const y of [-.034,0,.034])g.box(I,0,y,.107,.088,.01,.01,carbon)
})
function segment(g,f,a,b,r){
 const d=hypot(...sub(a,b)),axis=along(f,a,b)
 const transform=[mul(axis[0],r),mul(axis[2],d*2.25),mul(axis[1],-r),axis[3]]
 g.part(transform,limb)

}
// The original Pulse, in world space. The aim pose is shared by both
// palms, the slide, the tracer origin and the muzzle flare.
const robotGrip=cached(g=>{
 const b=(...a)=>g.box(I,...a)
 b(0,-.039,-.137,.076,.044,.283,rubber,.009,2)
 b(0,-.062,-.199,.066,.022,.145,ink,.006,2)
 b(0,-.071,-.191,.067,.009,.058,orange,.003)
 g.bar(I,[0,-.046,-.075],[0,-.194,-.018],.069,.092,ink,.012,2)
 b(0,-.196,-.017,.078,.017,.107,plate,.005)
 b(0,-.058,-.092,.087,.014,.051,alloy,.004,2)
 b(0,-.106,-.132,.023,.009,.076,ink,.003,2)
 g.bar(I,[0,-.106,-.167],[0,-.06,-.177],.023,.01,ink,.002)
 g.bar(I,[0,-.062,-.135],[0,-.096,-.127],.011,.009,plate,.002)
})
const robotSlide=cached(g=>{
 const b=(...a)=>g.box(I,...a)
 b(0,.003,-.15,.083,.077,.324,0x404d59,.014,2)
 b(0,.005,-.15,.085,.043,.317,0x29343c,.006,2)
 b(0,.002,.013,.067,.058,.012,ink,.01,2)
 b(0,.005,.02,.052,.036,.004,0x323a42,.006)
 for(let j=0;j<5;j++)b(0,-.008+j*.006,.023,.041,.002,.002,ink)
 for(const s of [-1,1]){
  for(let j=0;j<6;j++){
   const z=-.008-j*.012
   g.bar(I,[s*.043,-.018,z],[s*.043,.027,z-.011],.004,.006,ink)
  }
  for(let j=0;j<3;j++)b(s*.042,.006,-.234-j*.018,.005,.028,.011,ink)
  b(s*.043,.01,-.146,.003,.008,.105,alloy)
  b(s*.044,.01,-.11,.003,.009,.027,orange)
  b(s*.027,.048,-.006,.021,.019,.037,ink,.004,2)
  b(s*.027,.048,.013,.009,.005,.003,0x86e3da,0,3)
 }
 b(0,.044,-.293,.01,.021,.016,ink)
 b(0,.049,-.282,.006,.009,.004,orange,0,3)
 b(0,.047,-.073,.097,.021,.092,ink,.006,2)
 b(0,.057,-.073,.09,.012,.085,plate,.003,2)
 for(const side of [-1,1]){
  b(.045*side,.07,-.077,.016,.031,.057,rubber,.004,2)
  g.rod(I,[.051*side,.067,-.064],[.056*side,.067,-.064],.011,ink,12)
 }
 const lens=[[-.036,.058],[.036,.058],[.046,.081],[.046,.106],[.035,.121],[.017,.126],[-.017,.126],[-.035,.121],[-.046,.106],[-.046,.081]]
 for(let j=0;j<lens.length;j++){
  const point=[...lens[j],-.096]
  g.bar(I,point,[...lens[(j+1)%lens.length],-.096],.027,.009,ink,.0015,2)
  g.rod(I,[...lens[j],-.109],[...lens[j],-.083],.0046,ink,8)
 }
 b(0,.065,-.041,.012,.006,.014,ink,.002,2)
})

const botTip=[0,.003,-.316]
function botWeapon(torso,b){
 const kick=b.firePose||0,ready=b.ready||0
 const base=pos(torso,[-.022,1.297+.119*ready,.407+.087*ready-.04*kick])
 const low=frame(torso,O,PI,-.26+.20*ready)
 low[3]=base
 if(!b.mark||b.wait)return low
 const target=along(I,b.mark,base)
 target[3]=base
 return frame(blendGrip(low,target,ready),O,0,.071*kick*(1-kick))
}
function botMuzzle(b){
 const torso=botTorso(frame(I,[b.x,0,b.z],b.yaw),b.step,b.pace,b.hit,false,b)
 return pos(botWeapon(torso,b),botTip)
}
// Animation is evaluated only for visible characters. Keep a planted
// foot moving against the travel vector and lift the other ankle.
function botTorso(f,step,pace,hit,hero,b){
 const firing=b?.firePose||0,tilt=b?.tilt||0
 const fall=b?.wait?phase(1-b.fade/fallTime,.045,.94):0
 const lean=b?.collapse===1?-1:b?.collapse===2?1:0
 const sway=sin(step)*pace,up=abs(sway)*.036
 // Tilt about the shoulders. The sensor raycast shares this exact pose.
 const roll=-tilt*.104-.024*sway+(.045+.54*lean)*fall
 const pitch=-hit*.074+.031*pace-.048*firing-(lean?.47:.82)*fall
 const torso=frame(f,[.024*sway-.16*lean*fall,up-.61*fall,-.12*fall],hero?-.22:-.068*sway+.21*lean*fall,pitch,roll)
 torso[3]=add(torso[3],sub(vec(f,[0,1,0]),torso[1]))
 return torso
}
// A two-handed hold in the lobby only. Arms follow the pistol and
// the head remains independent so cursor tracking never steers the muzzle.
function lobbyAim(torso,hero){
 const breath=hero.breath||0,drift=hero.drift||0
 return frame(torso,[.012+.004*drift,1.478+.008*breath,.515+.004*breath],
  PI-.131+.009*drift,-.019+.007*breath,-.022)
}
function runner(g,f,step,pace,hit,hero=false,b=null){
 const side=b?.strideX||0,forward=b?.strideZ||0
 const firing=b?.firePose||0,aim=b?.wind?1:0
 const fall=b?.wait?phase(1-b.fade/fallTime,.045,.94):0
 const lean=b?.collapse===1?-1:b?.collapse===2?1:0
 const sway=sin(step)*pace
 const torso=botTorso(f,step,pace,hit,hero,b)
 if(hero)torso[3][1]+=.004*(hero.breath||0)
 const gun=hero?lobbyAim(torso,hero):b?botWeapon(torso,b):null
 if(gun){
  g.part(gun,robotGrip)
  if(hero)g.part(gun,lobbyGloves)
  g.part(frame(gun,[0,0,.037*firing]),robotSlide)
 }
 g.part(torso,body)
 g.part(frame(torso,[0,1.699,.041],hero?.345+(hero.yaw||0):.067*sway,hero?.076+(hero.pitch||0):-.16*hit-.035*firing+.34*fall+.09*lean*fall),helmet)
 for(const s of [-1,1]){
  const phase=sin(step)*s*pace,lift=max(0,cos(step)*s*pace)
  const hip=pos(torso,[s*.104,.822,0])
  const foot=[s*.164+.147*phase*side,.12+.126*lift,s*.071+.213*phase*forward-.05*lift]
  const knee=[s*.139+.062*phase*side-.105*lean*fall,.46+.08*lift-(.25+.06*s*lean)*fall,.075+.107*phase*forward+.087*lift+.23*fall]
  segment(g,I,hip,pos(f,knee),1.19);segment(g,f,knee,foot,.96)
  g.part(frame(f,knee),kneepad)
  g.part(frame(f,sub(foot,[0,.112,0]),s*.16+.14*side*pace,-lift*.32),boot)
  const arm=[s*.242,1.356,0],elbow=[s*(.292+.074*fall),1.066+.049*aim-(.13+.084*s*lean)*fall,.048-.092*phase-.05*firing]
  const hand=[s*(.159+.21*fall),1.233+.046*phase+.078*aim-(.43+.11*s*lean)*fall,.298-.068*phase-.071*firing]
  g.part(frame(torso,arm,s*.54),shoulder)
  if(gun){
   const palm=frame(gun,[-s*.047,s<0?-.122:-.134,s<0?-.039:-.102],s*.24,-.18)
   const bend=hero?pos(torso,[s*.298,1.178+.027*s+.005*(hero.breath||0),.263-.054*s]):
    pos(torso,[s*(.271+.04*fall),1.025+.112*(b.ready||0)-.075*fall,.19+.04*s-.02*firing])
   segment(g,I,pos(torso,arm),bend,.88)
   segment(g,I,bend,palm[3],.79)
   g.part(frame(I,bend),ball)
   if(!hero)g.part(palm,dummyPalm)
  }else{
   segment(g,torso,arm,elbow,.88);segment(g,torso,elbow,hand,.79)
   g.part(frame(torso,elbow),ball)
   g.part(frame(torso,hand,s*.17,-.15),dummyPalm)
  }
 }
}
// The view layer has a separate FOV. In the ready pose the forward
// axis stays parallel to camera -Z, so both projected rails vanish at the
// reticle at every pitch, yaw, aspect ratio and FOV. Roll is purely cosmetic.
// Pose offsets live in the view layer. The camera and the shot never sample
// the intermediate animation. Endpoints have zero position and angular speed.
const accent=(x,start,peak,end)=>phase(x,start,peak)*(1-phase(x,peak,end))
const showgunLens=54*rad
function blendGrip(a,b,t){
 if(t<=0)return a
 if(t>=1)return b
 const lerp=(u,v)=>add(mul(u,1-t),mul(v,t))
 const z=norm(lerp(a[2],b[2])),x=norm(cross(lerp(a[1],b[1]),z))
 return [x,cross(z,x),z,lerp(a[3],b[3])]
}
// Match projected coordinates across the view and world FOVs. The visual
// streak begins at the visible flash, and ends at the simulated hit.
function effectOrigin(p,t,cam,fov,optics=viewOptics(p)){
 const tip=sub(p.slot===3?uzoFrame(p).tip:rigPose(p,t).tip,optics.cam[3])
 const ratio=tan(fov*.5)/tan(optics.fov*.5)
 return pos(cam,[tip[0]*ratio,tip[1]*ratio,tip[2]])
}
// The centreline turns continuously from the bolster to the point.
// Vary width in the radial direction so the edge never kinks at the hook.
function rubyPoint(t,w,z=0){
 const a=-.36+t*2.50,R=.104,r=R+.057*(1-t**1.67)*(w-.5)
 const x=.161+R*sin(.36)+r*sin(a),y=-.003+.78*R*(cos(.36)-cos(a))-(r-R)*cos(a)
 const tilt=.09,depth=z*(1-t*t)
 return [x,y*cos(tilt)-depth*sin(tilt),y*sin(tilt)+depth*cos(tilt)]
}
// karambitch-old, retained with the original finish and silhouette.
const talon=cached(g=>{
 // Gunmetal, brushed rim and a thin red inlay on both faces.
 const loop=40
 const section=[[.019,-.006,ink],[.019,.006,ink],[.021,.009,0xb31231],
  [.023,.009,ink],[.024,.009,alloy],[.030,.009,ink],[.033,.006,ink],
  [.033,-.006,ink],[.030,-.009,alloy],[.024,-.009,ink],[.023,-.009,0xb31231],[.021,-.009,ink]]
 const circle=(a,[r,z])=>[cos(a)*r,sin(a)*r,z]
 for(let i=0;i<loop;i++)for(let j=0;j<section.length;j++){
  const a=i*2*PI/loop,b=(i+1)*2*PI/loop,u=section[j],v=section[(j+1)%section.length]
  g.face([circle(a,u),circle(a,v),circle(b,v),circle(b,u)],j===6&&i%2?0x303746:u[2],2)
 }
 g.box(I,.1,0,0,.157,.043,.03,ink,.014,2)
 for(let i=0;i<7;i++)g.box(I,.047+i*.018,0,0,.013,.047,.033,0x353743,.004,2)
 g.prism(I,[[.132,-.021],[.147,-.031],[.175,-.031],[.184,-.019],[.182,.02],[.173,.031],[.147,.031],[.132,.019]],.045,ink,2)
 for(const s of [-1,1]){
  g.rod(I,[.162,.004,s*.022],[.162,.004,s*.024],.008,0xb31231,20,.008,2)
  g.rod(I,[.162,.004,s*.024],[.162,.004,s*.025],.004,ink,10,.004,2)
 }
 // Taper the last strip to a single point. Both faces follow the same
 // texture coordinates along the arc, including during the ring turn.
 const layers=[[0,0],[.045,.002],[.25,.008],[.75,.012],[.944,.009],[1,0]]
 const divisions=40
 for(let i=0;i<divisions;i++)for(const sign of [-1,1]){
  for(let j=0;j<layers.length-1;j++){
   const [u,z]=layers[j],[v,h]=layers[j+1]
   const face=[[i,u,z],[i,v,h],[i+1,v,h]]
   if(i+1<divisions)face.push([i+1,u,z])
   if(sign<0)face.reverse()
   let a=g.n
   g.face(face.map(([k,w,d])=>rubyPoint(k/divisions,w,d*sign)),0,7)
   for(const index of face.length===4?[0,1,2,0,2,3]:[0,1,2]){
    const [k,w]=face[index]
    g.v[a+6]=k/divisions;g.v[a+7]=w;g.v[a+8]=j/4;a+=10
   }
  }
 }
})
// Vertical lens for the hands. Widen it on narrow displays to keep the
// hook in frame without changing the player's world FOV or sensitivity.
function handLens(slot,aspect=16/9){
 if(slot===4)return showgunLens
 if(slot===0||slot===1)return 57*rad
 return (slot===2?57+6*(1-phase(aspect,4/3,1.68)):62)*rad
}

// Focal ratios relative to the imported lenses, independent of world zoom.
// Keep the original hip framing and move the eye onto the sights as we raise.
const hipFocal=1.109*1.15
const aimFocal=[1.49,1.77,hipFocal,1.31,1.63]
function viewOptics(p,aspect=16/9){
 const lens=handLens(p.slot,aspect)
 const aim=p.slot===2?0:p.slot===3?max(p.ads,p.uzoAim):p.ads
 const raised=phase(aim,0,.95)
 let gain=1-raised
 // Keep the original contact projection while hands are on a ledge.
 if(p.mantle){
  const t=p.mantle.t
  gain*=1-phase(t,0,.058)+phase(t,.73,1)
 }

 const x=p.slot===2?.017*(1-phase(aspect,4/3,1.6)):.007
 const y=-.022
 const eye=[x*gain,y*gain,-.004*gain]
 const focal=1+(hipFocal-1)*gain+(aimFocal[p.slot]-1)*raised
 return {cam:gain?[X,Y,Z,eye]:I,fov:2*Math.atan(tan(lens*.5)/focal)}
}

// Time, ring centre XYZ, wrist yaw/pitch/roll, handle turn, finger release,
// off-hand withdrawal. The track is compiled once. Harmonic tangents keep
// monotone sections moving through keys without overshooting grip limits.
function wristTrack(keys){
 const slopes=keys.map((k,i)=>k.map((v,j)=>{
  if(!i||i===keys.length-1)return 0
  const a=keys[i-1],b=keys[i+1],l=(v-a[j])/(k[0]-a[0]),r=(b[j]-v)/(b[0]-k[0])
  return l*r>0?2*l*r/(l+r):0
 }))
 return t=>{
  let i=0
  while(i<keys.length-2&&keys[i+1][0]<t)i++
  const a=keys[i],b=keys[i+1],dt=b[0]-a[0],u=clamp((t-a[0])/dt)
  const h=u*u*(3-2*u),j=u*(1-u)*dt
  const values=[]
  for(let c=1;c<a.length;c++)
   values.push(mix(a[c],b[c],h)+j*((1-u)*slopes[i][c]-u*slopes[i+1][c]))
  return values
 }
}
const knifeReady=[.113922,-.161815,-.624373, .055,-1.405,.03, 0,0,0]
// The relaxed fingers extend past the closed fist. Use one uniform
// scale for the complete left glove, keeping its finger weights intact.
const knifeOffhandScale=.936
const drawWrist=wristTrack([
 [0,   .264,-.368,-.576, -.18,-.39,-.36,2*PI,1,.71],
 [.105,.210,-.154,-.676, -.05,-.07,-.21,5.39,1,.89],
 [.202,.185,-.028,-.756, .02,.23,-.068,4.45,1,1],
 [.315,.17,-.015,-.784, .083,.067,.06,3.19,1,.98],
 [.427,.138,-.037,-.759, .144,-.22,.135,1.96,1,.83],
 [.555,.098,-.068,-.681, .119,-.621,.22,.525,1,.54],
 [.635,.083,-.112,-.641, .072,-.919,.17,.048,.86,.30],
 [.710,.088,-.151,-.615, .019,-1.142,.069,0,.06,.13],
 [.805,.106,-.179,-.608,-.007,-1.299,-.037,0,0,.03],
 [.932,.124,-.164,-.629,.005,-1.397,.017,0,0,0],
 [1,...knifeReady]
])
const inspectWrist=wristTrack([
 [0,...knifeReady.slice(0,6),2*PI,0,0],
 [.074,.137,-.179,-.643, .077,-1.263,-.069,2*PI,.05,.08],
 [.142,.137,-.098,-.703, .13,-.57,-.17,2*PI,1,.49],
 [.212,.144, .007,-.786, .17, .18, .09,4.98,1,.90],
 [.269,.159, .022,-.778, .06,-.16, .14,3.17,1,1],
 [.332,.097,-.006,-.722, .05,-.39, .31,1.25,1,.97],
 [.388,.016,-.052,-.634, .036,-.465, .43, .16,.96,.90],
 [.423,-.039,-.087,-.575,-.025,-.49, .47,0,.23,.86],
 [.465,-.073,-.092,-.550,-.056,-.57,.51,0,0,.82],
 [.565,-.111,-.084,-.529,-.116,-.38,.62,0,0,.76],
 [.705,-.095,-.071,-.521,-.181,-.225,.53,0,0,.69],
 [.778,-.065,-.084,-.539,-.115,-.51,.40,0,0,.61],
 [.922,.103,-.169,-.607,.024,-1.231,-.026,0,0,.035],
 [1,...knifeReady]
])
function knifePose(p,t){
 const d=1-clamp(p.equip/gear[2].draw),v=spinClock(p.spin),s=1-clamp(p.slash/gear[2].delay)
 let wrist=p.equip?drawWrist(d):p.spin?inspectWrist(v):knifeReady
 // A slash responds immediately. Ease the interrupted inspection into its
 // wind-up over the shortest arc and keep the fingers clear until the catch.
 if(p.cutFrom&&p.slash&&s<.31){
  wrist=inspectWrist(spinClock(p.cutFrom))
  const release=wrist[7],turn=wrist[6]>PI?wrist[6]-2*PI:wrist[6]
  for(let j=0;j<wrist.length;j++)wrist[j]=mix(wrist[j],knifeReady[j],phase(s,0,.31))
  wrist[6]=turn*(1-phase(s,0,.224))
  wrist[7]=max(wrist[7],release*(1-phase(s,.195,.31)))
 }
 const [x,y,z,yaw,pitch,roll,spin,open,follow]=wrist
 const swing=accent(s,.035,.322,1),pull=accent(s,0,.084,.184),trail=accent(s,.27,.52,.953)
 const breath=sin(2.37*t)*.002,step=p.pace*(.55+.45*p.boost)*(1-.75*follow)
 const angle=carryPhase(p),run=phase(p.rigRun||0,0,1)*phase(d,.36,.99)
 const stride=step*sin(angle),sweep=run*sin(angle-.33)
 const point=[x+.005*stride+.009*sweep-.021*run+.72*p.swayX-.267*swing+.036*pull,
  y+.003*cos(angle*2-.6)*step-.016*run+.72*p.swayY+breath+.094*swing-.041*trail-p.land*.014,
  z+.031*run+.012*sweep-.205*swing-.077*pull]
 const hand=frame(I,point,yaw-.265*swing+.17*trail+.103*run,pitch+.48*swing+.028*sweep,
  roll+.61*swing-.026*p.lean+.028*stride+.118*run+.11*p.slide-.185*pull+.12*trail)
 const other=frame(I,[-.191748-.009*stride-.01*sweep-.132*swing-.089*follow,
  -.152265+breath-.07*swing-.115*(1-phase(d,.018,.51))-.057*follow+.003*cos(2*angle+.5)*step-.02*run,
  -.515065-.046*follow-.018*sweep],-.97-.084*follow,.372+.03*stride-.12*open+.11*swing-.068*step,-.155+.095*follow-.12*open)
 for(let j=0;j<3;j++)other[j]=mul(other[j],knifeOffhandScale)
 return {hand,other,spin,open}
}
function knifeView(g,p,t){
 const {hand,other,spin,open}=knifePose(p,t)
 const pivot=frame(hand,O,0,0,spin)
 if(options.oldKnife)g.part(pivot,talon)
 else g.hands.part(pivot,fadeKnife)
 ringHand(g,hand,open)
 const left=[other[0],mul(other[2],-1),other[1],other[3]]
 // Fit the strap to the wrist, independent of the raised glove.
 const strap=pos(left,add([0,-.029,-.001],mul(leftAxis,.009)))
 strap[1]-=.0095
 sleeve(g,[-.551,-.335,-.227],strap,[0,1,.64])
 g.hands.loose=.18+.53*open+.27*p.pace
 g.hands.part(other,looseHand)
}
function firstPerson(g,p,t){
 if(p.slot===3)uzoView(g,p,t)
 else if(p.slot===2&&!options.butterfly)knifeView(g,p,t)
 else importedView(g,p,t)
}

// Keep contact points on the lip even when the view FOV changes. Project
// the hands into the separate first-person lens used for the arms.
function mantleView(g,p,clock,cam,fov,viewFov=handLens(p.slot)){
 if(p.slot===2&&!options.butterfly)return classicMantle(g,p,clock,cam,fov,viewFov)
 const m=p.mantle,t=m.t
 const lower=phase(t,0,.188)*(1-phase(t,.617,.996))
 if(t<.13||t>.73){
  firstPerson(g,p,clock)
  const dy=lower*.95
  for(let i=1;i<g.n;i+=10)g.v[i]-=dy
  for(const group of g.hands.parts.values())for(let i=0;i<group.count;i++)group.frames[i*12+10]-=dy
  return
 }
 const press=phase(t,.17,.335)*(1-phase(t,.46,.64))
 sampleRig(loadout.ring,'vault',1-press)
 matrices125(loadout.ring)
 const normal=[m.nx,0,m.nz],right=[-m.nz,0,m.nx]
 const scale=tan(viewFov*.5)/tan(fov*.5)
 const project=v=>[dot(cam[0],v)*scale,dot(cam[1],v)*scale,dot(cam[2],v)]
 for(const side of [-1,1]){
  const delay=side===1?.045:0
  const reach=phase(t,.13+delay,.274+delay),letGo=phase(t,.465+delay,.682+delay)

  const contact=reach*(1-letGo),fly=1-contact
  const center=[m.edgeX,m.h+.028,m.edgeZ]
  const at=add(add(center,mul(right,side*(.225+.056*fly))),mul(normal,-.034-.09*fly+side*.021))
  const fixed=project(sub(at,cam[3]))
  const origin=add(mul([side*.31,-.48,-.31],fly),mul(fixed,contact))
  origin[1]+=.048*sin(PI*reach)+.025*sin(PI*letGo)
  origin[2]=min(origin[2],-.055)
  const basis=[project(right),project(Y),mul(project(normal),-1),origin]
  const grip=frame(basis,O,-side*(.10+.17*fly),-.057+.47*fly,.02-.18*fly)
  const start=side<0?1:26
  transformArm(grip,start,start+25)
 }
 finishArms(g,I,1)
}

// Disks are perpendicular to the ray from the eye, exactly like targetShot.
function drillView(g,m,cam,t){
 const a=m.target
 if(!a)return
 const z=norm(sub(cam[3],a.at)),x=norm(cross(abs(z[1])>.999?X:Y,z)),y=cross(z,x)
 const f=[x,y,z,a.at],r=a.r
 const age=m.time-a.born
 const accent=age>a.limit*.72?0xff5229:[0x36ffdb,0x5ccaff,0xffc442][a.stage]||0x36ffdb
 for(const [scale,d,c] of [[1,0,0x0a1b2c],[.92,.004,accent],[.80,.008,0x113045],
    [.60,.012,0xf4fbff],[.52,.016,0x204356],[.28,.020,accent]]){
  g.rod(f,[0,0,d],[0,0,d+.002],r*scale,c,36,r*scale,3)
 }
 // Depleting outer arc follows simulation time even after a pause.
 const remaining=clamp(1-age/a.limit)
 const pt=i=>[sin(i*PI/16)*r*1.083,cos(i*PI/16)*r*1.083,.003]
 for(let j=0;j<remaining*32;j++)g.bar(f,pt(j),pt(min(j+1,remaining*32)),.052*r,.007,accent,0,3)
 const distance=r*(1.23+.34*(1-phase(age,0,.18)))
 for(let i=0;i<4;i++){
  const arm=frame(f,O,0,0,i*PI/2)
  g.box(arm,0,distance,0,.062*r,.24*r,.01,0x0b273b,0,3)
 }
}
function gateView(g,m,t){
 const a=m.route[m.splits.length]
 if(!a)return
 const next=m.route[m.splits.length+1]
 const f=frame(I,[a.x,a.y+.05,a.z]),color=0xff7f24
 if(next){
  const pad=frame(I,[next.x,next.y+.045,next.z])
  const spot=i=>[cos(i*PI/12)*next.r,0,sin(i*PI/12)*next.r]
  for(let i=0;i<24;i++)g.bar(pad,spot(i),spot(i+1),.061,.043,0x47ffe4,0,3)
  // Two directional chevrons on the current landing pad mark the exit.
  const path=frame(f,[0,.034,0],atan2(next.x-a.x,next.z-a.z))
  for(const s of [-1,1])for(const h of [-.35,.02])
   g.bar(path,[s*.32,0,h],[0,0,h+.31],.087,.034,0x47ffe4,0,3)
 }
 const point=(i,r,h)=>[cos(PI*i/16)*r,h,sin(PI*i/16)*r]
 for(let i=0;i<32;i++){
  g.bar(f,point(i,a.r,0),point(i+1,a.r,0),.085,.055,color,0,3)
  if(i%4===0)g.bar(f,point(i,a.r*.78,.015),point(i+1,a.r*.78,.015),.048,.036,0xf6f9fa,0,3)
 }
 const face=frame(f,[0,1.05+.10*sin(t*4),0],atan2(m.p.x-a.x,m.p.z-a.z))
 for(const side of [-1,1])for(const v of [0,.18]){
  g.bar(face,[side*.32,v+.22,0],[0,v,0],.08,.066,color,0,3)
 }
}
