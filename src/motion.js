// Resolve only this frame's color along its screen-space motion. No frame
// blending: stopping the camera cannot leave a previous image on screen.
const blurVertex=`#version 300 es
void main(){
 vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 gl_Position=vec4(p*2.-1.,0.,1.);
}`
const blurFragment=`#version 300 es
precision highp float;
uniform highp sampler2D sceneTex,vectorTex;
uniform vec2 invSize;
uniform float span;
out vec4 result;
void main(){
 vec2 uv=gl_FragCoord.xy*invSize;
 ivec2 pixel=ivec2(gl_FragCoord.xy);
 vec4 field=texelFetch(vectorTex,pixel,0);
 vec2 motion=(field.rg*255.-128.)*(span/127.);
 float pixels=length(motion);
 vec3 base=texelFetch(sceneTex,pixel,0).rgb;
 if(field.a<.5||pixels<.7){result=vec4(base,1.);return;}
 int pairs=int(clamp(ceil(pixels*.36),1.,6.));
 vec2 stride=motion*invSize;
 vec3 sum=base;
 float weights=1.;
 for(int i=1;i<=6;i++){
  if(i>pairs)break;
  float t=float(i)/(float(pairs)*2.+1.);
  for(int signDir=-1;signDir<=1;signDir+=2){
   vec2 tap=uv+stride*(t*float(signDir));
   vec4 other=texture(vectorTex,tap);
   // In a pure pan both sides of a silhouette move together. During
   // strafing, reject disoccluded surfaces using depth and relative speed.
   float mismatch=length(other.rg-field.rg);
   float edge=smoothstep(.018,.072,abs(other.b-field.b));
   float w=(1.-edge*smoothstep(.01,.065,mismatch))*(1.-smoothstep(.065,.24,mismatch));
   w*=other.a*(1.-1.3*t*t);
   sum+=texture(sceneTex,tap).rgb*w;
   weights+=w;
  }
 }
 result=vec4(mix(base,sum/weights,smoothstep(.7,2.,pixels)),1.);
}`

function motionFrame(last,current,dt,amount){
 if(!last||!current||!(dt>0&&dt<.1)||!amount||
    last.player!==current.player||last.recall!==current.recall||
    last.width!==current.width||last.height!==current.height||
    hypot(...sub(last.cam[3],current.cam[3]))>2||
    dot(last.cam[2],current.cam[2])<.65)return null
 // Fixed exposure time, not a fixed fraction of one frame. The pixel cap
 // scales with resolution and strength even on a very fast flick.
 const strength=amount/100,span=min(60,current.height*.042)*strength
 if(span<.7)return null
 const gain=.016*strength/(max(dt,1/360)*span)
 const sameBots=current.visible.length===last.visible.length&&
  current.visible.every((bot,i)=>bot===last.visible[i])
 return {span,gain,sameBots}
}

// The extra framebuffer only exists while the effect is enabled. Try the
// canvas's MSAA level first, falling back to single sample on limited GPUs.
function motionTargets(gl,width,height){
 const fb=gl.FRAMEBUFFER,rb=gl.RENDERBUFFER,tex=gl.TEXTURE_2D
 const colors=[gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1]
 const samples=gl.getParameter(gl.SAMPLES)
 const supported=samples>1&&width*height*samples<=12582912&&
  [gl.RGBA8,gl.DEPTH_COMPONENT24].every(fmt=>gl.getInternalformatParameter(rb,fmt,gl.SAMPLES).includes(samples))
 function allocate(n){
  const buffers=[],textures=[],frames=[]
  function frame(){
   const f=gl.createFramebuffer()
   frames.push(f);gl.bindFramebuffer(fb,f)
   return f
  }
  function storage(slot,fmt){
   const b=gl.createRenderbuffer()
   buffers.push(b);gl.bindRenderbuffer(rb,b)
   gl.renderbufferStorageMultisample(rb,n,fmt,width,height)
   gl.framebufferRenderbuffer(fb,slot,rb,b)
  }
  const release=()=>{
   for(const f of frames)gl.deleteFramebuffer(f)
   for(const b of buffers)gl.deleteRenderbuffer(b)
   for(const t of textures)gl.deleteTexture(t)
  }
  const target=frame()
  storage(gl.DEPTH_ATTACHMENT,gl.DEPTH_COMPONENT24)
  for(const [i,slot] of colors.entries()){
   const t=gl.createTexture()
   textures.push(t);gl.bindTexture(tex,t)
   gl.texStorage2D(tex,1,gl.RGBA8,width,height)
   for(const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(tex,key,i?gl.NEAREST:gl.LINEAR)
   for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(tex,key,gl.CLAMP_TO_EDGE)
   if(n){
    storage(slot,gl.RGBA8)
    frame()
    gl.framebufferTexture2D(fb,colors[0],tex,t,0)
    if(gl.checkFramebufferStatus(fb)!==gl.FRAMEBUFFER_COMPLETE){release();return null}
    gl.bindFramebuffer(fb,target)
   }else gl.framebufferTexture2D(fb,slot,tex,t,0)
  }
  gl.drawBuffers(colors)
  if(gl.checkFramebufferStatus(fb)!==gl.FRAMEBUFFER_COMPLETE){release();return null}
  function resolve(){
   if(n)for(let i=0;i<2;i++){
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,frames[i+1])
    gl.readBuffer(colors[i])
    gl.blitFramebuffer(0,0,width,height,0,0,width,height,gl.COLOR_BUFFER_BIT,gl.NEAREST)
   }
   gl.bindFramebuffer(fb,null)
  }
  return {target,textures,resolve,release,width,height}
 }
 const targets=(supported&&allocate(samples))||allocate(0)
 gl.bindFramebuffer(fb,null);gl.bindRenderbuffer(rb,null)
 return targets
}

