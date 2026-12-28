// The cable loop is shared by the mesh, pylons and carriers. z increases
// downhill. The sheaves take the load at the ridge before the long descent.
const liftLine=[[-14.6,9.48,0],[22.9,8.05,1.18],[49,-.3,.88],[57,-2.76,.28]]
function cableHeight(j,u){
 const a=liftLine[j],b=liftLine[j+1]
 return mix(a[1],b[1],u)-4*b[2]*u*(1-u)
}
const lineX=z=>-7.32+(z+14.6)*.175
const cabinMesh=cached(g=>{
 const rim=0xc5cdd2,seal=0x1a232e
 function loop(y,w,d,r,c,m){
  const p=footprint(w,d,r).map(([a,b])=>[a,y,b])
  if(!last)g.face(p.slice().reverse(),seal)
  else for(let j=0;j<8;j++)g.face([last[j],last[(j+1)%8],p[(j+1)%8],p[j]],c,m)
  last=p
 }
 let last
 loop(-1.18,1.41,1.49,.23)
 loop(-1.09,1.63,1.68,.24,seal,2)
 loop(-.90,1.97,1.97,.27,rim,2)
 loop(-.814,2.07,2.02,.29,0xcc472c)
 loop(-.29,2.19,2.12,.31,0x162b3b,34)
 loop(.49,2.18,2.1,.30,0x112639,34)
 loop(.89,1.93,1.93,.241,0x192c44,34)
 loop(.97,1.94,1.93,.245,seal,2)
 loop(1.072,1.84,1.82,.243,rim,2)
 g.face(last,rim,2)
 for(const s of [-1,1]){
  for(const z of [-1,1]){
   const p=[s*.932,0,z*.922]
   for(const v of [-1,1])g.bar(I,p,[s*.795,v*.944,z*.801],.106,.108,rim,.013,2)
   g.box(I,s*.957,0,z*.952,.109,.21,.107,seal,.023)
  }
  g.box(I,0,.04,s*1.062,.043,1.31,.046,seal)
  g.box(I,s*1.094,.09,0,.053,1.47,.06,seal)
  g.box(I,0,-.65,s*1.045,.634,.209,.028,0xc54725,.037)
  emblem(g,frame(I,[0,-.697,s*1.066],s<0?PI:0),.234)
 }
 g.box(I,0,1.095,0,1.26,.123,.889,steel,.05,2)
 for(const s of [-1,1])g.bar(I,[0,1.15,.29*s],[.24,1.49,0],.121,.09,steel)
 g.bar(I,[.24,1.49,0],[0,2.02,0],.099,.11,steel)
 g.box(I,0,2.01,0,.244,.157,.715,0x333e49,.048,2)
})
const wings=[0xe64827,0xfeb537,0x1d7296].map(c=>cached(g=>{
 const arc=(i,z)=>[4.18*sin(i*.98),4.3-2.08*i*i-(z>0?0:.19),z*(.88-.28*i*i)]
 for(let i=0;i<22;i++){
  const a=i/11-1,b=(i+1)/11-1
  g.face([arc(a,-1),arc(b,-1),arc(b,1),arc(a,1)],i===2||i===19?ivory:c,3)
  g.bar(I,arc(a,1),arc(b,1),.088,.061,ivory)
  if(i%4===1)g.bar(I,arc(a,1),[a*.18,.26,0],.022,.021,dark)
 }
 g.box(I,0,0,0,.31,.62,.53,dark,.116)
 g.rod(I,[0,.24,0],[0,.47,0],.143,steel)
 g.bar(I,[0,-.21,.18],[0,-.5,.65],.15,.155,dark)
}))
function liftTraffic(g,t){
 const last=liftLine.length-1
 const length=liftLine[last][0]-liftLine[0][0],turn=1.72*PI,round=2*(length+turn)
 for(let i=0;i<6;i++){
  const s=(i*round/6+t*1.67+17)%round
  // Both carriers reverse on a half-circle inside the terminals.
  const side=s>length+turn?-1:1
  const d=s-(side===1?0:length+turn)
  const phi=clamp((d-length)/turn)*PI
  const z=(side===1?liftLine[0][0]+min(d,length):liftLine[last][0]-min(d,length))+side*1.72*sin(phi)
  const x=lineX(z)+side*1.72*cos(phi)
  let j=0
  while(j<last-1&&z>liftLine[j+1][0])j++
  const u=clamp((z-liftLine[j][0])/(liftLine[j+1][0]-liftLine[j][0]))
  const roll=.022*sin(t*1.6+2*i),y=cableHeight(j,u)-2.01
  g.part(frame(I,[x+2*roll,y,z],.173-phi+(side<0?PI:0),0,roll),cabinMesh)
 }
 for(let i=0;i<3;i++){
  const u=t*.047+2.13*i
  g.part(frame(I,[-20+i*19+7*sin(u),3+1.45*i+1.32*sin(u*.81),48+9*cos(u)],.57*sin(u)+PI,.04,.23*cos(u)),wings[i])
 }
}
function buildBoztepe(g,e){
 const {B,bar,R,pick,W,D,tree,crown,bush,rock,pad,panel,edges,ridge,timber,metal,pale,brass}=e
 const red=0xb5452c,trim=0x2b3b42,glass=0x1c3945,green=0x225550,linen=0xefe1c2
 // Layered inland hills and the curved strip of Altınordu below the terrace.
 for(let i=0;i<3;i++)ridge(frame(I,[0,0,-113+28*i]),158,23-6*i,12-i,[0x586977,0x526458,0x426441][i])
 for(const s of [-1,1])ridge(frame(I,[s*75,0,-34],-s*PI/2),72,8,10,0x456445)
 ridge(frame(I,[76,0,89],-2.41),79,.14,6.22,0x365a52,true)
 const coast=x=>58+.35*x+.0061*x*x+3.7*sin(x*.083)
 const elevation=(x,v)=>-7.64+v*(3.47+.78*sin(x*.23))+max(0.,abs(x)-13)*.13*v
 const P=(x,v)=>[x,elevation(x,v),mix(coast(x),D+3.1,v)]
 // Close the gap behind the station and blend the hillside into the city.
 // All these foundations stay outside the playable surface index.
 const grass=0x55683e,soil=0x726652
 for(const s of [-1,1]){
  const end=s<0?50.4:63
  B(I,s*(W+end)/2,-4.72,0,end-W,9.28,2*D,grass,0,38)
 }
 for(let i=0;i<54;i++){
  const a=(i-24)*2.1,b=a+2.1
  const edge=x=>[x,-.08,D]
  const back=(x,j)=>[x,j===0?-.08:j===1?1.9+1.4*sin(x*.23):4+2*cos(x*.34),-D-12.3-j*13.5]
  for(let j=0;j<2;j++)g.face([back(a,j),back(b,j),back(b,j+1),back(a,j+1)],grass,38)
  g.face([edge(a),P(a,1),P(b,1),edge(b)],soil,35)
  if(i===0||i===53){
   const x=i===0?a:b
   g.face([edge(x),P(x,1),[x,-8.5,D+3.1],[x,-8.5,D]],soil,35)
   g.face([P(x,1),P(x,0),[x,-8.5,coast(x)],[x,-8.5,D+3.1]],soil,35)
  }
 }
 B(I,6.3,-4.72,-D-6.15,113.4,9.28,12.3,grass,0,38)
 B(I,0,-1.23,-D-1.38,2*W+1,2.38,1.92,0xa89c86,0,31)
 B(I,15.94,-.42,D+.69,.54,1.05,.54,trim)
 const home=[0xcfac9b,0xdbd9cc,0xbdc0ad,0xe5d5bf,0xb5c0c4,0xf3dfd0]
 function house(x,y,z,w,h,d,roof){
  const f=frame(I,[x,y,z],R()*.35)
  const tint=pick(home),tile=roof?pick([0xc56443,0x99503e,0xd6724b]):0
  // Reserve both courtyards and the terrace piles without perturbing the seeded layout.
  if([-23,16].some(u=>abs(x-u)<2.85&&abs(z-P(u,.38)[2])<2.46))return
  if(z<D+7&&abs(abs(x)-13.1)<5.14)return
  if(abs(z-57)<4&&abs(x-lineX(57))<4.86)return
  B(f,0,h*.5-.76,0,w,h+1.52,d,tint,0,37)
  if(h>2.1){
   B(f,w*.248,h+.14,0,.118,.422,.14,0x95705b)
   for(let i=0;i<3;i++){
    const height=h-.42-i*.51
    B(f,w*.162,height,-.5*d-.04,.58*w,.106,.138,0xa39783)
   }
  }
  if(roof)g.prism(frame(f,[0,h,0]),[[-w*.568,0],[w*.568,0],[0,.355*w]],d+.11,tile)
  else B(f,0,h,0,w+.06,.127,d+.086,0x938c84)
 }
 // The promenade and a pair of slender minarets stand clear of the rooftops.
 for(const x of [-23,16]){
  const z=mix(coast(x),D+3.1,.38),y=elevation(x,.38)+1.92
  B(I,x,y-1.36,z,2.94,2.96,2.31,0xe6decc,0,37)
  g.rod(I,[x,y,z],[x,y+.68,z],1.26,0x546568,12,.68)
  g.rod(I,[x,y+.68,z],[x,y+1,z],.68,0x526568,12,.038)
  for(const s of [-1,1]){
   const x1=x+1.76*s
   g.rod(I,[x1,y-2.64,z],[x1,y+2.62,z],.144,linen,7,.11)
   g.rod(I,[x1,y+2.62,z],[x1,y+3.47,z],.148,metal,7,.005)
   g.rod(I,[x1,y+1.72,z],[x1,y+1.85,z],.242,linen,7)
  }
 }
 for(let i=0;i<54;i++){
  const a=(i-24)*2.1,b=a+2.1
  for(let j=0;j<15;j++){
   const v=j/15,t=v+1/15
   g.face([P(a,t),P(b,t),P(b,v),P(a,v)],j===0?0xa7a49b:0x576d46,38)
   const p=P(a+.9,v+.05)
   if(j===0)continue
   // Leave a descending green corridor under the haul rope.
   if(abs(p[0]-lineX(p[2]))<2.8||j%5===4||R()<.20){
    if(j>5)crown(p[0],p[1]+.12,p[2],.99,1.19,0x506a32)
    continue
   }
   house(...p,.66+.76*R(),.79+R()*(j>9?1.18:3.18),.91+R()*.71,R()>.27)
  }
  const coastAt=(x,u)=>[x,-7.48,coast(x)+u]
  g.face([coastAt(a,1),coastAt(b,1),coastAt(b,-.1),coastAt(a,-.1)],0xd4bd9c,38)
  // End the promenade in a retaining wall instead of a floating plane.
  g.face([coastAt(a,1),[a,-8.3,coast(a)+1],[b,-8.3,coast(b)+1],coastAt(b,1)],0x81786a,35)
  g.face([coastAt(a,-.1),coastAt(b,-.1),P(b,0),P(a,0)],0xb8ad93,38)
  bar(I,coastAt(a,-.36),coastAt(b,-.36),.58,.124,0x5a6571)
 }
 // A small headland, fishing harbour arms and the line of the coastal road.
 for(const x of [8,12,-14]){
  const z=coast(x)+3.52
  B(I,x,-7.65,z,.65,.72,6.6,0xb4a992)
  B(I,x-1.51,-7.67,z+3.15,3.5,.8,.43,0xc8bba1)
 }
 for(const s of [-1,1]){
  for(let j=0;j<12;j++){
   const x=s*(W+3.91+R()*3.9),z=-20+j*3+R()
   const nearCafe=abs(z+7)<7.8||abs(z-6)<7.8
   rock(nearCafe?s*(W+10.2):x,-1.09,z,4.18,4.16,4.3,0x626f48)
   if(j%4!==0)tree(nearCafe?s*(W+10.2):x,-.24,z,5.5+R()*5.1,j%3===0)
   const byWindow=abs(z+7)<4.7||abs(z-6)<4.7
   bush(s*(W+(byWindow?1.44:3.26)),-.13,z,(byWindow?.23:.93)*(1.5+R()))
  }
  for(let j=0;j<7;j++){
   const x=s*(3*j+1)
   tree(x,-.24,-D-9.45-R()*2.5,6+R()*6,j%2===0)
   const z=D+1.89+R()*1.96,r=1.08+R()*.55
   const height=mix(-.08,elevation(x,1),clamp((z-D)/3.1))
   const byDeck=abs(abs(x)-13.1)<5.5
   bush(x,height-.24,z,byDeck?r*.39:r)
  }
 }
 // Timber market front and low cafe roofs on the uphill side.
 function chalet(f,w,h,c){
  B(f,0,h/2,-2.3,w,h,4.6,c,0,33)
  g.prism(frame(f,[0,h,-2.31]),[[-w*.5,0],[w*.5,0],[0,w*.299]],4.62,timber,33)
  for(const s of [-1,1]){
   const roof=frame(f,[s*w*.271,h+.146*w,-2],0,0,-s*.536)
   B(roof,0,0,0,.642*w,.205,5.53,0x7b392c)
   B(roof,0,-.132,2.749,w*.67,.173,.184,linen)
   for(let j=0;j<10;j++)B(roof,0,.123,2.56-j*.558,.64*w,.073,.109,0xa44a32)
   for(const u of [.48,.164])B(f,s*w*u,h*.5,.11,.152,h,.16,trim)
   panel(f,s*w*.323,h*.51,.026,w*.277,h*.57,glass,34)
   B(f,s*w*.322,h*.51,.061,.071,h*.57,.087,pale)
   for(const v of [.21,.796])B(f,s*w*.32,h*v,.073,w*.31,.112,.111,linen)
  }
  for(const s of [-1,1]){
   const x=s*w*.32,y=h*.23
   B(f,x,y,.186,w*.293,.31,.284,0x764428,0,32)
   for(let k=0;k<7;k++){
    const u=x+w*(k-3)*.036
    crown(...pos(f,[u,y+.22,.194]),.196,.19,0x435a25)
    B(f,u,y+.22+.091*sin(k),.331,.123,.089,.134,k%3?0xba3739:0xf69e65,.032)
   }
  }
  B(f,0,h*.884,.24,w+.21,.157,.62,trim)
  B(f,0,h*.856,.504,w-.12,.042,.043,0xffda91,0,3)
  B(f,0,1.23,.048,1.29,2.46,.097,timber,0,33)
  panel(f,0,1.61,.102,.83,1.3,glass,34)
  B(f,-.52,1,.117,.064,.274,.067,brass)
  B(f,w*.31,h+.96,-2.96,.58,1.84,.52,0x967a67,0,30)
  B(f,w*.31,h+1.92,-2.96,.72,.17,.65,metal)
 }
 for(const [x,w,h,c] of [[-16,5.32,3.53,green],[.92,5.41,3.97,0xc29869],[7,5.93,4.18,green],[13.47,6.27,3.57,timber]])chalet(frame(I,[x,-.32,-D-2.3]),w,h,c)
 for(const s of [-1,1])for(const z of [-7,6])chalet(frame(I,[s*(W+1.95),-.23,z],-s*PI/2),7.71,4.89,s<0?timber:0x875443)
 // The hillside relay is visible above the tea houses. Taper all four
 // truss faces together so the silhouette holds up from either staircase.
 const mast=frame(I,[10,-1,-D-11.2],.38)
 const leg=(i,t)=>[(i===0||i===3?-1:1)*(1.36-.092*t),1.68*t,(i<2?-1:1)*(1.36-.092*t)]
 for(let k=0;k<12;k++){
  const colour=Math.floor(k/2)%2?red:pale
  for(let i=0;i<4;i++){
   const j=(i+1)%4
   bar(mast,leg(i,k),leg(i,k+1),.132,.132,colour)
   bar(mast,leg(i,k),leg(j,k),.088,.088,colour)
   bar(mast,leg(i,k+k%2),leg(j,k+1-k%2),.067,.067,colour)
  }
 }
 for(const [t,yaw] of [[7,0],[8,1.9],[9,-1.11],[10,.67]]){
  const f=frame(mast,[0,1.68*t,0],yaw,.1)
  g.rod(f,[0,0,0],[0,0,1.05],.105,metal,6)
  g.rod(f,[0,0,.87],[0,0,1.18],.26,pale,12,.77)
  g.rod(f,[0,0,1.18],[0,0,1.26],.77,linen,12)
  g.rod(f,[0,0,1.26],[0,0,1.63],.061,trim,6)
 }
 B(mast,0,21,0,.111,2,.111,metal)
 B(mast,0,22,0,.222,.26,.222,0xff4726,0,3)
 // Two tea gardens flank the view instead of blocking the lift line.
 // Everything here is on lower timber decks across the railing.
 for(const s of [-1,1]){
  const f=frame(I,[s*13.1,-.96,D+3.37],s*.09)
  B(f,0,-.26,0,8,.52,4.74,timber,0,32)
  e.rail(f,0,0,2.27,7.84,6)
  for(const side of [-1,1]){
   e.rail(frame(f,[side*3.92,0,0],PI/2),0,0,0,4.54,4,0,true)
   B(f,0,-.62,side*2.1,7.97,.26,.21,trim)
  }
  for(const x of [-3.82,0,3.82])for(const z of [-2.1,2.1])B(f,x,-3.12,z,.31,5.32,.31,trim)
  for(const x of [-1.87,1.87]){
   const t=frame(f,[x,0,0],.1*x)
   g.rod(t,[0,0,0],[0,3.31,0],.045,timber,8)
   g.rod(t,[0,.83,0],[0,.926,0],.796,0xaa6739,12,.8,32)
   for(let j=0;j<12;j++){
    const point=(k,h)=>[1.786*cos(k*PI/6),h,1.786*sin(k*PI/6)]
    const skirt=[point(j,2.57),point(j+1,2.57),point(j+1,2.74),point(j,2.74)]
    const c=j%2?linen:s>0?0xc24d2f:green
    g.face([[0,3.27,0],skirt[2],skirt[3]].map(v=>pos(t,v)),c)
    g.face(skirt.map(v=>pos(t,v)),c)
    if(j%2===0)bar(t,[0,2.23,0],point(j,2.737),.032,.028,timber)
   }
   for(let k=0;k<4;k++){
    const chair=frame(t,[0,0,0],k*PI*.5+.19)
    for(const u of [-.212,.212]){
     B(chair,u,.52,1.29,.047,1.04,.047,metal)
     B(chair,u,.23,.89,.047,.46,.047,metal)
    }
    B(chair,0,.456,1.09,.51,.083,.51,timber,0,32)
    B(chair,0,.893,1.29,.51,.281,.077,timber,0,32)
   }
  }
 }
 // Warm festoon lights between the market terraces. Lamp mounts and wires
 // share a sag curve between the poles.
 for(const s of [-1,1]){
  const f=frame(I,[s*(W+1.11),0,0],-s*PI/2)
  for(const u of [-16,-5,6,17])B(f,u,2.86,0,.118,6.28,.118,trim)
  for(let k=0;k<3;k++){
   const at=j=>[-16+11*k+j,5.97-.047*j*(11-j),0]
   for(let j=0;j<11;j++){
    const a=at(j)
    bar(f,a,at(j+1),.027,.026,metal)
    B(f,a[0],a[1]-.07,0,.059,.14,.064,trim)
    B(f,a[0],a[1]-.18,0,.114,.142,.107,0xffd787,.044,3)
   }
  }
 }
 // Silver two-way lift. The carriers follow the same sag as the stationary wire.
 for(const s of [-1,1]){
  for(let j=0;j<liftLine.length-1;j++){
   const pt=u=>{
    const z=mix(liftLine[j][0],liftLine[j+1][0],u)
    return [lineX(z)+1.72*s,cableHeight(j,u),z]
   }
   for(let k=0;k<24;k++)bar(I,pt(k/24),pt((k+1)/24),.042,.042,0x19232a)
  }
 }
 for(const [z,y] of liftLine.slice(1,3)){
  const f=frame(I,[lineX(z),y,z],.173)
  g.rod(f,[0,-14,0],[0,-.28,0],.475,0x6a7373,12,.27,2)
  B(f,0,-.45,0,5.3,.27,.55,metal)
  B(f,0,-.224,0,4.79,.085,.78,steel)
  for(const s of [-1,1]){
   bar(f,[0,-1.64,0],[s*1.91,-.53,0],.16,.15,steel)
   B(f,s*1.72,-.371,0,.23,.125,2.28,metal)
   for(let j=-2;j<=2;j++)g.rod(f,[s*1.72-.109,-.164,j*.44],[s*1.72+.109,-.164,j*.44],.171,trim,9)
   B(f,s*.28,-4,.32,.048,7.4,.044,pale)
  }
  for(let n=0;n<21;n++)B(f,0,-.92-n*.34,.32,.61,.045,.046,pale)
 }
 // Terminate the cable on the inland side of the promenade.
 const [zEnd,yEnd]=liftLine[liftLine.length-1]
 const station=frame(I,[lineX(zEnd),yEnd,zEnd],.173)
 B(station,0,-4.78,.54,6.98,2.18,4.82,0x897f74,0,30)
 B(station,0,-3.65,.54,7.14,.17,4.98,pale)
 for(const s of [-1,1]){
  B(station,s*3.24,-1.64,.54,.28,4.1,4.67,green,0,33)
  B(station,s*3.41,-1.42,.54,.095,1.47,4.13,glass,0,34)
 }
 B(station,0,.53,.54,7.36,.35,5.21,red)
 g.rod(station,[0,-.12,0],[0,.38,0],1.7,metal,16)
 const start=g.n
 edges()
 for(const s of [-1,1]){
  const f=frame(I,[s*W,0,0],-s*PI/2)
  B(f,0,.97,-.44,2*D,2.06,.88,0x8d8172,0,30)
  B(f,0,1.96,-.41,2*D,.15,.94,timber,0,32)
  panel(f,0,.29,.007,2*D,.119,trim)
  for(let i=-3;i<=3;i++){
   const u=i*4.83
   B(f,u,1,-.03,.26,2.12,.22,0x5d462f,0,33)
   if(!(i%2))continue
   B(f,u,2.89,-.36,.101,2,.094,trim)
   B(f,u,3.71,-.298,.284,.398,.276,0xffd485,.048,3)
   for(const y of [3.49,3.93])B(f,u,y,-.298,.381,.094,.359,trim)
  }
 }
 // Closed service windows: a backlit menu, glass tea cups, coffee tins and
 // a copper samovar in shallow relief. Leave the full roof clear to mantle.
 function teaWindow(f,width,base,height){
  const y=base+.035
  panel(f,0,base+.5*height,.022,width-.113,height-.122,0x32211d)
  panel(f,0,base+.54*height,.023,width-.118,height*.66,0x633827,33)
  B(f,0,base+.76*height,.035,width-.108,.044,.029,0xffc776,0,3)
  const a=frame(f,[-width*.27,y,0])
  for(const [v,w,h,c] of [[.11,.36,.17,trim],[.225,.283,.064,brass],[.347,.357,.207,0xbc6131],[.467,.312,.056,brass],[.543,.183,.102,0xe2d1b4],[.614,.119,.041,trim]]){
   B(a,0,v,.051,w,h,.051,c,min(.04,h*.39),2)
  }
  for(const dir of [-1,1])B(a,.207*dir,.393,.055,.078,.05,.033,trim)
  B(a,0,.321,.093,.046,.093,.034,brass)
  const rhs=frame(f,[width*.221,y,0])
  B(rhs,0,.265,.048,width*.38,.04,.073,timber,0,32)
  for(let j=0;j<4;j++){
   const x=(j-1.5)*width*.083
   const c=[red,green,0x8c5433,0xba8c54][j]
   B(rhs,x,.401,.05,.091,.232,.059,c,.012)
   panel(rhs,x,.4,.081,.076,.075,linen)
   B(rhs,x,.518,.05,.101,.03,.063,brass)
   B(rhs,x,.052,.074,.112,.02,.052,pale)
   g.prism(frame(rhs,[x,.064,.067]),[[-.034,0],[.034,0],[.028,.066],[.043,.129],[-.043,.129],[-.028,.066]],.04,0xb64b1d)
   panel(rhs,x,.196,.071,.089,.017,linen)
  }
 }
 // Folded map and mountain pictogram on the route information panels.
 function trailSign(f,l,y){
  const w=min(.94,l-.16)
  B(f,0,y,.052,w,.424,.046,trim,.045)
  for(const [x,h] of [[-.192,.076],[.014,.133],[.187,.036]]){
   const a=frame(f,[w*x,y,.079])
   for(const d of [-1,1])bar(a,[0,h,0],[d*w*.172,-.084,0],.026,.032,linen)
  }
  panel(f,0,y-.128,.082,w*.692,.021,brass)
 }
 // Closed timber kiosks, octagonal lookout huts and slatted storage chests.
 cover.forEach(([x,z,w,d,h,high,cut,style],i)=>{
  const f=frame(I,[x,0,z]),tall=h>1.8,facade=i%3===0?red:i%3===1?green:0x794a33
  const sides=pad(f,w,d,h,cut,[[.176,trim,2],[h-.17,tall?facade:timber,33],[h-.119,linen,2],[h,trim,2]],[tall?0x50605e:0xaf7950,32])
  for(const [side,l,j] of sides){
   const width=l-.214
   for(const s of [-1,1])B(side,s*(l/2-.047),h*.5,.014,.097,h-.058,.061,0x49352b,0,33)
   if(tall){
    const door=!cut&&j===1
    if(door){
     B(side,0,1.076,.034,1.131,2.152,.081,trim)
     panel(side,0,1.064,.077,1.02,2.008,0xa57446,33)
     panel(side,0,1.414,.081,.826,1.119,glass,34)
     B(side,.419,.9,.117,.047,.25,.067,brass)
    }else{
     const height=h*.415,mid=h*.595
     panel(side,0,mid,.013,width,height,trim)
     panel(side,0,mid,.017,width-.085,height-.086,glass,34)
     const service=l>1.69&&(j===0||j===2)&&(style==='market'||i===5||i===1||i===7)
     if(service)teaWindow(side,width,mid-.5*height,height)
     const n=service?1:Math.ceil(width/.83)
     if(!service&&l>2.56&&j%2===0&&width/n>.67){
      // Laminated gondola itinerary mounted on the inside of the pane.
      const x=width*(.5-.5/n)
      panel(side,x,mid-.073,.019,.606,.561,linen)
      panel(side,x,mid+.153,.02,.571,.082,red)
      for(let k=0;k<4;k++){
       panel(side,x-.084,mid+.032-k*.091,.021,.279,.025,trim)
       panel(side,x+.139,mid+.032-k*.091,.021,.082,.037,green)
      }
     }
     for(let k=1;k<n;k++)B(side,width*(k/n-.5),mid,.028,.053,height,.055,pale)
     B(side,0,mid+.24*height,.031,width,.051,.056,pale)
     B(side,0,mid-.5*height,.056,width+.066,.074,.147,timber,0,32)
     B(side,0,mid+.5*height+.056,.079,width+.097,.124,.198,trim)
     // Rolled striped shades, timber blind slats and bronze fittings are
     // flush with the cover. Nothing hangs over a vault or the stair landings.
     if(service||l>2.1&&i%2===1){
      const top=mid+.5*height-.023
      const count=2*Math.ceil(width/.42)+1
      for(let k=0;k<count;k++){
       const upper=frame(side,[width*((k+.5)/count-.5),top-.097,.062],0,-.24)
       const fabric=k%2?0xf2d9ac:0xb34a32
       B(upper,0,0,0,width/count,.194,.031,fabric)
       B(upper,0,-.106,.002,width/count-.004,.086,.032,fabric,.026)
      }
     }else if(l>1.13){
      for(let k=0;k<4;k++)panel(side,0,mid+.5*height-.062-k*.064,.025,width-.102,.047,timber,32)
     }
     if(service){
      trailSign(side,l,.515)
     }else if(l>2.1){
      B(side,0,mid+.5*height+.006,.161,.91,.04,.06,0xffdfa3,0,3)
      panel(side,0,.515,.013,.832,.35,trim)
      emblem(g,frame(side,[-.026,.419,.025]),.361)
     }
    }
   }else{
    if(style==='rescue'){
     // Lift service trunks have a recessed latch and riveted corner locks.
     panel(side,0,h*.49,.008,width,h-.368,i%2?0x465862:0x9a442d)
     for(const s of [-1,1]){
      B(side,s*width*.339,h*.5,.022,.093,h-.041,.04,trim,0,2)
      B(side,s*width*.339,h-.252,.057,.162,.218,.049,steel,.016,2)
      panel(side,s*width*.339,h-.241,.085,.099,.089,trim)
     }
     B(side,0,h*.507,.024,.526,.256,.031,trim,.04)
     B(side,0,h*.495,.054,.32,.065,.044,steel,.013,2)
     for(const u of [-.2,.2])panel(side,u,h*.502,.041,.033,.034,pale)
    }else if(style==='bench'){
     for(let k=0;k<6;k++)B(side,0,.186+(h-.354)*(k+.5)/6,.026,width,(h-.354)/6-.018,.06,timber,0,32)
     for(const s of [-1,1])B(side,s*width*.383,h*.5,.049,.102,h-.048,.061,trim)
     if(l>2)trailSign(side,l,h*.493)
    }else if(cut&&j%2===0){
     trailSign(side,l,h*.5)
    }else{
     for(let j=0;j<4;j++)B(side,0,.227+(h-.394)*(j+.5)/4,.016,width,(h-.399)/4-.021,.052,j%2?0xb08356:0xa87143,0,32)
     if(l>.77){
      B(side,0,h-.254,.05,.32,.198,.035,trim,.019)
      B(side,0,h-.258,.073,.203,.052,.049,brass,.01,2)
     }
    }
    if(high)panel(side,0,h-.143,.051,min(l*.9,.62),.071,0xffb52f)
   }
  }
 })
 buildCrossings(g)
 // Mechanical spine and return sheave under the high station canopy.
 g.rod(I,[-7.32,9.31,-14.6],[-7.32,9.51,-14.6],1.72,0x465057,24)
 g.rod(I,[-7.32,9.22,-14.6],[-7.32,10.29,-14.6],.48,red,14)
 for(const s of [-1,1]){
  B(I,-7.32+s*1.97,9.84,-14.5,.21,.45,5.17,steel)
  for(let j=0;j<8;j++)g.rod(I,[-7.32+s*1.97,9.625,-12.51-j*.52],[-7.32+s*1.97,9.625,-12.69-j*.52],.171,trim)
 }
 // Braced maintenance galleries run outside the two carrier envelopes.
 for(const s of [-1,1]){
  const f=frame(I,[-7.32+s*3.739,9.19,-14.6],s*PI/2)
  B(f,0,0,0,5.49,.144,.898,trim)
  for(const x of [-2.58,0,2.58])for(const z of [-.38,.38])
   B(f,x,.56,z,.078,1.13,.078,steel)
  for(const z of [-.38,.38]){
   B(f,0,.97,z,5.46,.087,.087,steel)
   B(f,0,.18,z,5.39,.078,.065,red)
   for(let k=0;k<8;k++)bar(f,[k*.67-2.68,.88-.69*(k%2),z],[k*.67-2.01,.19+.69*(k%2),z],.059,.058,pale)
  }
  B(f,0,-.091,0,5.19,.045,.146,0xffda88,0,3)
  for(let k=0;k<3;k++){
   const x=k*1.21-1.23
   g.rod(f,[x,.48,-.14],[x,.48,.21],.387,trim,12)
   g.rod(f,[x,.48,.21],[x,.48,.24],.298,steel,12)
   g.rod(f,[x,.48,.24],[x,.48,.31],.111,red,8)
  }
 }
 e.finish(start,-2.415,1.21)
}
