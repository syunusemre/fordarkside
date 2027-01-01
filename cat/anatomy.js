// A radial iris with a dark limbal ring, lighter lower half and fine spokes.
function irisMaterial(color){
 return shape('iris-'+color,()=>{
  const cv=document.createElement('canvas');cv.width=cv.height=256
  const ctx=cv.getContext('2d')
  ctx.translate(128,128)
  ctx.fillStyle=color;ctx.fillRect(-128,-128,256,256)
  for(let i=0;i<240;i++){
   ctx.rotate(Math.PI/120)
   ctx.fillStyle=i%3?'#fff5ac48':'#28163548'
   ctx.fillRect(-1.2,32+i%23,2.4,46+20*Math.sin(i*7))
  }
  const ring=ctx.createRadialGradient(0,0,0,0,0,128)
  for(const [at,c] of [[0,'#251829cc'],[.45,'#70371344'],[.68,'#fff4be45'],[.87,'#33241e22'],[1,'#20141cdd']])ring.addColorStop(at,c)
  ctx.fillStyle=ring;ctx.fillRect(-128,-128,256,256)
  const shade=ctx.createLinearGradient(0,-128,0,128)
  shade.addColorStop(0,'#1c1325ee');shade.addColorStop(.6,'#25183911');shade.addColorStop(1,'#ffefa666')
  ctx.fillStyle=shade;ctx.fillRect(-128,-128,256,256)
  const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace
  return new T.MeshStandardMaterial({map,roughness:.24,emissive:color,emissiveIntensity:.095})
 })
}
function irisShape(){
 return shape('iris-uv',()=>{
  const g=new T.SphereGeometry(1,36,24),p=g.attributes.position
  for(let i=0;i<p.count;i++)g.attributes.uv.setXY(i,.5+p.getX(i)*.5,.5+p.getY(i)*.5)
  return g
 })
}
function whiskers(head,s){
 const geo=shape('whiskers'+s,()=>{
  const points=[]
  for(let k=-1;k<=1;k++){
   const curve=new T.CatmullRomCurve3([[.156,-.137+k*.029,.611],[.38,-.125+k*.063,.649],[.66,-.145+k*.105,.599],[.88-.06*Math.abs(k),-.185+k*.14,.528]].map(([x,y,z])=>new T.Vector3(x*s,y,z)))
   const line=new T.TubeGeometry(curve,10,.005,5,false),pos=line.attributes.position
   for(const i of line.index.array){
    const p=curve.getPointAt(line.attributes.uv.getX(i))
    const q=new T.Vector3().fromBufferAttribute(pos,i).lerp(p,line.attributes.uv.getX(i)*.8)
    points.push(q.x,q.y,q.z)
   }
   line.dispose()
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  return g
 })
 oval(head,shape('silk',()=>new T.MeshBasicMaterial({color:'#fff7df',transparent:true,opacity:.82})),0,0,0,1,1,1,geo)
 for(let j=0;j<3;j++)oval(head,'#9f7761',s*(.131+.031*j),-.144+.018*(j%2),.614-j*.004,.008)
}
function pawShape(){
 return shape('pawShape',()=>{
  const g=new T.SphereGeometry(1,36,20),p=g.attributes.position
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i)
   const gap=Math.exp(-(((Math.abs(x)-.29)*16)**2))
   p.setXYZ(i,x*(1+.09*z),Math.max(-.88,p.getY(i)-.075*gap*Math.max(0,z)),z-.115*gap*Math.max(0,z))
  }
  g.computeVertexNormals();return g
 })
}
// During stance the paw moves back relative to the shoulder. During swing it clears the floor.
function legMotion(c,leg,front,sign,step,stride,fold){
 const phase=(step/(2*Math.PI)%1+1)%1
 const gallop=clamp((c.speed-3.4)/2.6,0,1)||0
 const stance=.58-.18*gallop,plant=phase<stance
 const u=plant?phase/stance:(phase-stance)/(1-stance)
 const swing=plant?0:Math.sin(Math.PI*u)**2
 const amount=stride*(1-fold)
 const z=(.33+.16*gallop)*(plant?1-2*u:-Math.cos(Math.PI*u))*amount
 const y=((.18+.12*gallop)*swing-(c.body.position.y+c.body.rotation.z*sign*.267))*amount
 const foot=leg.children[2],shin=leg.children[1]
 const knee=(front?-.12:.16)*(1+swing)*amount
 foot.position.set(0,-.679+y,.048+z)
 foot.rotation.x=.38*swing*amount
 const thigh=leg.children[0]
 thigh.rotation.x=-Math.atan2(knee+.36*z,.38)
 thigh.position.z=(knee+.36*z)*.5
 const dy=.32-y,dz=z*.64-knee
 shin.position.set(0,-.51+y*.5,(knee+z*1.36)*.5)
 shin.rotation.x=-Math.atan2(dz,dy)
 shin.scale.y=.242+(Math.hypot(dz,dy)-.32)*.5
 if(leg.socks)for(const sock of leg.socks){
  sock.position.set(0,y,z);sock.rotation.x=foot.rotation.x*.3
 }
}
function tailWave(c,phase,stride){
 const tail=c.tail
 if(!tail.visible)return
 const mesh=tail.children[0],attr=mesh.geometry.attributes.position
 c.tailBase??=attr.array.slice()
 const a=phase*(stride>.5?2.15:1.08)
 const amp=.15+stride*.075
 for(let j=0;j<=40;j++){
  const t=j/40,dx=t*t*amp*Math.sin(a-3.1*t+c.p.i),dy=.065*t*t*Math.sin(a*1.4-t)
  for(let k=j*13;k<(j+1)*13;k++)attr.setXY(k,c.tailBase[k*3]+dx,c.tailBase[k*3+1]+dy)
  if(j===40)tail.children[1].position.set(.17*Math.sin(4)+dx,1.07+dy,-.06-.54*Math.sin(2.4))
 }
 attr.needsUpdate=true
}
