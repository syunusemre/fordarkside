// Keep the original meshes for picking, pose animation and interaction.
const drawing=(()=>{
 if(!renderer)return null
 const white=()=>shape('batchWhite',()=>new T.MeshStandardMaterial({roughness:.75}))
 const temp=new T.Matrix4(),inverse=new T.Matrix4()
 function collect(owner,parts,dynamic,cell=false){
  const groups=new Map()
  for(const m of parts){
   const mat=m.material
   if(!m.isMesh||m.isInstancedMesh||mat.transparent||!m.visible||mat.vertexColors||m.scale.x<=0)continue
   const color=mat.isMeshStandardMaterial&&!mat.map&&!mat.bumpMap&&mat.roughness===.75&&!mat.metalness
   const pos=m.matrixWorld.elements
   const key=[m.geometry.id,color?'rgb':mat.id,m.castShadow,m.receiveShadow,cell?Math.round(pos[12]/4):0,cell?Math.round(pos[14]/4):0].join('/')
   if(!groups.has(key))groups.set(key,{color,items:[]})
   groups.get(key).items.push(m)
  }
  const sets=[]
  for(const {color,items} of groups.values()){
   if(items.length<3)continue
   const first=items[0]
   const mesh=new T.InstancedMesh(first.geometry,color?white():first.material,items.length)
   mesh.castShadow=first.castShadow;mesh.receiveShadow=first.receiveShadow
   mesh.raycast=()=>{}
   for(const [i,m] of items.entries()){
    m.layers.set(1)
    mesh.setMatrixAt(i,m.matrixWorld)
    if(color)mesh.setColorAt(i,m.material.color)
   }
   if(dynamic){
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    sets.push({mesh,items})
   }else mesh.computeBoundingSphere()
   owner.add(mesh)
  }
  return sets
 }
 function cat(c){
  const list=[]
  // Leave optional wearables, blinking eyes and interchangeable poses independent.
  const skip=new Set([...c.acc,...c.eyes,c.tail,c.mouth,c.tongue])
  function scan(m){
   if(skip.has(m))return
   if(m.isMesh)list.push(m)
   for(const child of m.children)scan(child)
  }
  scan(c.root)
  c.groups=collect(c.root,list,true)
  for(const {mesh} of c.groups)mesh.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),3.4)
 }
 function place(){
  room.updateMatrixWorld(true)
  const fixed=[],moving=new Set([ball,room.userData.sky,room.userData.inside,...drifting,...ripples,...bulbs,...furnishings,fire])
  for(const s of rides){
   moving.add(s.arm);moving.add(s.prop)
   for(const part of s.pieces||[])moving.add(part)
  }
  function scan(m){
   if(moving.has(m)||!m.visible)return
   if(m.isMesh)fixed.push(m)
   for(const child of m.children)scan(child)
   if(m!==room){m.matrixAutoUpdate=false;m.matrixWorldAutoUpdate=false}
  }
  if(home<8)scan(room)
  collect(room,fixed,false,true)
  room.userData.weather=collect(room,drifting,true)
  for(const {mesh} of room.userData.weather)mesh.boundingSphere=new T.Sphere(new T.Vector3(),20)
 }
 // The shadow map only affects fragments inside the light's clip volume.
 // At the edges of a large park the entire volume can be outside the camera.
 const view=new T.Frustum(),corner=new T.Vector3(),clip=new T.Matrix4()
 function overlaps(light){
  const sun=light.shadow.camera
  inverse.multiplyMatrices(sun.matrixWorld,sun.projectionMatrixInverse)
  let outside=63
  for(let i=0;i<8&&outside;i++){
   corner.set(i&1?1:-1,i&2?1:-1,i&4?1:-1).applyMatrix4(inverse)
   for(let j=0;j<6;j++)if(view.planes[j].distanceToPoint(corner)>=-.1)outside&=~(1<<j)
  }
  return !outside
 }
 function update(){
  view.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  const light=scene3.children.find(m=>m.isDirectionalLight&&m.castShadow)
  if(light&&renderer.shadowMap.enabled){
   light.shadow.updateMatrices(light)
   light.shadow.autoUpdate=!light.shadow.map||overlaps(light)
  }
  for(const c of cats3){
   if(!c.root.visible)continue
   const bounds=c.groups[0]?.mesh
   if(bounds&&!view.intersectsObject(bounds)&&(!light?.shadow.autoUpdate||!light.shadow.getFrustum().intersectsObject(bounds)))continue
   inverse.copy(c.root.matrixWorld).invert()
   for(const {mesh,items} of c.groups){
    for(let i=0;i<items.length;i++)mesh.setMatrixAt(i,temp.multiplyMatrices(inverse,items[i].matrixWorld))
    mesh.instanceMatrix.needsUpdate=true
   }
  }
  for(const {mesh,items} of room?.userData.weather||[]){
   for(let i=0;i<items.length;i++)mesh.setMatrixAt(i,items[i].matrixWorld)
   mesh.instanceMatrix.needsUpdate=true
  }
 }
 return {place,cat,update}
})()
