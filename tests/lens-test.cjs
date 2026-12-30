require('./core.cjs')(()=>{
 globalThis.options={...defaults}
 const mp={...player(),slot:0,ads:1}
 const {f}=rigPose(mp,0),d=loadout.mp
 const center=pos(f,pos(blockFrame(d.mesh.pose),barrels[0].eye))
 assert(hypot(center[0],center[1])<1e-6&&center[2]<0)
 const axis='vec2('+mpEye.slice(0,2).map(x=>String(x).replace(/^0/,'' )).join(',')+')'
 assert(vertexGLSL.includes(axis)&&fragmentGLSL.includes(axis))
 for(const aspect of [4/3,1.6,16/9,21/9]){
  for(const slot of [0,1,2,3,4]){
   const p={...player(),slot},base=handLens(slot,aspect)
   let last=base
   for(let i=0;i<=20;i++){
    p.ads=p.uzoAim=i/20
    const o=viewOptics(p,aspect)
    if(!i||slot===2){
     for(const depth of [.16,.4,.89]){
      const zoom=tan(base/2)/tan(o.fov/2)*depth/(depth+o.cam[3][2])
      const previous=1.109*depth/(depth-.004)
      assert(abs(zoom/previous-1.15)<1e-10)
     }
    }
    if(slot===2)continue
    assert(o.fov<=last+1e-10)
    last=o.fov
    if(i===20){
     assert(o.fov<viewOptics({...p,ads:0,uzoAim:0},aspect).fov)
     assert.deepEqual(o.cam,I)
     Object.assign(p,{ground:true,yaw:1.34,pitch:-.15})
     const c=cameraOf(p),dir=shotVector(p,c,()=>.8)
     assert(abs(dot(c[2],dir)+1)<1e-7)
     assert(spreadRadius({...p,instability:.4})>0&&spreadRadius({...p,heat:.6})>0)
    }
    const cam=cameraOf(p),wfov=2*Math.atan(tan(100*rad/2)*mix(1,.57,p.ads)/aspect)
    const tip=sub((slot===3?uzoFrame(p):rigPose(p,.4)).tip,o.cam[3])
    const src=sub(effectOrigin(p,.4,cam,wfov,o),cam[3])
    for(let j=0;j<2;j++){
     const muzzle=tip[j]/(-tip[2]*tan(o.fov/2))
     const ray=dot(src,cam[j])/(-dot(src,cam[2])*tan(wfov/2))
     assert(abs(ray-muzzle)<1e-6)
    }
   }
  }
 }
 // The lowered sprint loops without a position jump at either footfall.
 const run={...player(),slot:4,rigWalk:1,rigRun:1}
 const start=rigPose(run,0).tip
 for(let i=0;i<=32;i++){
  run.stride=i*PI/16
  const t=rigPose(run,0).tip
  assert(t[1]<-.21&&t[2]<-.7)
  if(i===32)assert(hypot(...sub(t,start))<1e-6)
 }
 console.log('PASS ADS focal progression, settled aim, focal gain and muzzle alignment on four aspect ratios')
})

require('./core.cjs')(()=>{
 globalThis.options={...defaults}
 const p={...player(),slot:1,ads:1},f=rigPose(p,0).f,m=loadout.x4.mesh
 // Measure the actual top edges of both GX-9 sights in view space.
 const posts=[[],[]]
 for(let i=0;i<m.length/10;i++){
  const local=m.subarray(i*10,i*10+3),v=[0,0,0]
  for(let k=0;k<4;k++){
   const weight=m.skin[i*8+4+k]
   if(!weight)continue
   const point=pos(blockFrame(m.pose,12*m.skin[i*8+k]),local)
   for(let j=0;j<3;j++)v[j]+=point[j]*weight
  }
  const [x,y,z]=pos(f,v)
  if(y<-.001)continue
  if(z>-.58&&z<-.55)posts[0].push([x,y])
  if(z>-.38&&z<-.35)posts[1].push([x,y])
 }
 for(const group of posts){
  const xs=group.map(a=>a[0])
  assert(xs.length>8&&min(...xs)<0&&max(...xs)>0)
  assert(abs(min(...xs)+max(...xs))<.00002)
  assert(abs(max(...group.map(a=>a[1])))<.00002)
 }
 console.log('PASS GX-9 mechanical front and rear sights aligned to ADS center')
})
