// Tapered tufts follow each coat normal, with shorter hairs around the eyes.
let furScratch
function growFur(body,head,long,i){
 const furMaterial=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1})
 furMaterial.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace("#include <normal_fragment_begin>","#include <normal_fragment_begin>\nnormal *= faceDirection;")};
 for(const mesh of [body,head].map(g=>g.children.find(m=>m.geometry?.attributes.color))){
 const {position:p,color:c}=mesh.geometry.attributes
 if(!furScratch||furScratch.position.length<p.count*9){
  const buffer=()=>new Float32Array(p.count*9)
  furScratch={position:buffer(),color:buffer(),normal:buffer()}
 }
 const {position:points,color:colors,normal:normals}=furScratch
 const light=[.81,.89,1.14]
 let n=0
 const face=mesh.parent===head
 const base=long?.133:.063
 for(let j=0;j<p.count;j++){
 const x=p.getX(j),y=p.getY(j),z=p.getZ(j)
 if(Math.random()>.8||face&&z>.47&&y<.36&&y>-.61)continue
 const len=base*(.51+Math.random()*.67)*(face&&y<.1?1.3:1)
 const a=Math.random()*6.28,w=.008+Math.random()*.011
 const vx=Math.sin(a)*w,vy=Math.cos(a)*w,vz=Math.cos(2*a)*w
 points[n]=x-vx;points[n+1]=y-vy;points[n+2]=z-vz
 points[n+3]=x+vx;points[n+4]=y+vy;points[n+5]=z+vz
 points[n+6]=x*(1+len*(face?1.19:1))
 points[n+7]=y*(1+len)-len*(face?.92:.53)
 points[n+8]=z*(1+len)-len*(face?.38:1.02)
 for(let k=0;k<3;k++,n+=3){
  colors[n]=c.getX(j)*light[k];colors[n+1]=c.getY(j)*light[k];colors[n+2]=c.getZ(j)*light[k]
  normals[n]=x;normals[n+1]=y;normals[n+2]=z
 }
 }
 const g=new T.BufferGeometry()
 for(const [key,arr] of Object.entries(furScratch))g.setAttribute(key,new T.BufferAttribute(arr.slice(0,n),3))
 const strands=new T.Mesh(g,furMaterial)
 strands.renderOrder=1
 strands.raycast=()=>{} // Pick the solid coat underneath, not thousands of individual hairs.
 mesh.add(strands)
 }
}
const scenes=[],cats3=[],clamp=(x,l,h)=>Math.max(l,Math.min(h,x))
let camera,scene3,room,sofa,post,ball,seat,stake,home,scale,half,H,W
const shapes=new Map()
function shape(key,make){
 if(!shapes.has(key))shapes.set(key,make())
 return shapes.get(key)
}
function block(g,c,x,y,z,w,h,d,r=0){
 const geo=shape([w,h,d,r].join(),()=>{
 const box=new T.BoxGeometry(w,h,d,r?10:1,r?10:1,r?10:1)
 if(r){
 const p=box.attributes.position,q=new T.Vector3(),b=new T.Vector3(w/2-r,h/2-r,d/2-r)
 for(let i=0;i<p.count;i++){
 const v=new T.Vector3().fromBufferAttribute(p,i)
 q.copy(v).clamp(b.clone().negate(),b)
 v.sub(q).normalize().multiplyScalar(r).add(q)
 p.setXYZ(i,v.x,v.y,v.z)
 }
 box.computeVertexNormals()
 }
 return box
 })
 return oval(g,c,x,y,z,1,1,1,geo)
}
function disc(g,c,x,y,z,r,h,d=r){
 return oval(g,c,x,y,z,r,h,d,shape('disc',()=>new T.CylinderGeometry(1,1,1,64)))
}
function hoop(g,c,x,y,z,r,t){
 const m=oval(g,c,x,y,z,r,r,r,shape('loop'+t,()=>new T.TorusGeometry(1,t,8,64)))
 m.rotation.x=Math.PI/2;return m
}
function shadow(g,x,y,z,w,d){
 const mat=shape('shade',()=>{
 const cv=document.createElement('canvas');cv.width=cv.height=128
 const ctx=cv.getContext('2d'),gr=ctx.createRadialGradient(64,64,0,64,64,64)
 gr.addColorStop(0,'rgba(69,30,18,.56)');gr.addColorStop(.6,'rgba(75,33,15,.23)');gr.addColorStop(1,'rgba(75,33,15,0)')
 ctx.fillStyle=gr;ctx.fillRect(0,0,128,128)
 return new T.MeshBasicMaterial({map:new T.CanvasTexture(cv),transparent:true,depthWrite:false})
 })
 const s=oval(g,mat,x,y,z,w, d,1,shape('plane',()=>new T.PlaneGeometry(2,2)))
 s.rotation.x=-Math.PI/2;return s
}
function plant(g,x,z,s){
 const p=group(g,x,0,z);p.scale.setScalar(s)
 shadow(p,0,.02,0,.95,.68)
 oval(p,'#d5774d',0,.45,0,1,1,1,shape('pot',()=>new T.CylinderGeometry(.498,.36,.89,40)));disc(p,'#ffe3aa',0,.87,0,.55,.17)
 for(let j=0;j<13;j++){
 const a=j*2.4
 const leaf=oval(p,['#4d9e6c','#91c95b','#67b870'][j%3],Math.sin(a)*.42,1.31+(j%4)*.22,Math.cos(a)*.38,.204,.63,.064)
 leaf.rotation.z=-Math.sin(a)*.86;leaf.rotation.x=Math.cos(a)*.71
 }
}
function buildPlace(){
 if(room){scene3.remove(room);releaseMeshes(room)}
 drifting=[];ripples=[];spots=[];bulbs=[]
 room=group(scene3);room.matrixAutoUpdate=false;home=data.place
 const beach=home===2,out=home!==0
 scene3.background=new T.Color(beach?'#89dafa':'#a2e3ff')
 const cream='#fff1cb',wood='#ad643b',pink=palettes[home]?.[0]??(beach?'#40babb':out?'#f89b45':'#ed7772')
 if(home>=8)interior()
 else if(home===7)landscape(4)
 else if(home>=3)landscape(home)
 else if(!out){
 for(let j=0;j<23;j++){
 const z=-5+j*.59
 for(let b=-3;b<=3;b++)block(room,['#e8aa6f','#f4b977','#efb177','#f1b67e'][(j+b+4)%4],b*4+(j%3)*1.32,-.098,z,3.985,.19,.582)
 }
 block(room,'#ffe0b8',0,4,-5.45,44,12,.3)
 for(let j=-18;j<=18;j++)block(room,'#ffc997',j*.66,4,-5.28,.21,9,.028)
 block(room,cream,0,.22,-5.14,40,.44,.22)
 const windowFrame=group(room,-half*.46,3.26,-5.04)
 windowFrame.scale.x=Math.min(1,half*.23)
 studio.windowArt(windowFrame)
 for(let j=-1;j<=1;j++){
 block(windowFrame,cream,j*2.62,0,.37,.155,4.43,.18)
 block(windowFrame,cream,0,j*2.09,.38,5.42,.15,.18)
 }
 block(windowFrame,wood,0,-2.23,.43,5.94,.18,.68,.075)
 for(const s of [-1,1])for(let j=0;j<4;j++)oval(windowFrame,j%2?'#fa9372':'#ffb18a',s*(2.27+j*.19),.13,.55,.185,2.48,.21)
 const shelf=group(room,half*.52,3.63,-5)
 block(shelf,wood,0,0,0,3.45,.13,.62,.04)
 for(let i=0;i<6;i++)block(shelf,['#8bcacc','#ffc95b','#f38a76'][i%3],-.96+i*.22,.39,0,.2,.58+i%3*.12,.42,.03)
 plant(shelf,1.05,.1,.52)
 plant(room,-half*.91,-3.36,1.23)
 plant(room,half*.98,-3.7,1.41)
 const rug=group(room,0,0,.95);rug.scale.set(Math.min(1,half*.205),1,1)
 disc(rug,'#e47d61',0,.019,0,4.38,.045,2.86)
 studio.rugArt(rug)
 }else{
 block(room,beach?'#f7cf8d':'#97ce68',0,-.13,1,80,.26,beach?15:30)
 for(let j=0;j<8;j++)for(let k=0;k<4;k++)oval(room,'#fffdf3',-22+j*6+k,3.2+Math.sin(j*5)+Math.sin(k),-19,1.58,.89,.95)
 if(beach){
 block(room,'#40cbd8',0,-.11,-18,90,.2,25)
 for(let j=0;j<32;j++)oval(room,cream,j-16,0,-5.7+.3*Math.sin(j),.82,.055,.39)
 const umbrella=group(room,-half*.69,0,-3.7)
 disc(umbrella,wood,0,1.64,0,.069,3.29)
 for(let j=0;j<12;j++){
 const a=j*Math.PI/6
 oval(umbrella,j%2?'#fff3d0':'#ff715b',.84*Math.sin(a),3.38,.84*Math.cos(a),.51,.26,1.12).rotation.set(0,a,.0)
 }
 oval(umbrella,cream,0,3.63,0,.26)
 }else{
 for(let j=-17;j<=17;j++){
 block(room,cream,j*.61,.76,-5.4,.49,1.53,.15,.073)
 oval(room,'#66ac52',j*.81,1,-6.7,1.25,1.1+.6*Math.cos(j*6.8),1.05)
 }
 block(room,'#ffe6ae',0,1.08,-5.2,24,.21,.13)
 for(const side of [-1,1]){
 const tree=group(room,half*.91*side,0,-4)
 disc(tree,wood,0,1.68,0,.34,3.35)
 for(let j=0;j<9;j++)oval(tree,j%2?'#69b557':'#93d260',Math.cos(j*2)*1.03,3.6+Math.sin(j*2),.31*Math.sin(j),1.35,1.32,1.15)
 for(let j=0;j<9;j++)oval(tree,'#fa5244',Math.sin(j*7)*1.68,3.58+Math.cos(j*3)*.81,1.15,.16)
 }
 }
 for(let j=0;j<75;j++){
 const x=Math.sin(j*62)*half*1.14,z=Math.cos(j*73)*5
 if(Math.abs(x)<half*.67&&z>-2)continue
 oval(room,beach?'#ffe9c4':j%2?'#fff5e7':'#ffd44d',x,.042,z,.099,.063,.088)
 }
 }
 const k=home>=8?1:Math.min(1.18,half*.238)
 seat={x:home>=8?-1.36:half*.415,z:-2.36,k,y:1.07*k}
 stake={x:home>=8?-4.54:-half*.49,z:-1.42,k}
 sofa=group(room,seat.x,0,seat.z);sofa.scale.setScalar(k)
 shadow(sofa,0,.036,0,3.6,1.94)
 for(const s of [-1,1]){
 block(sofa,wood,1.76*s,.23,.61,.24,.46,.24,.045)
 block(sofa,pink,s*1.06,1.43,-.74,2.14,1.82,.58,.262)
 block(sofa,palettes[home]?.[1]??(beach?'#76d6ce':out?'#ffbc6c':'#ff9990'),s*.957,.877,.18,1.914,.39,1.51,.18)
 block(sofa,pink,s*2.09,.94,.02,.45,1.21,1.98,.21)
 const pillow=block(sofa,s===1?'#ffcd56':cream,s*1.49,1.57,-.22,.8,.91,.38,.18)
 pillow.rotation.z=-s*.28
 oval(sofa,s===1?'#da8c36':'#ffbc77',s*1.49,1.57,-.019,.063)
 }
 block(sofa,pink,0,.53,0,4.47,.49,1.85,.21)
 post=group(room,stake.x,0,stake.z);post.scale.setScalar(k)
 shadow(post,0,.029,0,1.35,.99)
 disc(post,'#579c93',0,.125,0,.78,.25)
 disc(post,'#bd7441',0,1.05,0,.245,1.9)
 for(let j=0;j<22;j++)hoop(post,'#ffcc85',0,.3+j*.074,0,.265,.14)
 disc(post,'#77cabb',0,1.996,0,.63,.21)
 disc(post,cream,.46,1.62,0,.017,.65)
 oval(post,'#ee5572',.46,1.28,0,.169)
 buildExplore();park();paths.build();loadDecor();finishMaterials();studio.refresh();room.traverse(m=>{if(m.isMesh&&!m.material.transparent){m.receiveShadow=true;m.castShadow=m.position.y>0&&m.position.z>-5}})
 landscapeDetails();surroundings()
 if(home>=8)finishHouse()
 ball=group(room,home>=8?-.65:-half*.46,.37,1.58)
 oval(ball,'#e94771',0,0,0,.318)
 for(let j=0;j<5;j++)hoop(ball,'#ff9bac',0,0,0,.318,.042).rotation.set(j*.54,.4,j*.78)
 drawing.place()
}


