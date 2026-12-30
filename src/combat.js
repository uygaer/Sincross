// Optional Roy rig. Both palms are centred on the wrist in model space.
// The authored clips drive rotations. FK retains the new joint spacings,
// including the shorter palm and the stagger of the little finger.
function combatMesh(){
 const d=combatData
 if(!d.mesh){
  const mesh=d.mesh=unpackModel(d,58)
  for(let i=8;i<mesh.length;i+=10)mesh[i]=1
  mesh.pose=new Float32Array(36*12)
  d.v=d.i=d.weights=null
 }
 return d.mesh
}
// Work in a palm frame built from the Roy knuckles, with the second axis
// pointing into the curl. Values here are independent of camera and sway.
function combatPalm(){
 const fingers=combatData.frames[0][3]
 const joint=i=>fingers[i].slice(1,4)
 const across=norm(sub(joint(0),joint(9)))
 const up=norm(cross(across,joint(3)))
 return [across,up,cross(up,across),O]
}
let combatBasis
function seatCombatPair(mesh,amount,close){
 const basis=combatBasis??=combatPalm()
 const palm=blockFrame(sharedArms.pose,31*12)
 const wrist=pos(palm,combatData.frames[0][0])
 const center=pos(blockFrame(mesh.pose,12),[0,-.0845,0])
 const up=vec(palm,basis[1]),forward=vec(palm,basis[2])
 const delta=sub(center,wrist)
 const shift=add(mul(up,clamp(.034-dot(delta,up),-.012,.030)),
                 mul(forward,clamp(.049-dot(delta,forward),-.020,.049)))
 // During the two-hand close, place the support fingers at the latch
 // on the little-finger side. Move the whole chain before elbow IK.
 if(close){
  const offset=vec(palm,vec(basis,[-.061,.029,.015]))
  const pose=sharedArms.pose
  for(let j=15;j<26*12;j+=4)pose[j]+=close*offset[(j>>2)%3]
 }
 // Translate all four joints together so each pin retains its exact axis.
 for(let j=3;j<48;j+=4)mesh.pose[j]+=amount*shift[(j>>2)%3]
}

// Guides for each phalanx in palm space. Steer only the bend direction.
// Retain roll from the source clip, and solve the following joint from
// the corrected parent. Native joint lengths and the fingertip pads stay intact.
const combatWrap=[
 [ 0,42,20],[-4, 4,-25],[-6,-6,-26],
 [ 0,49,11],[-4, 2,-28],[-6,-6,-26],
 [-1,43, 4],[-3, 6,-25],[-5,-4,-24],
 [-1,36, 3],[-2, 5,-18],[-3, 0,-20],
 [29,34,17],[5,28,23],[-25,5,28]
]
const combatThumb=[[21,34,22],[16,21,24],[12,6,22]]
function combatGuides(chain){
 return combatWrap.map((goal,i)=>{
  const m=chain[i]
  const dir=norm(sub(loadout.bind[m[0]+(i%3===2?0:1)],loadout.bind[m[0]-(i%3===2?1:0)]))
  const axis=[0,1,2].map(j=>m[4+j]*dir[0]+m[7+j]*dir[1]+m[10+j]*dir[2])
  const basis=combatBasis??=combatPalm()
  return [axis,vec(basis,norm(goal)),i<12?null:vec(basis,norm(combatThumb[i-12])),dir]
 })
}
let combatAxes
function steerCombat(out,k,axis,palm,goal,weight){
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

// Right thumb in the palm frame at the stable 2.80 s handle grip.
const closedThumbFrames = [[[0.9662458,-0.0143769,0.2572212],[-0.0389152,0.9788398,0.2008947],[-0.2546665,-0.2041234,0.9452403]],[[0.946311,-0.025078,0.3222842],[-0.0276794,0.9870387,0.1580789],[-0.3220712,-0.1585124,0.9333513]],[[0.7448771,-0.6423215,0.1805038],[0.4829206,0.7057113,0.5184204],[-0.4603761,-0.2989904,0.8358582]]]
function combatPose(ring=false,grip=0,uzo=false,hold=0,pump=null){
 const mesh=combatMesh(),out=mesh.pose,src=sharedArms.pose
 for(let side=0;side<2;side++){
  const base=side*216,offset=side===0?25:0
  const [anchor,rest,toward,chain]=combatData.frames[side]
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
    out[k+24]=mix(out[k],out[k+12],uzo&&side===1 ? .57 : .84)
   }
  }
  if(uzo&&side===1){
   // Turn the buckle under the support wrist with the cuff, about its own axis.
   const band=blockFrame(out,base+24),angle=-.86
   for(let j=0;j<3;j++){
    const v=band[j],a=cross(end,v),b=cross(end,a)
    for(let r=0;r<3;r++)out[base+24+4*r+j]=v[r]+sin(angle)*a[r]+(1-cos(angle))*b[r]
   }
  }
  for(let r=0;r<3;r++)out[base+4*r+3]=out[base+4*r+15]=out[base+4*r+27]=wrist[r]
  // The thumb can move freely while extended on the knife. As it folds
  // over the index pad, follow the outside of the grip. On the UZO only
  // guide the lifted thumb toward the barrel, retaining the thumb sweep.
  let thumb=0
  if(!side&&(grip||uzo)){
   combatAxes??=combatGuides(chain)
   const tip=vec(blockFrame(src,chain[14][0]*12),combatAxes[14][3])
   const spread=dot(tip,vec(palm,combatBasis[0]))
   thumb=uzo ? .78*phase(spread,.05,.89) : .88*grip*(1-phase(spread,-.46,.36))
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
   if(!side&&(i<12?grip:thumb)){
    const [axis,local,fold]=combatAxes[i]
    steerCombat(out,k,axis,palm,uzo?fold:local,i<12?grip*.87:thumb)
   }
   if(pump&&!side&&pump.wrap&&i<12){
    combatAxes??=combatGuides(chain)
    steerCombat(out,k,combatAxes[i][0],pump.body,pumpCurl[i],pump.wrap)
   }
   if(hold&&!side&&i>=12){
    const target=closedThumbFrames[i-12]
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
function combatRack(f,weight){
 const pose=combatMesh().pose,receiver=blockFrame(uzoPose,53*12),bolt=blockFrame(uzoPose,58*12)
 const pivot=[-.0562,1.444,.5576]
 const handle=mul(add(pos(receiver,pivot),pos(bolt,pivot)),.5)
 const target=pos(f,add(handle,vec(receiver,[-.007,.0115,.0185])))
 const index=pos(blockFrame(pose,22*12),combatData.frames[1][3][1].slice(1,4))
 const axis=norm(vec(f,receiver[0])),angle=-.5*weight
 const turn=I.slice(0,3).map(v=>{
  const a=cross(axis,v)
  return add(add(v,mul(a,sin(angle))),mul(cross(axis,a),1-cos(angle)))
 })
 turn[3]=sub(add(index,mul(sub(target,index),weight)),vec(turn,index))
 transformArm(turn,18,36,pose)
}
