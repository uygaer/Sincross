// Optional tactical rig. Both palms are centred on the wrist in model space.
// The authored clips drive rotations. FK retains the new joint spacings,
// including the shorter palm and the stagger of the little finger.
function tacticalMesh(){
 const d=tacticalData
 if(!d.mesh){
  const mesh=d.mesh=unpackModel(d,59)
  const ao=new Uint8Array(decodeAsset(d.ao))
  for(let i=8,j=0;i<mesh.length;i+=10)mesh[i]=ao[j++]/255
  mesh.pose=new Float32Array(36*12)
  d.v=d.i=d.weights=d.ao=null
 }
 return d.mesh
}
// Work in a palm frame built from the glove knuckles, with the second axis
// pointing into the curl. Values here are independent of camera and sway.
function tacticalPalm(){
 const fingers=tacticalData.frames[0][3]
 const joint=i=>fingers[i].slice(1,4)
 const across=norm(sub(joint(0),joint(9)))
 const up=norm(cross(across,joint(3)))
 return [across,up,cross(up,across),O]
}
let tacticalBasis
function seatTacticalPair(mesh,amount,close){
 const basis=tacticalBasis??=tacticalPalm()
 const palm=blockFrame(sharedArms.pose,31*12)
 const wrist=pos(palm,tacticalData.frames[0][0])
 const center=pos(blockFrame(mesh.pose,12),[0,-.0845,0])
 const up=vec(palm,basis[1]),forward=vec(palm,basis[2])
 // Opposite handle sweeps toward the heel during the closed catch.
 // Seat the pair by its midpoint so both rails stay under the fingers.
 const other=pos(blockFrame(mesh.pose,36),[0,-.0845,0])
 const caught=phase(dot(sub(center,other),forward),.009,.030)
 const delta=sub(center,wrist)
 const shift=add(mul(up,clamp(.034-dot(delta,up),-.012,.030)),
                 mul(forward,clamp(.056+.015*caught-dot(delta,forward),-.042,.078)))
 // During the two-hand close, place the support fingers at the latch
 // on the little-finger side. Move the whole chain before elbow IK.
 if(close){
  const offset=vec(palm,vec(basis,[-.061,.029,.030]))
  const pose=sharedArms.pose
  for(let j=15;j<26*12;j+=4)pose[j]+=close*offset[(j>>2)%3]
 }
 // Translate all four joints together so each pin retains its exact axis.
 for(let j=3;j<48;j+=4)mesh.pose[j]+=amount*shift[(j>>2)%3]
}

// Guides for each phalanx in palm space. Steer only the bend direction.
// Retain roll from the source clip, and solve the following joint from
// the corrected parent. Native joint lengths and the fingertip pads stay intact.
const tacticalWrap=[
 [ 0,42,12],[-3,11,-25],[-3, 2,-26],
 [ 0,49, 6],[-3,12,-26],[-2, 2,-26],
 [ 0,43, 3],[-3,13,-24],[-2, 4,-24],
 [ 0,36, 1],[-4,19,-18],[-1,11,-20],
 [25,39,18],[3,35,19],[-27,1,23]
]
const tacticalThumb=[[21,34,22],[16,21,24],[12,6,22]]
function tacticalGuides(chain){
 return tacticalWrap.map((goal,i)=>{
  const m=chain[i]
  const dir=norm(sub(loadout.bind[m[0]+(i%3===2?0:1)],loadout.bind[m[0]-(i%3===2?1:0)]))
  const axis=[0,1,2].map(j=>m[4+j]*dir[0]+m[7+j]*dir[1]+m[10+j]*dir[2])
  const basis=tacticalBasis??=tacticalPalm()
  return [axis,vec(basis,norm(goal)),i<12?null:vec(basis,norm(tacticalThumb[i-12])),dir]
 })
}
let tacticalAxes
function steerTactical(out,k,axis,palm,goal,weight){
 const a=out[k]*axis[0]+out[k+1]*axis[1]+out[k+2]*axis[2]
 const b=out[k+4]*axis[0]+out[k+5]*axis[1]+out[k+6]*axis[2]
 const c=out[k+8]*axis[0]+out[k+9]*axis[1]+out[k+10]*axis[2]
 // Transform the target directly, avoiding temporary vectors per finger.
 const x=mix(a,palm[0][0]*goal[0]+palm[1][0]*goal[1]+palm[2][0]*goal[2],weight)
 const y=mix(b,palm[0][1]*goal[0]+palm[1][1]*goal[1]+palm[2][1]*goal[2],weight)
 const z=mix(c,palm[0][2]*goal[0]+palm[1][2]*goal[1]+palm[2][2]*goal[2],weight)
 const n=1/max(.0001,sqrt(x*x+y*y+z*z))
 const u=(b*z-c*y)*n,v=(c*x-a*z)*n,w=(a*y-b*x)*n
 const scale=1/max(.001,1+n*(a*x+b*y+c*z))
 for(let j=k;j<k+3;j++){
  const h=out[j],l=out[j+4],m=out[j+8]
  const dx=v*m-w*l,dy=w*h-u*m,dz=u*l-v*h
  out[j]=h+dx+(v*dz-w*dy)*scale
  out[j+4]=l+dy+(w*dx-u*dz)*scale
  out[j+8]=m+dz+(u*dy-v*dx)*scale
 }
}

