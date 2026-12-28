// Mendirek • cargo port. Only the yard and its perimeter are ballistics surfaces.
function buildDock(g){
 const [W,D]=limits,iron=0x233342,blue=0x22576a,milk=0xd3d2c4,silver=0x84949c,
  black=0x16232a,paint=0xf59e26,red=0xbb4930,grit=0xaaa69d,light=0xffe9b5
 const B=(...a)=>g.box(...a),beam=(...a)=>g.bar(...a)
 const rod=(f,a,b,r,c,n=8)=>g.rod(f,a,b,r,c,n,r,2)
 const panel=(f,x,y,z,w,h,c,m=2)=>g.face([[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>pos(f,[x+i*w/2,y+j*h/2,z])),c,m)
 const sides=[[frame(I,[0,0,-D]),W],[frame(I,[0,0,D],PI),W],[frame(I,[-W,0,0],PI/2),D],[frame(I,[W,0,0],-PI/2),D]]
 function id(f,x,y,z,h,c){
  const p=frame(f,[x,y,z])
  for(const j of [-1,1]){
   panel(p,-.356*h,j*.415*h,0,.46*h,.17*h,c)
   panel(p,(-.356+j*.2)*h,0,0,.16*h,.77*h,c)
  }
  panel(p,.343*h,.415*h,0,.54*h,.17*h,c)
  g.face([[.44,.33],[.613,.33],[.32,-.5],[.135,-.5]].reverse().map(([x,y])=>pos(p,[x*h,y*h,0])),c,2)
 }
 function rail(f,x,y,z,w){
  for(let j=0;j<=Math.ceil(w/1.8);j++)B(f,x+w*(j/Math.ceil(w/1.8)-.5),y+.476,z,.045,.96,.045,iron)
  for(const dy of [.51,.96])B(f,x,y+dy,z,w+.036,.041,.041,dy>.6?paint:iron)
 }
 B(I,0,0,0,340,340,340,0,0,4)
 g.horizon=g.n
 // Stepped shipyard skyline with silos, maintenance gantries and truss cranes.
 const rand=rng(711)
 for(const [f,a] of sides){
  for(let j=-5;j<=5;j++){
   const x=j*7,h=4+rand()*8,z=-15-rand()*13
   B(f,x,h/2,z,7.4,h,7,0x82959b,0,9)
   B(f,x,h-.41,z,7.6,.74,7.2,iron)
   if(j%3===0){
    rod(f,[x,2,z],[x,h+3,z],2.46,milk,18)
    for(const y of [h+2,h+3])rod(f,[x,y,z],[x,y+.22,z],2.5,red,18)
    rod(f,[x,h,z],[x,h+5,z],.21,iron)
   }
  }
 }
 function crane(f,c){
  B(f,0,10.8,0,5.4,1.2,4.6,c)
  for(const s of [-1,1]){
   for(const u of [-1,1])beam(f,[s*4.6,0,u*3],[s*1.42,10.6,u*1.21],.82,.83,c)
   beam(f,[-3,5,s*2.1],[3,5,s*2.1],.52,.49,iron)
   beam(f,[-2.8,5,s*2.1],[1.4,10.4,s*1.25],.24,.24,c)
   beam(f,[-4.8,13,s*.66],[.1,18.6,s*.66],.29,.33,c)
   for(const x of [7,15.6])rod(f,[.1,18.65,s*.66],[x,13.84,s*.66],.042,black,5)
   for(const y of [12.52,13.84])B(f,5.55,y,s*.66,22,.22,.18,c)
   for(let j=0;j<16;j++)beam(f,[-5.5+j*1.375,12.52+1.32*(j%2),s*.66],[-5.5+(j+1)*1.375,13.84-1.32*(j%2),s*.66],.094,.094,c)
   rod(f,[11.6,12.47,s*.31],[11.6,7.2,s*.16],.032,black,5)
  }
  B(f,0,18.52,0,.36,.41,1.65,black)
  B(f,11.6,12.57,0,1.45,.56,1.57,iron)
  B(f,11.6,7.26,0,.69,.74,.51,paint,.1)
  rod(f,[11.6,7,0],[11.6,6.58,0],.095,iron)
  B(f,-4.9,12.11,0,2.9,2.52,2.95,iron)
  B(f,-4.9,12.76,0,2.92,.37,2.97,c)
  B(f,0,12.09,0,3.8,2.44,3.1,c)
  B(f,1.76,12.27,.72,2,1.18,2.61,0x354957,0,10)
  B(f,1.76,12.93,.72,2.23,.16,2.71,milk)
  rail(f,.42,11.4,2.2,5.7)
 }
 crane(frame(I,[-15,0,-28],-.2),0xef8623)
 crane(frame(I,[29,0,15],2.09),0xcb5629)
 // Buildings are set back behind the yard edge. Alternate open and enclosed bays.
 for(const [i,[wall,a]] of sides.entries()){
  for(let j=-1;j<=1;j++){
   const f=frame(wall,[j*(a*2/3),0,-2.6]),w=a*2/3-.08
   const h=(i<2?[5.8,8.3,6.8]:[5.2,4.1,8.2])[(i+j+4)%3]
   const col=j===0?blue:j>0?0x72858a:0xb7bbb5
   B(f,0,h/2,-3,w,h,6,col,0,9)
   B(f,0,h,-3,w+.21,.23,6.85,iron)
   B(f,0,h-.27,.018,w,.19,.08,j===0?paint:milk)
   B(f,0,h-1.08,.08,w-.65,1.26,.22,iron)
   panel(f,0,h-1.08,.196,w-.83,1.04,0x49637a,10)
   B(f,0,h-1.78,.29,w,.1,.75,silver)
   if(h>5){
    B(f,w*.24,h+.36,-1.4,2.51,.94,1.92,silver)
    panel(f,w*.24,h+.41,-.43,2.11,.51,iron,12)
    B(f,-w*.32,h+.99,-1,.075,2,.075,iron)
    B(f,-w*.32,h+2,-1,.105,.17,.105,0xff5426,0,3)
    const v=frame(f,[-w*.39,h-.18,.4])
    for(const s of [-1,1])rod(v,[s*.29,-h+.2,0],[s*.29,.89,0],.041,paint)
    for(let q=0;q<h-1;q+=.36)B(v,0,.72-q,0,.6,.046,.063,paint)
   }
   if(j===0||h>7){
    const k=h-2
    B(f,0,k-.1,1.02,w,.18,2.16,iron)
    B(f,0,k-.19,2.06,w,.28,.11,silver)
    rail(f,0,k,2,w-.12)
    for(const x of [-4,0,4])beam(f,[x,k-1.33,0],[x,k-.1,1.85],.15,.15,iron)
    if(k>3.8)id(f,.6,k-.95,.06,1.34,milk)
   }
   for(const x of [-w/2+.26,w/2-.26])rod(f,[x,0,.16],[x,h,.16],.106,iron)
  }
  if(i>1)for(let k=0;k<2;k++){
   const y=3.95+.47*k
   rod(wall,[-a,y,-.81],[a,y,-.81],.183,k?red:grit,12)
   for(let q=-a;q<a;q+=3)rod(wall,[q,y,-.81],[q+.11,y,-.81],.226,iron)
  }
 }
 // A loading apron extends beyond the end railings.
 B(I,0,-.6,0,2*W+5,1.04,2*D+6,0x626e70,0,2)
 const start=g.n
 B(I,0,-.41,0,2*W+.45,.82,2*D+.45,0xb6b2aa,0,1)
 for(const [i,[f,a]] of sides.entries()){
  const high=i<2?2.88:2.53
  const width=i<2?2*a-6.12:2*a
  if(i<2)for(const s of [-1,1]){
   B(f,s*(a-1.53),.24,-.3,3.06,.48,.6,grit)
   B(f,s*(a-1.53),.51,-.3,3.06,.06,.6,iron)
   for(const x of [a-3,a-2,a])B(f,s*x,.8,-.3,.068,.62,.068,iron)
   for(const y of [.74,1.05])B(f,s*(a-1.53),y,-.3,3.06,.06,.063,paint)
  }else{
   // Projecting control booth and glazing on the side bays.
   B(f,4,4.26,-1.09,7.42,3.34,2.16,blue,0,9)
   B(f,4,5.13,.024,7.55,1.09,.21,iron)
   panel(f,4,5.13,.135,7.31,.94,0x4d687b,10)
   B(f,4,5.91,.116,7.8,.18,.61,iron)
   B(f,4,4.51,.118,7.64,.081,.31,paint)
   for(const q of [1,3,5,7])B(f,q,5.14,.153,.06,1.14,.084,iron)
  }
  B(f,0,high/2,-.39,width,high,.78,grit)
  B(f,0,high,-.36,width,.13,.84,iron)
  panel(f,0,.48,.004,width,.95,blue)
  panel(f,0,.985,.006,width,.062,milk)
  for(let j=-2;j<=2;j++){
   const x=j*7
   if(x-3.45>-width/2)B(f,x-3.45,high/2,.015,.24,high,.16,silver)
   if((i+j)%2===0){
    B(f,x,1.31,.018,5.14,2.62,.10,iron)
    panel(f,x,1.25,.073,4.8,2.5,j===0?blue:0x6d7a7e,12)
    B(f,x,2.63,.16,5.45,.17,.6,iron)
    B(f,x,2.54,.37,1.73,.069,.066,light,0,3)
    for(const u of [-1,1]){
     B(f,x+u*2.59,.57,.09,.17,1.14,.22,paint)
     for(let r=0;r<3;r++)panel(f,x+u*2.59,.18+.32*r,.204,.168,.16,black)
    }
   }else{
    panel(f,x-1,1.78,.012,.95,.69,milk)
    panel(f,x-1,1.96,.014,.94,.2,red)
    for(let j=0;j<3;j++)panel(f,x-1,1.74-j*.08,.015,.69,.042,iron)
    panel(f,x+1.52,1.85,.012,1.6,.76,iron,12)
   }
  }
 }
 // Shape each pad from the same footprint used by collision and vault checks.
 cover.forEach(([x,z,w,d,h,high,cut,style],i)=>{
  const f=frame(I,[x,0,z]),plan=footprint(w,d,cut),concrete=style==='ashlar'||style==='ruin'
  const color=concrete?0xb0afa7:cut?blue:[0x465967,0xa55138,0x376378,0x476a70][i%4]
  function band(lo,hi,c,m){
   const down=plan.map(([u,v])=>pos(f,[u,lo,v])),up=plan.map(([u,v])=>pos(f,[u,hi,v]))
   if(hi===h)g.face(up,c,2)
   for(let k=0;k<plan.length;k++){
    const j=(k+1)%plan.length
    g.face([down[k],down[j],up[j],up[k]],c,m)
   }
  }
  band(0,.112,iron,2)
  band(.112,h-.142,color,concrete?0:cut?2:9)
  band(h-.142,h-.081,high?paint:cut?milk:concrete?blue:color,2)
  band(h-.081,h,concrete?grit:iron,2)
  for(let k=0;k<plan.length;k++){
   const [ax,az]=plan[k],[bx,bz]=plan[(k+1)%plan.length],l=hypot(bx-ax,bz-az)
   const side=frame(f,[(ax+bx)/2,0,(az+bz)/2],Math.atan2(az-bz,bx-ax))
   if(concrete){
    panel(side,0,.42,.002,l,.36,blue)
    panel(side,0,.657,.003,l,.045,milk)
    if(l>2.4){
     for(const v of [-1,1])for(const y of [.164,h-.27])panel(side,v*(l/2-.29),y,.005,.064,.064,iron)
     if(h>2.1){
      panel(side,0,1.75,.004,.82,.53,iron)
      panel(side,0,1.78,.005,.68,.34,paint)
      for(let n=0;n<3;n++)panel(side,-.11+n*.11,1.78,.006,.039,.21,black)
     }
    }
   }else if(cut){
    panel(side,-l/2+.053,h/2,.003,.078,h-.26,iron)
    if(k%2){
     panel(side,0,.46,.004,l*.7,.38,iron,12)
     panel(side,0,h-.32,.005,l*.68,.067,paint)
    }else if(l>.62){
     if(h>1.5)id(side,0,h*.57,.005,.68,milk)
     else panel(side,0,.51,.004,.36,.16,paint)
    }
   }else{
    for(const s of [-1,1]){
     panel(side,s*(l/2-.065),h*.5,.005,.129,h-.04,iron)
     for(const y of [.074,h-.074]){
      panel(side,s*(l/2-.081),y,.007,.16,.144,silver)
      panel(side,s*(l/2-.081),y,.009,.082,.066,black)
     }
    }
    if((k%2===1)===(w>d)){
     panel(side,0,h/2,.003,.028,h-.18,black)
     for(const u of [-1,1]){
      const xp=u*l*.22
      B(side,xp,h/2,.023,.032,h-.16,.039,silver)
      for(const y of [.21,h-.215])B(side,xp,y,.042,.091,.058,.054,iron)
      B(side,xp-u*.09,.408,.043,.235,.04,.038,silver)
     }
    }else{
     panel(side,l/2-.34,h-.305,.013,.252,.163,paint)
     for(let a=0;a<3;a++)panel(side,-l/2+.41,h-.233-a*.068,.012,.326-a*.031,.033,milk)
     if(l>1.88){
      panel(side,-l/2+.37,.287,.007,.43,.207,iron)
      for(let j=0;j<9;j++)panel(side,-l/2+.206+j*.04,.285,.01,j%3?.012:.026,.115,milk)
     }
    }
   }
  }
 })
 buildCrossings(g)
 // A single pair of printed shutter panels, with simple impact planes.
 const signs=sides.slice(0,2).map(([f],i)=>frame(f,[7*i,1.46,.089]))
 const mark=g.n
 for(const f of signs)panel(f,0,0,0,3.77856*wordScale,1.022*wordScale,iron)
 indexSurfaces(g,start)
 g.n=mark
 for(const f of signs)g.part(f,wallWordmark)
}
