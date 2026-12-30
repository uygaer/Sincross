// Shared Black Sea landscape kit. All static geometry and light occluders
// go through the same world batch. The distant backdrop is outside hitscan.
function landscape(g,hill){
 const [W,D]=limits,R=rng(hill?5197:2807),pick=a=>a[Math.floor(R()*a.length)]
 const timber=0x815336,metal=0x364145,pale=0xd6c8ae,brass=0xc3974d
 const B=(...args)=>g.box(...args),bar=(...args)=>g.bar(...args)
 const panel=(f,x,y,z,w,h,c,m=0)=>g.face([[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>pos(f,[x+a*w*.5,y+b*h*.5,z])),c,m)
 const seaY=hill?-8:-2.3
 B(I,0,0,0,346,346,346,0,0,4)
 g.face([[-161,seaY,161],[161,seaY,161],[161,seaY,-161],[-161,seaY,-161]],0x43899d,5)
 g.horizon=g.n
 const post=flagBase(hill)
 g.rod(I,post,add(post,[0,12.63,0]),.057,metal,9,.03,2)
 g.rod(I,add(post,[0,12.63,0]),add(post,[0,12.74,0]),.076,brass,8)
 // Test the complete oriented geometry, including the sloped leaf cards.
 // Translate as a unit so normals, leaf coordinates and trunk joints agree.
 function keepOutside(first,x,z,margin){
  const side=abs(x)-W>abs(z)-D,axis=side?0:2
  const sign=Math.sign(side?x:z),edge=(side?W:D)+margin
  let near=edge
  for(let i=first+axis;i<g.n;i+=10)near=min(near,sign*g.v[i])
  if(near<edge)for(let i=first+axis;i<g.n;i+=10)g.v[i]+=sign*(edge-near)
 }
 // Intersecting foliage cards stay oriented in world space, including
 // their shadow pass. Material 36 uses the normal stream for leaf UV/seed.
 function crown(x,y,z,r,h,colour){
  const u=R()*PI,seed=R()*73,tint=rgb(colour)
  const leaf=(i,j)=>{
   const a=g.n
   const c=frame(I,[x,y,z],u+i*PI/3,i===2?-.94:.17*(i?1:-1),j*.29)
   g.face([[-1,-1],[1,-1],[1,1],[-1,1]].map(([s,v])=>pos(c,[s*r*1.17,v*h*.91,0])),tint,36)
   let k=a
   for(const [s,v] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
    g.v[k+3]=s;g.v[k+4]=v;g.v[k+5]=seed+i*7.3;k+=10
   }
  }
  leaf(0,-1);leaf(1,1);leaf(2,0)
 }
 function tree(x,y,z,h,pine=false){
  const first=g.n
  const c=pick(hill?[0x45632f,0x49754b,0x668540,0x315a46]:[0x506932,0x749242,0x426937,0x446233,0x7d9845])
  const dx=(R()-.5)*.11*h,X=x+dx
  g.rod(I,[x,y,z],[X,y+h*.83,z],h*.027,0x594431,7,.045,32)
  const count=pine?9:10
  for(let j=0;j<count;j++){
   const u=j/(count-1),a=2.4*j+z
   const dist=h*(pine?.07:.25)*(1-u*.9),r=h*(pine?.22-.153*u:.145+.073*R())
   const q=[X+cos(a)*dist,y+h*((pine?.31:.49)+(pine?.65:.43)*u),z+sin(a)*dist]
   if(j<6&&!pine)g.rod(I,[x+dx*.54,y+h*(.29+u*.42),z],q,h*.014,0x55412e,5,.028,32)
   crown(...q,r,r*(pine?1.36:1.19),mul(rgb(c),.7+.36*u+R()*.17))
  }
  keepOutside(first,x,z,.65)
 }
 function bush(x,y,z,r){
  const first=g.n
  for(let i=0;i<4;i++)crown(x+r*.51*cos(2*i),y+r*(.55+.37*R()),z+r*.45*sin(2*i),r*.73,r*.89,pick([0x6e9039,0x395f33,0x7a9343,0x497336]))
  keepOutside(first,x,z,abs(x)>W?(hill?.97:1.28):.63)
 }
 // Low facets break the outer silhouette. Fine detail is in the material.
 function rock(x,y,z,w,h,d,c,m=35){
  const first=g.n
  let p
  const n=8,angle=R()
  for(const [a,b] of [[-.55,.94],[.12,1],[.46,.65],[.53,.24]]){
   const row=[]
   for(let i=0;i<n;i++){
    const u=angle+i*PI*2/n,j=b*(.83+R()*.3)
    const level=y+(a+R()*.19)*h
    const foot=!p&&!hill&&y<=-.1?min(seaY-.16,level):level
    row.push([x+cos(u)*w*j+a*w*.19,foot,z+sin(u)*d*j])
   }
   if(p)for(let i=0;i<n;i++){
    const k=(i+1)%n
    g.face([p[i],row[i],row[k]],c,m);g.face([p[i],row[k],p[k]],c,m)
   }
   p=row
  }
  g.face(p.reverse(),c,m)
  keepOutside(first,x,z,.12)
 }
 function ridge(f,length,y,amp,c,tip=false){
  let prev
  for(let i=-55;i<=55;i++){
   const u=i/55,x=u*length
   const yy=y+amp*(.4*sin(u*7+1.2)+.23*sin(u*14)+.16*sin(u*24)+.07*sin(u*52)+.1*R())
   const p=pos(f,[x,tip?mix(yy,-9.1,phase(u,.42,1)):yy,0]),q=pos(f,[x,-26,0])
   if(prev)g.face([prev[1],q,p,prev[0]],c,38)
   prev=[p,q]
  }
 }
 // Worn caps, sills and painted details use the actual bevel footprint.
 function pad(f,w,d,h,cut,bands,roof){
  const path=footprint(w,d,cut)
  let prev=path.map(([x,z])=>pos(f,[x,0,z]))
  for(const [y,c,m,k=1] of bands){
   const top=path.map(([x,z])=>pos(f,[x*k,y,z*k]))
   for(let j=0;j<path.length;j++){
    const a=(j+1)%path.length
    g.face([prev[j],prev[a],top[a],top[j]],c,m)
   }
   prev=top
  }
  g.face(prev,...roof)
  return path.map(([x,z],i)=>{
   const [u,v]=path[(i+1)%path.length]
   return [frame(f,[(x+u)/2,0,(z+v)/2],atan2(z-v,u-x)),hypot(x-u,z-v),i]
  })
 }
 function rail(f,x,y,z,len,steps,foot=0,sharedCorner=false){
  for(let i=sharedCorner?1:0;i<=steps;i++){
   const u=x+len*(i/steps-.5)
   B(f,u,y+(foot+1.06)/2,z,.072,1.06-foot,.072,metal)
   B(f,u,y+foot+.06+(foot?.02:0),z,.114,.12,.121,metal)
  }
  for(const top of [false,true])B(f,x,y+(top?1.05:.74),z,len,top?.064:.038,top?.107:.046,top?timber:metal,0,top?32:2)
 }
 function edges(){
  for(const s of [-1,1]){
   const f=frame(I,[0,0,s*D],s>0?PI:0)
   B(f,0,-.73,-.26,W*2+.76,2.39,.52,hill?0x797677:0x938470,0,30)
   B(f,0,.487,-.26,W*2+.76,.084,.56,pale,0,31)
   rail(f,0,0,-.24,2*W,W,.46)
  }
 }
 // Only the playable faces belong to the impact index. Small deck cells
 // receive static contact shading from nearby foundations once at build time.
 function floor(){
  const obstacles=arenas[arenaId].ground,step=.5
  const colour=rgb(hill?0xbdaea0:0xc6b897)
  const grid=[],cols=2*W/step+1
  for(let z=-D;z<=D;z+=step)for(let x=-W;x<=W;x+=step){
   let dist=min(W-abs(x),D-abs(z),1.2)
   for(const [cx,cz,w,d,,,cut] of obstacles){
    const u=abs(x-cx)-w*.5,v=abs(z-cz)-d*.5
    if(u<dist&&v<dist)dist=min(dist,max(u,v,cut?(u+v+cut)*.707:-10))
   }
   const t=clamp(dist)
   grid.push([x,0,z,0,1,0,...mul(colour,.67+.33*sqrt(t)),1])
  }
  g.reserve(60*(cols-1)*(2*D/step))
  for(let k=cols+1;k<grid.length;k++){
   if(!(k%cols))continue
   for(const i of [k-1,k,k-cols,k-1,k-cols,k-cols-1]){
    g.v.set(grid[i],g.n);g.n+=10
   }
  }
 }
 // The two logos sit flush on the perimeter. Index one plane rather than
 // thousands of letter triangles for bullet impacts.
 function finish(start,x,y){
  const frames=[-1,1].map(s=>frame(I,[s*(W-.041),y,s*x],-s*PI/2))
  const mark=g.n
  g.face([[-W,0,D],[W,0,D],[W,0,-D],[-W,0,-D]],pale,1)
  for(const f of frames)panel(f,0,0,0,3.77856*wordScale,1.022*wordScale,dark)
  indexSurfaces(g,start)
  g.n=mark
  floor()
  for(const f of frames)g.part(f,wallWordmark)
 }
 return {W,D,B,bar,R,pick,panel,seaY,timber,metal,pale,brass,crown,tree,bush,rock,ridge,pad,rail,edges,finish}
}

// The fabric shares one UV domain across the moving strips. The pole and
// anchor stay fixed when scene time stops or a match is restarted.
function flagBase(hill){return hill?[15.94,0,limits[1]+.69]:[-12.1,0,limits[1]+.79]}
function siteFlag(g,t,hill){
 const anchor=flagBase(hill)
 function point(u,v){
  return add(anchor,[-1.97*u,12.5-1.33*v-u*.24+.063*u*sin(t*3.9+u*6.3+v),.18*u*sin(6.7*u-2.42*t+v*.28)])
 }
 let top=point(0,0),bottom=point(0,1)
 for(let i=0;i<15;i++){
  const a=i/15,b=(i+1)/15,offset=g.n
  const right=point(b,0),low=point(b,1)
  g.face([top,bottom,low,right],0xdb1029,39)
  top=right;bottom=low
  let k=offset
  for(const [u,v] of [[a,0],[a,1],[b,1],[a,0],[b,1],[b,0]]){
   g.v[k+3]=u;g.v[k+4]=v;k+=10
  }
 }
}
