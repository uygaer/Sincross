// Aretias • a compact archaeological garden, with open sea to the north
// and a broken curtain wall facing the wooded mainland.
function buildAretias(g,e){
 const {W,D,B,R,pick,bar,panel,tree,bush,rock,ridge,pad,edges,timber,metal,pale,brass}=e
 const chalk=0xc2b49a,stone=0x928779,laurel=0x315449,moss=0x748246
 for(let i=0;i<3;i++)ridge(frame(I,[0,0,-131+i*24]),172,12-i*3,11-i,[0x698093,0x496777,0x3c5e5a][i])
 ridge(frame(I,[117,0,-45],-1.14),91,4,7,0x566c71)
 // Give the mainland roofs a continuous bank down to the water.
 const bank=(x,row)=>[x,[-1.48,-1.31,-1.32,-2.86][row],
  [-88,-76,-63,-60+1.45*sin(x*.21)][row]]
 for(let x=-72;x<72;x+=4)for(let j=0;j<3;j++){
  g.face([bank(x,j+1),bank(x+4,j+1),bank(x+4,j),bank(x,j)],j===2?stone:0x5d7048,j===2?35:38)
 }
 // The island shelf carries the excavation, groves and outer ruins.
 // Leave the landing and the lighthouse channel open.
 B(I,0,-1.51,-D-5.42,2*W+16,2.96,10.84,0x716e50,0,35)
 for(const s of [-1,1]){
  B(I,s*(W+3.78),-1.61,0,7.56,3.03,2*D+.04,0x727451,0,35)
  for(let j=0;j<10;j++){
   const edge=k=>[s*(W+7.54),-.11,-D+4*k]
   const toe=k=>[s*(W+9.6+.83*sin(k*3.6)),-2.78,-D+4*k]
   g.face([edge(j),edge(j+1),toe(j+1),toe(j)],stone,35)
  }
 }
 B(I,-14,-1.44,D+2.01,6.5,2.8,4.7,stone,0,35)
 B(I,-12.1,-.12,D+.79,.47,.4,.46,chalk,0,31)
 // Rocky southern shore and a small band of terracotta rooftops.
 for(let i=0;i<82;i++){
  const x=R()*123-61,z=-64-R()*11,h=.62+R()*1.85
  B(I,x,h/2-1.54,z,1.1,h+.32,1.01,pick([0xb1a599,0xf3e2ce,0xc9bba2]),0,37)
  B(I,x,h-1.36,z,1.19,.19,1.16,0xa56148)
 }
 for(let i=0;i<57;i++){
  const a=i*2.399,x=sin(a),z=cos(a),s=(1+R()*.34)/max(abs(x)/(W+3.6),abs(z)/(D+3.1))
  if(z>.56&&abs(x)<.68)continue
  const bankZ=z*s<-D&&abs(x*s-11.31)<7?min(-D-9,z*s):z*s
  rock(x*s,-1.11+R()*.62,bankZ,1.6+R()*1.5,2.5+R(),2.1+R(),pick([0x9c9991,0x737579,0x8f8983]))
 }
 for(let i=0;i<15;i++){
  const x=i%2?-17+R()*6:13+R()*6
  rock(x,-2,D+2.86+R()*7,1.41+R(),1.45,1.2+R(),0x797977)
 }
 // Laurel and acacia groves leave a view between groups of trees.
 for(const s of [-1,1]){
  for(let i=0;i<13;i++){
   const z=-18+2.77*i+R(),x=s*(W+3.15+R()*4)
   if(i===4||i===5||i===11)continue
   tree(x,-.8,z,4.8+R()*4.5)
   bush(s*(W+2.65),-.14,z,1.07+R()*.6)
  }
  for(let i=0;i<7;i++){
   const x=s*(7+1.85*i)
   // Keep the canopy outside the canvas and the pottery display.
   const nearDig=x>5&&x<17,depth=R()*3
   tree(x,-.9,-D-(nearDig?8.9+depth*.48:3+depth),5+R()*6)
   bush(x,-.18,-D-(nearDig?7.54:2.45),1.1+R()*.38)
  }
 }
 // The standing wall has two narrow arched openings and a fractured crown.
 function watchwall(f,h){
  const wall=(u,v,w,d,c=stone)=>B(f,u,v,0,w,d,1.19,c,0,30)
  wall(0,1.61,6.46,5.22)
  for(const s of [-1,1]){
   wall(s*2.25,5.17,1.96,1.91)
   wall(s*2.975,3.02,.57,7.32,0x928579)
   for(const side of [-1,1])B(f,s*.96+side*.352,5.13,.625,.129,1.93,.118,chalk,0,31)
   B(f,s*.96,4.211,.602,.94,.136,.26,chalk)
   const top=frame(f,[s*.96,6.09,0])
   for(let j=0;j<9;j++){
    const p=(k,r)=>[cos(k*PI/9)*r,sin(k*PI/9)*r*1.44]
    const a=p(j,.318),b=p(j+1,.318)
    g.prism(top,[a,[a[0],.86],[b[0],.86],b],1.19,stone,30)
    g.prism(top,[a,p(j,.466),p(j+1,.466),b],1.41,j===4?pale:chalk,31)
   }
  }
  wall(0,5.56,1.28,2.71)
  for(const s of [-1,1])wall(s*2.24,6.531,1.93,.841)
  for(let j=0;j<18;j++){
   const x=(j-8.5)*.36,dy=.41+R()*.67+.41*sin(j*.8)
   B(f,x,6.89+dy*.5,0,.361,dy,1.21,stone,0,30)
   if(j%3===0)rock(...pos(f,[x,6.88+dy,0]),.29,.32,.38,0x8e8676)
  }
  tree(...pos(f,[-2.29,6.81,0]),h,true)
  for(const x of [2.83,2.34,-2.35])bush(...pos(f,[x,6.59,.45]),.53)
 }
 watchwall(frame(I,[-3.26,-.13,-22.4],.12),3.4)
 for(const [x,z,a] of [[-14,D+2.66,-.43],[18,-D-3.1,1.91],[W+2.9,12,-1.4]]){
  const f=frame(I,[x,0,z],a)
  for(let i=0;i<8;i++){
   const h=2.4+1.31*cos(i*.62)+R()*.61
   B(f,i*.55-1.92,h*.5-.35,0,.551,h+.7,1.4,stone,0,30)
   rock(...pos(f,[i*.55-1.93,h,.05]),.39,.44,.75,stone)
  }
 }
 // An old landing, a mooring ladder and the three supports of Hamza Taşı.
 for(const x of [-8.6,-7.2,-6.1,14]){
  rock(x,-2.19,D+3+R()*3,.91+R()*.64,1.55,.91+R()*.44,0x716c66)
 }
 const pier=frame(I,[8,-1.08,D+3.6],.14)
 for(const s of [-1,1])B(pier,s*.98,-.16,-.04,.165,.22,6.94,timber,0,32)
 B(pier,0,-.19,3.48,2.31,.31,.16,timber,0,32)
 for(let i=0;i<22;i++)B(pier,0,0,i*.31-3.28,2.41,.12,.298,timber,0,32)
 for(const s of [-1,1])for(const u of [-3,-.2,3]){
  g.rod(pier,[s*1.09,-2,u],[s*1.09,.62,u],.112,0x634230,9)
  for(let n=0;n<3;n++)g.rod(pier,[s*1.09,.28+.06*n,u],[s*1.09,.326+.06*n,u],.125,pale,9)
 }
 for(const u of [-.35,.35])B(pier,u,-.38,3.53,.054,1.6,.066,steel)
 for(let j=0;j<4;j++)B(pier,0,.17-j*.36,3.53,.75,.051,.072,steel)
 rock(W+4.05,-.1,7,4,3.6,4,0x86837b)
 for(let i=0;i<3;i++)rock(W+3.44+cos(i*2.095)*.96,1.67,7+sin(i*2.095),.59,1.9,.49,0x786f65)
 rock(W+3.49,2.96,7,1.54,1.62,1.71,0x999082)
 // Ferns grow on the exterior ledges. Keep all leaves out of walkable lanes.
 const vines=[]
 function ivy(f,x,y,span,n){
  for(let k=0;k<n;k++){
   const u=x+(R()-.5)*span,len=2+Math.floor(6*R())
   for(let j=0;j<len;j++){
    const tx=u+sin(k+2.4*j)*.049,ty=y-j*.085
    const a=frame(f,[tx,ty,.026+R()*.032],.07,.12,(R()-.5)*1.18)
    g.face([[0,-.102,0],[.068,.018,0],[.038,.068,0],[-.066,.023,0]].map(v=>pos(a,v)),pick([0x627930,0x4f6e2a,0x395821,0x8e963c]))
   }
  }
 }
 // A reversible canvas sunshade and earthenware at the dig, off the
 // playable roof line. The support stays are anchored beyond the parapet.
 const dig=frame(I,[11.31,.1,-D-3.12],-.07)
 B(dig,0,-.17,0,8.92,.34,4.64,0xb19d79,0,31)
 for(const side of [-1,1])for(const v of [-1,1]){
  const q=[side*3,3.77+.91*side*v,2.13*v]
  g.rod(dig,[q[0],-.53,q[2]],q,.069,timber,9)
  bar(dig,q,[side*4.31,0,2.22*v],.028,.028,0x70543b)
 }
 const cloth=(u,v)=>pos(dig,[u*3*(.89+.11*v*v),3.73+u*v*.91-.4*(1-u*u)*(1-v*v),v*2.13*(.89+.11*u*u)])
 for(let i=-6;i<6;i++)for(let k=-5;k<5;k++){
  const a=i/6,b=k/5
  g.face([cloth(a,b),cloth(a,b+.2),cloth(a+1/6,b+.2),cloth(a+1/6,b)],0xe1c48d)
 }
 for(let i=0;i<6;i++){
  const x=-2.35+i*.91,h=.88+R()*.58
  for(const [a,b,u,v] of [[0,.21,.18,.31],[.21,.71,.31,.37],[.71,.88,.37,.212],[.88,1,.181,.214]]){
   g.rod(dig,[x,a*h,1.71],[x,b*h,1.71],u,0xa35937,14,v)
  }
  g.rod(dig,[x,h,1.71],[x,h+.018,1.71],.161,0x37261e,12)
 }
 // Restoration of the abbey gate. The scaffold follows the standing wall,
 // leaving the centre of the lintel and both arched windows visible.
 const gate=frame(I,[4.21,-.42,-D-3.4],-.15),rand=rng(1453)
 for(const s of [-1,1]){
  const x=s*2.28
  B(gate,x,2.36,0,1.32,5.12,1.78,stone,0,30)
  for(const [y,w,h] of [[.81,1.6,.34],[4.65,1.5,.27],[4.93,1.67,.14]]){
   B(gate,x,y,0,w,h,2,chalk,0,31)
  }
  for(let k=0;k<3;k++)B(gate,x+(k-1)*.37,2.88,.914,.278,3.24,.16,0xc4ae8d,.057,31)
  B(gate,s*2.65,6.06,0,.59,2.18,1.8,stone,0,30)
 }
 for(let j=0;j<17;j++){
  const a=PI*j/17,b=PI*(j+1)/17
  const point=(u,r)=>[r*cos(u),5+r*sin(u)]
  const r=j===8?2.57:2.39
  g.prism(gate,[point(a,1.62),point(a,r),point(b,r),point(b,1.62)],j===8?2.1:1.91,j===8?chalk:j%2?0xbca582:0xcdbb9d,31)
  g.prism(gate,[point(a,r),[r*cos(a),7.79],[r*cos(b),7.79],point(b,r)],1.7,stone,30)
 }
 for(let j=-6;j<=6;j++){
  const h=.16+rand()*.57+.22*cos(j)
  B(gate,j*.452,7.79+h/2,0,.452,h,1.55,stone,0,30)
 }
 for(const x of [-2.1,-1.61,1.72])bush(...pos(gate,[x,7.87,.27]),.74)
 const staging=frame(I,[-5.26,0,-D-1.28],.12)
 for(let k=-1;k<=1;k++){
  for(const z of [-.48,.48])B(staging,k*2.31,3.61,z,.115,7.74,.115,timber,0,33)
  for(const y of [1.86,4.28,6.7]){
   B(staging,k*2.31,y,0,.135,.161,1.49,timber,0,32)
   for(const v of [-1,1])B(staging,k*2.31,y+v*.131,.48,.141,.084,.143,0xceb48b)
   if(k!==1){
    const x=k*2.31
    for(const v of [0,1])bar(staging,[x,y-.06-v*2.27,.565],[x+2.31,y-2.33+v*2.27,.565],.088,.087,0x7b593a)
   }
  }
 }
 for(const y of [1.86,4.28,6.7]){
  for(let k=-2;k<=2;k++)B(staging,0,y+.129,k*.25,5.42,.091,.235,0xab7347,0,32)
  B(staging,0,y+.901,.48,4.99,.076,.083,timber)
 }
 B(staging,1.9,7.35,.19,4.3,.18,.16,timber)
 bar(staging,[2.28,6.41,.19],[3.37,7.34,.19],.14,.14,0x644128)
 g.rod(staging,[3.8,7.15,.06],[3.8,7.15,.32],.21,metal,12)
 for(const v of [-1,1]){
  bar(staging,[3.8+v*.18,7.16,.18],[3.8+v*.18,4.48,.18],.032,.032,pale)
  bar(staging,[3.8+v*.18,4.48,.18],[3.8+v*.52,3.79,.18],.032,.032,pale)
 }
 B(staging,3.8,3.46,.18,1.17,.67,.84,0x976539,0,33)
 for(const y of [3.18,3.73])B(staging,3.8,y,.18,1.21,.099,.91,metal)
 // Small navigation beacon on the detached rocks beyond the landing.
 const light=frame(I,[19,-2.4,D+14],-.37)
 for(let i=0;i<7;i++)rock(...pos(light,[cos(i)*2.2,1.08,sin(i)*2.13]),2.51,2.13,2.64,0x736c61)
 for(const [a,b,u,v,c] of [[0,2.2,2.4,1.6,stone],[2.2,5,1.53,1.19,pale],[5,6.3,1.19,1.04,0xa73425],[6.3,7.7,1.04,.88,pale],[7.7,8,1.43,1.43,metal],[8,9.18,.76,.76,0xffd186],[9.18,9.84,1,.16,0xa83724]]){
  g.rod(light,[0,a,0],[0,b,0],u,c,14,v,c===stone?30:c===0xffd186?3:0)
 }
 for(let j=0;j<12;j++){
  const f=frame(light,[0,8,0],j*PI/6)
  for(const z of [.77,1.32])B(f,0,.567,z,.066,1.15,.066,metal)
  B(f,0,1.09,1.32,.728,.057,.067,metal)
 }
 // A compass rose cast into each broad facet of the covered cisterns.
 function compass(face,y,r){
  const f=frame(face,[0,y,0])
  g.rod(f,[0,0,.006],[0,0,.045],r,brass,16)
  g.rod(f,[0,0,.045],[0,0,.052],r*.86,laurel,16)
  for(let k=0;k<8;k++){
   const a=frame(f,[0,0,.054],0,0,PI*k/4),h=(k%2?.48:.79)*r
   for(const s of [-1,1]){
    const pts=[[0,.025,.025],[s*.151*r,.17*r,0],[0,h,0]]
    g.face((s>0?pts:pts.reverse()).map(v=>pos(a,v)),s>0?pale:brass)
   }
  }
 }
 // Low level of the site, arch flanks and exterior wall.
 const start=g.n
 edges()
 for(const s of [-1,1]){
  const f=frame(I,[s*W,0,0],-s*PI/2)
  B(f,0,.91,-.61,D*2,2.18,1.22,stone,0,30)
  B(f,0,2.03,-.61,D*2,.126,1.28,chalk,0,31)
  for(const [x,h] of [[-9,4.5],[4,5.63]]){
   B(f,x,(h+2)*.5,-.61,6.03,h-2,1.2,stone,0,30)
   B(f,x,h,-.59,6.11,.19,1.32,chalk,0,31)
   for(let j=-1;j<=1;j++){
    panel(f,x+j*1.52,h-.96,.018,.326,.823,0x272b28)
    B(f,x+j*1.52,h-.517,.031,.61,.216,.189,pale,0,31)
    B(f,x+j*1.52,h-1.397,.03,.506,.087,.151,pale)
   }
   for(let i=-4;i<=4;i++){
    const a=R()*.5+.13
    B(f,x+i*.661,h+.054+a/2,-.61,.657,a,1.137,stone,0,30)
   }
   vines.push([f,x+2.14,h-.1,.86,9])
  }
 }
 // The cover silhouettes keep their original dimensions, including the
 // beveled wells. Wooden conservator's lids are solid traversal surfaces.
 cover.forEach(([x,z,w,d,h,high,cut,style],i)=>{
  const f=frame(I,[x,0,z]),old=style==='ruin'||style==='ashlar',well=!!cut
  const wood=!old&&!well,colour=old?pick([0x948a7a,0xafa18d,0xa59a87]):0x9d9279
  const sides=pad(f,w,d,h,cut,[[.14,0x726958,30],[h-.155,wood?0x98643e:colour,wood?33:30],[h-.105,wood?metal:0x706a57,2],[h,wood?0xb78654:chalk,wood?32:31]],[wood||well?0xb28256:chalk,wood||well?32:31])
  for(const [face,l,j] of sides){
   if(wood&&(style==='cargo'||i===10||i===4)){
    // Bound transport cases. Keep hardware inside the vault lip.
    const field=i===4?0x48605b:0x666746
    panel(face,0,h*.5,.007,l-.027,h-.31,field,33)
    for(const s of [-1,1]){
     const u=s*(l*.32)
     B(face,u,h*.5,.026,.104,h-.028,.046,0x322c25)
     B(face,u,h*.5,.052,.061,h-.024,.013,0xc3975d)
     B(face,u,h*.47,.064,.155,.19,.023,metal,.019)
     panel(face,u,h*.47,.078,.098,.069,brass)
     for(const y of [.11,h-.11]){
      B(face,s*(l/2-.108),y,.027,.215,.17,.074,metal,.021,2)
      panel(face,s*(l/2-.15),y,.066,.04,.04,pale)
     }
    }
    B(face,0,h*.51,.018,.51,.28,.036,0x322f28,.044)
    for(const s of [-1,1])B(face,.157*s,h*.49,.055,.045,.122,.042,brass)
    B(face,0,h*.457,.071,.352,.046,.044,brass)
    if(h>1.71){
     B(face,0,h*.76,.025,l,.129,.052,timber,0,32)
     panel(face,0,h*.314,.011,.76,.44,laurel)
     emblem(g,frame(face,[-.034,h*.314-.108,.019]),.425)
    }
   }else if(wood){
    for(const s of [-1,1]){
     B(face,s*(l*.5-.102),h/2,.016,.145,h-.014,.042,timber,0,33)
     B(face,0,h/2+s*(h*.5-.19),.034,l,.116,.05,0xb48757,0,32)
     for(const v of [-1,1])panel(face,s*(l*.5-.104),h/2+v*(h/2-.19),.061,.074,.076,metal)
    }
    if(l>1.8){
     const count=Math.ceil(l/2.5)
     for(let a=0;a<count;a++){
      const u=l*(a/count-.5)+.18,v=l*((a+1)/count-.5)-.18
      bar(face,[u,.255,.022],[v,h-.251,.022],.055,.119,0x805636,0,32)
     }
    }
    if(l>1.6){
     for(const dir of [-1,1]){
      const u=dir*(l*.5-.18)
      B(face,u,.178,.072,.256,.146,.026,metal)
      B(face,u,h-.186,.072,.256,.146,.026,metal)
      for(const y of [.178,h-.186])panel(face,u,y,.087,.054,.054,brass)
     }
     panel(face,l*.5-.404,h*.5,.066,.382,.28,laurel)
     emblem(g,frame(face,[l*.5-.424,h*.5-.061,.074]),.242)
    }
   }else if(well){
    if(j%2===0&&l>.68){
     compass(face,h*.49,min(.456,l*.38,h*.29))
     for(const s of [-1,1])B(face,0,h*.5+s*(h*.5-.19),.018,l,.054,.039,brass,0,2)
    }else B(face,0,h-.199,.017,.102,.291,.032,metal)
   }else{
    if(l>1.79&&h>1.53&&j%2===0){
     for(const s of [-1,1])B(face,s*(l*.5-.157),h*.5,.013,.251,h-.184,.048,0xb2a58a,0,31)
     if(style!=='ashlar'){
      panel(face,0,h*.51,.036,.65,1.51,laurel)
      panel(face,0,h*.51-.65,.038,.65,.043,brass)
      emblem(g,frame(face,[-.033,h*.51-.135,.048]),.388)
     }
    }
    if(l>1.7){
     vines.push([face,j%2?-l*.27:l*.29,h-.071,l*.30,14])
     if(h>1.76&&j%2){
      // Alternating limestone and fired brick window surrounds.
      const count=l>4.5?3:1
      for(let k=0;k<count;k++){
       const f=frame(face,[(k-(count-1)/2)*1.48,h*.539,.008])
       panel(f,0,-.043,.001,.632,.975,0x534d42,30)
       B(f,0,-.553,.046,.931,.128,.108,chalk,0,31)
       for(const v of [-1,1])B(f,v*.379,-.043,.022,.119,.975,.063,chalk,0,31)
       for(let u=0;u<9;u++){
        const a=PI*u/9,b=PI*(u+1)/9
        const arch=(t,r)=>[cos(t)*r,.441+sin(t)*r]
        g.prism(f,[arch(a,.312),arch(a,.478),arch(b,.478),arch(b,.312)],.116,u%2?0x9c6243:chalk,31)
       }
      }
     }
    }
   }
   if(high)panel(face,0,h-.126,.041,min(l*.78,.58),.067,0xeeb543)
  }
 })
 for(const [x,z] of arcades){
  const f=frame(I,[x,3.062,z])
  for(let j=0;j<15;j++){
   const a=j*PI/15,b=(j+1)*PI/15
   const edge=(u,r)=>[r*cos(u),(r+.04)*sin(u)]
   const p=edge(a,1.2),q=edge(b,1.2),u=edge(a,1.51),v=edge(b,1.51)
   g.prism(f,[p,u,v,q],j===7?1.59:1.48,j===7?pale:pick([0xcbb799,0xbca486,0xbda382]),31)
   g.prism(f,[u,[u[0],1.666],[v[0],1.666],v],1.39,stone,30)
  }
  B(f,0,1.722,0,3.07,.112,1.54,pale,0,31)
  for(const s of [-1,1]){
   B(f,s*1.798,-.105,0,1.267,.187,1.68,chalk,0,31)
   for(const v of [-1,1])vines.push([frame(f,[0,0,.783*v],v>0?0:PI),s*1.178,1.771,.622,9])
  }
 }
 e.finish(start,-2.64,1.24)
 for(const [f,x,y,z] of [[gate,1.88,7.97,.93],[gate,-2.53,7.87,.91],[gate,-.22,7.95,.86],[gate,2.31,5.03,1.02]]){
  ivy(frame(f,[x,y,z]),0,0,.92,17)
 }
 for(const v of vines)ivy(...v)
 // Rubble and wild herbs stay against masonry and below ankle height.
 for(const [x,z,w,d,h,,cut,style] of cover){
  if(cut||!style)continue
  for(let i=0;i<3;i++){
   const edge=i%2?1:-1,dx=(R()-.5)*w*.76
   for(let n=0;n<10;n++){
    const u=x+dx+(R()-.5)*.376,v=z+edge*(d/2+.014+.069*R())
    const a=frame(I,[u,.002,v],R()*6.28)
    g.face([[-.028,0,0],[.028,0,0],[.05,.028+R()*.139,.035]].map(t=>pos(a,t)),pick([0x536322,0x636d36,0x7d8645]))
   }
  }
 }
}
const launchBoat=cached(g=>{
 const hull=0x194865
 for(const s of [-1,1]){
  const side=[[0,-.3,3],[1.06,-.3,1.5],[1.01,-.3,-2.63],[0,-.3,-2.63]]
  for(let j=0;j<3;j++){
   const q=(k,y)=>[side[k][0]*s*(1+y*.34),y,side[k][2]*(1+y*.13)]
   for(const [lo,hi,c] of [[-.38,.44,hull],[.44,.54,ivory],[.54,.69,0xc44834]])g.face([q(j,lo),q(j,hi),q(j+1,hi),q(j+1,lo)],c)
  }
 }
 g.box(I,0,.62,-.31,1.94,.091,4.17,ivory)
 g.box(I,0,1.047,-.42,1.79,.96,2.56,ivory,.16)
 g.box(I,0,1.31,-.42,1.8,.47,2.58,hull,.07,34)
 for(const s of [-1,1])g.box(I,s*.87,1.25,-.4,.094,.55,.096,ivory)
 g.box(I,0,1.61,-.42,2.06,.132,3.1,ivory)
 g.rod(I,[0,1.61,0],[0,2.57,0],.031,steel)
 g.box(I,.32,2.34,0,.62,.366,.047,0xc32925)
})
function coastalTraffic(g,t,shore){
 if(shore){
  g.part(frame(I,[5.25,-2.23+.083*sin(t*1.72),limits[1]+5.4],.21,.022*sin(t),.047*cos(t*.91)),launchBoat)
  g.part(frame(I,[23*sin(t*.029),-2.27+.06*cos(t),46],1.57+.18*cos(t*.066),.024*sin(t*1.11)),launchBoat)
 }
 for(let i=0;i<(shore?10:4);i++){
  const a=i*2.4+t*(.067+.004*i),u=sin(a)*27,z=cos(a)*18+(i%2?17:-17)
  const f=frame(I,[u,7+sin(a+i*7)*2.21,z],-a,0,.17*sin(2*a))
  g.rod(f,[0,0,-.16],[0,0,.2],.051,ivory,6,.025)
  for(const s of [-1,1]){
   const wing=.075+.093*sin(t*4.18+3*i)
   const elbow=[s*.22,wing,0]
   g.bar(f,O,elbow,.142,.028,ivory)
   g.bar(f,elbow,[s*.458,wing*1.66-.043,-.06],.089,.021,steel)
  }
 }
}