const tacticalThumbHold=[[[0.7981254,0.5416691,-0.2638011],[-0.453293,0.8282938,0.3293253],[0.3968901,-0.1432637,0.906617]],[[0.7569981,0.6454479,0.101743],[-0.5704956,0.5769538,0.5845167],[0.3185739,-0.5005217,0.8049777]],[[0.8217405,-0.5279444,0.2145173],[-0.1032231,0.2323115,0.9671488],[-0.5604355,-0.8168883,0.1364037]]]
function tacticalPose(ring=false,grip=0,uzo=false,hold=0,pump=null){
 const mesh=tacticalMesh(),out=mesh.pose,src=sharedArms.pose
 for(let side=0;side<2;side++){
  const base=side*216,offset=side===0?25:0
  const [anchor,rest,toward,chain]=tacticalData.frames[side]
  const palm=blockFrame(src,12*(offset+6)),wrist=pos(palm,anchor)
  if(pump){
   const shift=side?pump.left:pump.right
   for(let r=0;r<3;r++)wrist[r]+=shift[r]
  }
  // Rotate the cuff from the hand toward the solved elbow rather than
  // inheriting an unrelated twist angle from the original sleeve.
  const start=norm(vec(palm,rest)),end=norm(vec(blockFrame(src,12*(offset+5)),toward))
  if(uzo&&side===1){
   // Take the sharp bend out of the support wrist and clear the receiver.
   end[0]-=.085;end[1]+=.09
   const length=hypot(...end)
   for(let r=0;r<3;r++)end[r]/=length
   wrist[0]-=.010;wrist[1]+=.002
  }
  const axis=cross(start,end),denom=max(.00001,1+dot(start,end))
  for(let j=0;j<3;j++){
   const v=palm[j],a=cross(axis,v),b=cross(axis,a)
   for(let r=0;r<3;r++){
    const k=base+4*r+j
    out[k]=v[r]
    out[k+12]=v[r]+a[r]+b[r]/denom
    out[k+24]=mix(out[k],out[k+12],.96)
   }
  }
  for(let r=0;r<3;r++)out[base+4*r+3]=out[base+4*r+15]=out[base+4*r+27]=wrist[r]
  // The thumb can move freely while extended on the knife. As it folds
  // over the index pad, follow the outside of the grip. On the UZO only
  // guide the lifted thumb toward the barrel, retaining the thumb sweep.
  let thumb=0,clearance=0
  if(!side&&(grip||uzo)){
   tacticalAxes??=tacticalGuides(chain)
   const tip=vec(blockFrame(src,chain[14][0]*12),tacticalAxes[14][3])
   const spread=dot(tip,vec(palm,tacticalBasis[0]))
   thumb=uzo ? .78*phase(spread,.05,.89) : .97*grip*(1-phase(spread,-.46,.36))
   // Arc the thumb base outward while transitioning between extended
   // and folded grips. A straight blend crosses the index pad.
   if(!uzo)clearance=grip*(.17+1.28*thumb)*(1-thumb)
  }
  // Each row stores source bone, native pivot and bind-axis correction.
  for(let i=0;i<15;i++){
   const m=chain[i],k=base+36+12*i,parent=i%3?k-12:base
   for(let row=0;row<12;row+=4){
    const n=m[0]*12+row,r=k+row
    const x=src[n],y=src[n+1],z=src[n+2]
    out[r]=x*m[4]+y*m[7]+z*m[10]
    out[r+1]=x*m[5]+y*m[8]+z*m[11]
    out[r+2]=x*m[6]+y*m[9]+z*m[12]
   }
   if(!side&&(i<12?grip:thumb||clearance)){
    const [axis,local,fold]=tacticalAxes[i]
    steerTactical(out,k,axis,palm,uzo?fold:local,i<12?grip*.87:thumb)
    if(i===12&&clearance)steerTactical(out,k,axis,palm,tacticalBasis[0],clearance)
   }
   if(pump&&!side&&pump.wrap&&i<12){
    tacticalAxes??=tacticalGuides(chain)
    steerTactical(out,k,tacticalAxes[i][0],pump.body,pumpCurl[i],pump.wrap)
   }
   if(hold&&!side&&i>=12){
    const target=tacticalThumbHold[i-12]
    const goal=[vec(palm,target[0]),vec(palm,target[1]),vec(palm,target[2]),O]
    const rot=hold===1?goal:blendGrip(blockFrame(out,k),goal,hold)
    for(let j=0;j<3;j++)for(let r=0;r<3;r++)out[k+r*4+j]=rot[j][r]
   }
   if(uzo&&i>=12){
    const scale=i===12 ? .93 : .86
    for(let j=k;j<k+12;j+=4)for(let l=0;l<3;l++)out[j+l]*=scale
   }
   for(let row=0;row<12;row+=4){
    const r=k+row,p=parent+row
    out[r+3]=out[p+3]+(out[p]-out[r])*m[1]+(out[p+1]-out[r+1])*m[2]+(out[p+2]-out[r+2])*m[3]
   }
  }
  // The authored Karambit ring follows the right index PIP. Place the
  // entire hand on that pivot without scaling the finger or changing spin.
  if(ring&&side===0){
   const target=pos(blockFrame(src,33*12),loadout.bind[33])
   const current=pos(blockFrame(out,4*12),chain[1].slice(1,4))
   const correction=sub(target,current)
   for(let i=0;i<216;i+=12)for(let r=0;r<3;r++)out[i+r*4+3]+=correction[r]
  }
 }
 return mesh
}

// The charging handle is skinned halfway between receiver and bolt.
// Match the contact to that same point as the action travels. Pivot the
// whole support hand at the index knuckle so the thumb opposes the pull.
function tacticalRack(f,weight){
 const pose=tacticalMesh().pose,receiver=blockFrame(uzoPose,53*12),bolt=blockFrame(uzoPose,58*12)
 const pivot=[-.0562,1.444,.5576]
 const handle=mul(add(pos(receiver,pivot),pos(bolt,pivot)),.5)
 const target=pos(f,add(handle,vec(receiver,[-.007,.0115,.0185])))
 const index=pos(blockFrame(pose,22*12),tacticalData.frames[1][3][1].slice(1,4))
 const axis=norm(vec(f,receiver[0])),angle=-.5*weight
 const turn=I.slice(0,3).map(v=>{
  const a=cross(axis,v)
  return add(add(v,mul(a,sin(angle))),mul(cross(axis,a),1-cos(angle)))
 })
 turn[3]=sub(add(index,mul(sub(target,index),weight)),vec(turn,index))
 transformArm(turn,18,36,pose)
}
