// Rigid frames, column basis. World up is Y. The neutral camera looks down -Z.
const {sin,cos,tan,atan2,hypot,abs,sqrt,PI,min,max,exp}=Math
const rad=PI/180, clamp=(x,a=0,b=1)=>max(a,min(b,x)), mix=(a,b,t)=>a+(b-a)*t
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]]
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s]
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const norm=a=>mul(a,1/(hypot(...a)||1))
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],O=[0,0,0],I=[X,Y,Z,O]
function vec(f,p){
 const a=f[0],b=f[1],c=f[2],x=p[0],y=p[1],z=p[2]
 return [a[0]*x+b[0]*y+c[0]*z,a[1]*x+b[1]*y+c[1]*z,a[2]*x+b[2]*y+c[2]*z]
}
function pos(f,p){
 const v=vec(f,p),o=f[3]
 v[0]+=o[0];v[1]+=o[1];v[2]+=o[2]
 return v
}
function frame(f,t,y=0,p=0,r=0){
 const a=[cos(y),0,-sin(y)],b=[sin(y)*sin(p),cos(p),cos(y)*sin(p)]
 const right=add(mul(a,cos(r)),mul(b,sin(r)))
 const up=sub(mul(b,cos(r)),mul(a,sin(r)))
 return [vec(f,right),vec(f,up),vec(f,cross(a,b)),pos(f,t)]
}
function along(f,a,b){
 const z=norm(sub(b,a)),x=norm(cross(abs(z[1])>.98?Z:Y,z))
 return [vec(f,x),vec(f,cross(z,x)),vec(f,z),pos(f,mul(add(a,b),.5))]
}
const colors=new Map()
function rgb(c){
 if(typeof c!=='number')return c
 if(!colors.has(c))colors.set(c,[(c>>16)/255,((c>>8)&255)/255,(c&255)/255])
 return colors.get(c)
}
// Vertex format: position, face normal, sRGB and material ID.
const unitDisks=new Map()
function disk(sides){
 if(!unitDisks.has(sides)){
  unitDisks.set(sides,Array.from({length:sides},(_,i)=>[cos(i*2*PI/sides),sin(i*2*PI/sides)]))
 }
 return unitDisks.get(sides)
}
class Mesh{
 constructor(size=16384){this.v=new Float32Array(size);this.n=0}
 reserve(count){
  if(this.n+count>this.v.length){
   const next=new Float32Array(max(this.n+count,this.v.length*2))
   next.set(this.v)
   this.v=next
  }
 }
 reset(){this.n=0}
 data(){return this.v.subarray(0,this.n)}
 face(points,c,m=0){
  const n=norm(cross(sub(points[1],points[0]),sub(points[2],points[0]))),color=rgb(c)
  this.reserve((points.length-2)*30)
  for(let i=2;i<points.length;i++){
   for(let j=0;j<3;j++){
    const p=points[j===0?0:i+j-2],v=this.v,o=this.n
    v[o]=p[0];v[o+1]=p[1];v[o+2]=p[2]
    v[o+3]=n[0];v[o+4]=n[1];v[o+5]=n[2]
    v[o+6]=color[0];v[o+7]=color[1];v[o+8]=color[2];v[o+9]=m
    this.n+=10
   }
  }
 }
 // Transform cached parts as a batch instead of issuing a draw per detail.
 part(f,data){
  this.reserve(data.length)
  const [a,b,c,t]=f,v=this.v
  for(let i=0;i<data.length;i+=10){
   const x=data[i],y=data[i+1],z=data[i+2],u=data[i+3],l=data[i+4],w=data[i+5]
   for(let k=0;k<3;k++)v[this.n++]=a[k]*x+b[k]*y+c[k]*z+t[k]
   for(let k=0;k<3;k++)v[this.n++]=a[k]*u+b[k]*l+c[k]*w
   v[this.n++]=data[i+6];v[this.n++]=data[i+7];v[this.n++]=data[i+8];v[this.n++]=data[i+9]
  }
 }
 prism(f,xy,d,c,m=0,scale=1){
  const p=xy.map(([x,y])=>pos(f,[x,y,d/2])),q=xy.map(([x,y])=>pos(f,[x*scale,y*scale,-d/2]))
  this.face(p,c,m)
  for(let i=0;i<p.length;i++){
   const j=(i+1)%p.length
   this.face([p[i],q[i],q[j],p[j]],c,m)
  }
  this.face(q.reverse(),c,m)
 }
 box(f,x,y,z,w,h,d,c,e=0,m=0){
  const a=w/2,b=h/2,r=min(e,a*.99,b*.99)
  const pts=r?[[-a+r,-b],[a-r,-b],[a,-b+r],[a,b-r],[a-r,b],[-a+r,b],[-a,b-r],[-a,-b+r]]:[[-a,-b],[a,-b],[a,b],[-a,b]]
  this.prism([f[0],f[1],f[2],pos(f,[x,y,z])],pts,d,c,m)
 }
 bar(f,a,b,w,h,c,e=0,m=0){
  this.box(along(f,a,b),0,0,0,w,h,hypot(...sub(a,b)),c,e,m)
 }
 rod(f,a,b,r,c,sides=10,r2=r,m=0){
  const xy=disk(sides).map(([x,y])=>[x*r,y*r])
  this.prism(along(f,b,a),xy,hypot(...sub(a,b)),c,m,r2/r)
 }
}
function cached(make){const mesh=new Mesh(); make(mesh);return mesh.data()}
function rng(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)}

// One stream per shared part. Reuse the packed 3x4 transforms every frame.
class InstanceSet{
 constructor(){this.parts=new Map()}
 reset(){for(const group of this.parts.values())group.count=0}
 part(f,mesh){
  let group=this.parts.get(mesh)
  if(!group){
   group={count:0,frames:new Float32Array(maxBots*8*12)}
   this.parts.set(mesh,group)
  }
  group.indexCount=undefined;group.indexOffset=0
  const out=group.frames
  let offset=group.count++*12
  for(let i=0;i<4;i++){
   const a=f[i]
   out[offset++]=a[0];out[offset++]=a[1];out[offset++]=a[2]
  }
 }
}
function phase(t,a,b){
 const x=clamp((t-a)/(b-a))
 return x*x*(3-2*x)
}

// Shared distance between contacts, in metres.
const stepMetres=(sprint,low)=>(2.02+.43*sprint)*(1-low)+1.79*low
