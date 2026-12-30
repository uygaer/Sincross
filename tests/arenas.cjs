require('./core.cjs')(()=>{
 const refs=[],out=new Mesh()
 for(const id of [0,1,2,0,2,1]){
  setArena(id)
  const mesh=currentArenaMesh()
  if(refs[id])assert.equal(refs[id],mesh)
  else{
   refs[id]=mesh
   assert(mesh.every(Number.isFinite))
   assert.equal(mesh.length%30,0)
   if(id!==1){
    // All three vertices must be on one exterior side. A center-only
    // test misses the corners of wide tilted leaf cards.
    const [w,d]=limits
    let leaves=0
    for(let i=0;i<mesh.length;i+=30){
     if(mesh[i+9]!==36)continue
     const xs=[mesh[i],mesh[i+10],mesh[i+20]],zs=[mesh[i+2],mesh[i+12],mesh[i+22]]
     assert(min(...xs)>w+.59||max(...xs)<-w-.59||min(...zs)>d+.59||max(...zs)<-d-.59,
      'Foliage crossed the perimeter in '+arenas[id].name)
     leaves++
    }
    assert(leaves>0)
   }
   const data=decodeAsset(roomFLAC[arenas[id].room])
   assert.equal(String.fromCharCode(...new Uint8Array(data).slice(0,4)),'fLaC')
   for(const time of [0,.3,31.71,68.4,94.2]){
    out.reset()
    outdoors(out,time)
    assert(out.n>0&&out.n%30===0&&out.data().every(Number.isFinite))
   }
  }
  assert.equal(surfaceMap,id)
  for(const [x,z,,,y] of cover){
   const floor=surfaceHit([x,y+.28,z],[0,-1,0])
   assert(floor&&abs(floor.t-.28)<.024)
  }
  assert.equal(new Set(arenas.map(a=>a.room)).size,3)
 }
 for(let j=0;j<liftLine.length-1;j++){
  for(let n=0;n<=20;n++)assert(cableHeight(j,n/20)-3.21>-8,'Cabin below sea level')
  assert.equal(cableHeight(j,0),liftLine[j][1])
  assert(abs(cableHeight(j,1)-liftLine[j+1][1])<1e-5)
 }
 console.log('PASS all three cached environments, roof hits after switches, outdoor motion, room audio and lift supports')
})
