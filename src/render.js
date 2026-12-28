function linkShaders(gl,vert,frag){
 const program=gl.createProgram()
 for(const [type,code] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
  const shader=gl.createShader(type)
  gl.shaderSource(shader,code)
  gl.compileShader(shader)
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
  gl.attachShader(program,shader);gl.deleteShader(shader)
 }
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 return program
}
const gloveSources={shell:'assets/shell.jpg',normal:'assets/normal.jpg',orm:'assets/orm.jpg'}
function renderer(canvas,world){
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'})
 if(!gl)throw Error('WebGL 2 gerekli. Chrome veya Edge’de donanım hızlandırmayı açıp yeniden dene.')
 const program=linkShaders(gl,vertexGLSL,fragmentGLSL)
 gl.useProgram(program)
 const loc=name=>gl.getUniformLocation(program,name)
 const blur=motionPass(gl,program,loc)
 const layer=loc('layer'),axes=loc('axes'),eye=loc('eye'),lens=loc('lens'),clock=loc('clock'),feet=loc('feet[0]'),glow=loc('flash')
 gl.enable(gl.DEPTH_TEST)
 // Complete 1x1 textures keep rendering valid during asynchronous decode.
 const fabrics=[['shell','gloveColor',[54,61,69]],['normal','gloveNormal',[128,128,255]],['orm','gloveORM',[248,170,0]]]
 fabrics.push(['uzo','uzoTex',[54,59,65]])
 for(const id of ['mp','x4','bf','sg'])fabrics.push([id,id+'Tex',[47,54,61]])
 // Motion blur owns 12 and 13. Keep both static maps separate from its targets.
 fabrics.push(['assets/detail.jpg','surfaceTex',[128,128,160],14],['assets/logo.webp','logoTex',[12,30,47],15])
 const anis=gl.getExtension('EXT_texture_filter_anisotropic')
 const filter=anis?Math.min(4,gl.getParameter(anis.MAX_TEXTURE_MAX_ANISOTROPY_EXT)):1
 const bones=loc('bones[0]')
 for(const [i,[file,sampler,pixel,slot=i<3?i+1:i+4]] of fabrics.entries()){
  const tex=gl.createTexture(),unit=gl.TEXTURE0+slot
  gl.uniform1i(loc(sampler),slot)
  gl.activeTexture(unit);gl.bindTexture(gl.TEXTURE_2D,tex)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([...pixel,255]))
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  if(typeof Image!=='undefined'){
   const source=new Image()
   source.onload=()=>{
    gl.activeTexture(unit);gl.bindTexture(gl.TEXTURE_2D,tex)
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source)
    gl.generateMipmap(gl.TEXTURE_2D)
    if(anis&&[7,8,11,14,15].includes(slot))gl.texParameterf(gl.TEXTURE_2D,anis.TEXTURE_MAX_ANISOTROPY_EXT,filter)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
    gl.activeTexture(gl.TEXTURE0)
   }
   source.onerror=()=>console.warn('Viewmodel texture unavailable',file)
   source.src=slot>=14?file:i<3?gloveSources[file]:'data:image/jpeg;base64,'+(armory[file]||loadout[file]).image
  }
 }
 gl.activeTexture(gl.TEXTURE0)

 const bend=loc('bend')
 let sharedVbo,sharedWeights
 function batch(data,instanced=false){
  const vao=gl.createVertexArray(),vbo=data===sharedArms?sharedVbo:gl.createBuffer()
  if(data===uzoMesh)sharedVbo=vbo
  gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER,vbo)
  if(data&&data!==sharedArms)gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW)
  for(let i=0;i<3;i++){
   gl.enableVertexAttribArray(i)
   gl.vertexAttribPointer(i,i===2?4:3,gl.FLOAT,false,40,i*12)
  }
  if(data?.indices){
   const faces=gl.createBuffer()
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,faces)
   gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,data.indices,gl.STATIC_DRAW)
  }
  if(data?.skin){
   const weights=data===sharedArms?sharedWeights:gl.createBuffer()
   if(data===uzoMesh)sharedWeights=weights
   gl.bindBuffer(gl.ARRAY_BUFFER,weights)
   if(data!==sharedArms)gl.bufferData(gl.ARRAY_BUFFER,data.skin,gl.STATIC_DRAW)
   for(let i=0;i<2;i++){
    gl.enableVertexAttribArray(9+i)
    gl.vertexAttribPointer(9+i,4,gl.FLOAT,false,32,i*16)
   }
  }
  if(instanced){
   const transforms=gl.createBuffer()
   gl.bindBuffer(gl.ARRAY_BUFFER,transforms)
   gl.bufferData(gl.ARRAY_BUFFER,maxBots*8*48,gl.DYNAMIC_DRAW)
   for(let i=0;i<4;i++){
    gl.enableVertexAttribArray(i+3)
    gl.vertexAttribPointer(i+3,3,gl.FLOAT,false,48,i*12)
    gl.vertexAttribDivisor(i+3,1)
   }
   // Only bot batches need a previous pose. A visibility change must not
   // pair one bot's old limbs with another bot's current transforms.
   let history,previousPoses
   return ({frames,count,indexCount},motion,track=false)=>{
    if(track){
     if(!history)history=new Float32Array(frames.length)
     if(motion){
      gl.bindVertexArray(vao)
      if(!previousPoses){
       previousPoses=gl.createBuffer()
       gl.bindBuffer(gl.ARRAY_BUFFER,previousPoses)
       gl.bufferData(gl.ARRAY_BUFFER,history.byteLength,gl.DYNAMIC_DRAW)
       for(let i=0;i<4;i++){
        gl.enableVertexAttribArray(i+11)
        gl.vertexAttribPointer(i+11,3,gl.FLOAT,false,48,i*12)
        gl.vertexAttribDivisor(i+11,1)
       }
      }else gl.bindBuffer(gl.ARRAY_BUFFER,previousPoses)
      gl.bufferSubData(gl.ARRAY_BUFFER,0,motion.sameBots?history:frames,0,count*12)
     }
     history.set(frames.subarray(0,count*12))
    }
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER,transforms)
    gl.bufferSubData(gl.ARRAY_BUFFER,0,frames,0,count*12)
    if(data.indices)gl.drawElementsInstanced(gl.TRIANGLES,indexCount??data.indices.length,gl.UNSIGNED_SHORT,0,count)
    else gl.drawArraysInstanced(gl.TRIANGLES,0,data.length/10,count)
   }
  }
  let capacity=0
  const submit=function(mode,d=data){
   gl.uniform1i(layer,mode)
   gl.bindVertexArray(vao)
   if(!data){
    gl.bindBuffer(gl.ARRAY_BUFFER,vbo)
    if(d.byteLength>capacity){
     capacity=2**Math.ceil(Math.log2(d.byteLength))
     gl.bufferData(gl.ARRAY_BUFFER,capacity,gl.STREAM_DRAW)
    }
    if(d.byteLength)gl.bufferSubData(gl.ARRAY_BUFFER,0,d)
   }
   gl.drawArrays(gl.TRIANGLES,0,d.length/10)
  }
  submit.replace=next=>{
   data=next
   gl.bindBuffer(gl.ARRAY_BUFFER,vbo)
   gl.bufferData(gl.ARRAY_BUFFER,next,gl.STATIC_DRAW)
  }
  return submit
 }
 const environment=batch(world),characters=batch(),item=batch()
 const depth=gl.createTexture(),fbo=gl.createFramebuffer(),size=2048
 gl.bindTexture(gl.TEXTURE_2D,depth)
 gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,size,size)
 for(const [key,value] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,key,value)
 gl.bindFramebuffer(gl.FRAMEBUFFER,fbo)
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depth,0)
 gl.drawBuffers([gl.NONE])
 gl.readBuffer(gl.NONE)
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Gölge haritası oluşturulamadı.')
 // Keep the comparison sampler complete without sampling the render target.
 const dummy=gl.createTexture()
 gl.bindTexture(gl.TEXTURE_2D,dummy)
 gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,1,1)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE)
 const theme=loc('theme')
 let loaded=arenaId
 function bake(){
 gl.uniform1i(theme,arenaId)
 gl.bindTexture(gl.TEXTURE_2D,dummy)
 gl.bindFramebuffer(gl.FRAMEBUFFER,fbo)
 gl.viewport(0,0,size,size)
 gl.clear(gl.DEPTH_BUFFER_BIT)
 environment(0)
 gl.bindFramebuffer(gl.FRAMEBUFFER,null)
 gl.bindTexture(gl.TEXTURE_2D,depth)
 }
 bake()
 function camera(f,fov){
  gl.uniformMatrix3fv(axes,false,f.slice(0,3).flat())
  gl.uniform3fv(eye,f[3])
  gl.uniform2f(lens,canvas.height/canvas.width/tan(fov/2),1/tan(fov/2))
 }
 const sandGlove=loc('sandGlove'),palm=loc('palm'),pressure=loc('pressure')
 const rigs=new Map()
 // Upload both poses before the first switch, then stream only transforms.
 for(const mesh of [uzoMesh,sharedArms,...rigs125.filter(d=>d?.mesh).map(d=>d.mesh)])rigs.set(mesh,batch(mesh,true))
 function render({cam,fov,actors,view,shadows,time,flash,robots,moving,hands,contact,viewFov,viewCam},dt){
  if(loaded!==arenaId){
   blur.reset();loaded=arenaId;environment.replace(currentArenaMesh());bake()
  }
  const motion=blur.begin(cam,fov,moving,dt,canvas.width,canvas.height)
  gl.viewport(0,0,canvas.width,canvas.height)
  gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT)
  gl.uniform3fv(feet,shadows)
  gl.uniform1f(clock,time)
  gl.uniform1f(glow,flash)
  gl.uniform2f(pressure,contact?contact[4]:0,contact?contact[5]:-1)
  if(contact)gl.uniform4f(palm,...contact.slice(0,4))
  camera(cam,fov)
  environment(1)
  characters(1,actors)
  gl.uniform1i(layer,3)
  for(const [mesh,group] of robots.parts){
   if(!group.count)continue
   if(!rigs.has(mesh))rigs.set(mesh,batch(mesh,true))
   rigs.get(mesh)(group,motion,!!moving)
  }
  // Resolve before the independent first-person camera and 2D HUD.
  if(motion)blur.finish(motion)
  if(view){
   gl.clear(gl.DEPTH_BUFFER_BIT)
   camera(viewCam,viewFov)
   if(view.length)item(2,view)
   gl.uniform1i(sandGlove,options.sandGlove?1:0)
   gl.uniform1i(layer,4)
   for(const [mesh,group] of hands.parts){
    if(!group.count)continue
    gl.uniform1f(bend,mesh===loadout.mp.mesh?(hands.optic||0):0)
    if(mesh===uzoMesh)gl.uniform4fv(bones,uzoPose)
    else if(mesh.pose)gl.uniform4fv(bones,mesh.pose)

    rigs.get(mesh)(group)
   }
  }
 }
 render.resetMotion=blur.reset
 return render
}