function motionPass(gl,program,loc){
 const exposure=loc('exposure'),oldEye=loc('oldEye'),oldAxes=loc('oldAxes'),oldLens=loc('oldLens')
 let shader,span,invSize,targets,failed=false,last=null
 function reset(){
  last=null
  if(targets&&(!options.motionBlur||!options.blurAmount)){
   targets.release();targets=null
  }
 }
 function sameCamera(a,b){
  for(let i=0;i<4;i++)for(let j=0;j<3;j++)if(a[i][j]!==b[i][j])return false
  return true
 }
 function prepare(){
  if(failed||!options.motionBlur||!options.blurAmount)return false
  if(!shader){
   try{
    shader=linkShaders(gl,blurVertex,blurFragment)
    gl.useProgram(shader)
    gl.uniform1i(gl.getUniformLocation(shader,'sceneTex'),12)
    gl.uniform1i(gl.getUniformLocation(shader,'vectorTex'),13)
    span=gl.getUniformLocation(shader,'span')
    invSize=gl.getUniformLocation(shader,'invSize')
    gl.useProgram(program)
   }catch(err){failed=true;console.warn('Motion blur unavailable',err);return null}
  }
  return true
 }
 function begin(cam,fov,visible,dt,width,height){
  if(!visible||!dt||failed){reset();return null}
  const current={cam,fov,visible,width,height,player:game.p,recall:game.recalls}
  const prev=last
  last=current
  const frame=motionFrame(prev,current,dt,options.blurAmount)
  if(!frame)return null
  // No optical flow can be generated by a fixed camera with no visible
  // skinned actors. Preserve history so the first moving frame still blurs.
  if(!visible.length&&prev.fov===fov&&sameCamera(cam,prev.cam))return null
  if(!prepare())return null
  if(!targets||targets.width!==width||targets.height!==height){
   targets?.release()
   gl.activeTexture(gl.TEXTURE0+12)
   targets=motionTargets(gl,width,height)
   gl.bindTexture(gl.TEXTURE_2D,null)
   gl.activeTexture(gl.TEXTURE0)
   if(!targets){failed=true;console.warn('Motion blur framebuffer unavailable');return null}
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER,targets.target)
  gl.uniformMatrix3fv(oldAxes,false,prev.cam.slice(0,3).flat())
  gl.uniform3fv(oldEye,prev.cam[3])
  const lens=1/tan(prev.fov*.5)
  gl.uniform2f(oldLens,height/width*lens,lens)
  gl.uniform3f(exposure,width,height,frame.gain)
  return frame
 }
 function finish(frame){
  targets.resolve()
  gl.uniform3f(exposure,0,0,0)
  gl.useProgram(shader)
  gl.disable(gl.DEPTH_TEST)
  gl.bindVertexArray(null)
  gl.uniform2f(invSize,1/targets.width,1/targets.height)
  gl.uniform1f(span,frame.span)
  for(const [i,t] of targets.textures.entries()){
   gl.activeTexture(gl.TEXTURE0+12+i)
   gl.bindTexture(gl.TEXTURE_2D,t)
  }
  gl.drawArrays(gl.TRIANGLES,0,3)
  gl.activeTexture(gl.TEXTURE0)
  gl.enable(gl.DEPTH_TEST)
  gl.useProgram(program)
 }
 return {begin,finish,reset,prepare}
}
