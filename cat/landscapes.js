const palettes={7:["#236356","#379075"],8:["#a8533e","#ee9761"],9:["#625498","#a295d8"],3:['#366d68','#71ada0'],4:['#9e3843','#cf5860'],5:['#45477c','#8077be'],6:['#af567e','#ec96b9']}
function gloss(color){
 return shape('gloss'+color,()=>new T.MeshStandardMaterial({color,roughness:.19,metalness:.08}))
}
function texture(kind){
 return shape('texture'+kind,()=>{
 const cv=document.createElement('canvas');cv.width=cv.height=256
 const ctx=cv.getContext('2d')
 ctx.fillStyle='#e6e6e6';ctx.fillRect(0,0,256,256)
 for(let j=0;j<18000;j++){
 const x=Math.random()*256,y=Math.random()*256
 ctx.fillStyle='rgba(65,54,49,'+Math.random()*.28+')'
 ctx.fillRect(x,y,kind==='wood'?Math.random()*32:1.4,kind==='fur'?5:1.1)
 }
 if(kind==='wood'){
  for(let j=0;j<140;j++){
   const y=j*1.9
   ctx.strokeStyle=j%3?'#79360f29':'#fff8d666'
   ctx.lineWidth=.25+j%4*.22;ctx.beginPath()
   for(let x=0;x<=256;x+=2){
    const knot=Math.exp(-(((x-147)/31)**2+((y-101)/18)**2))
    ctx.lineTo(x,y+1.45*Math.sin(x*Math.PI/64+j*.07)+knot*13*Math.tanh(y-101))
   }
   ctx.stroke()
  }
 }else if(kind==='cloth'){
  for(let i=0;i<256;i+=4){
   ctx.fillStyle='#75391822';ctx.fillRect(i,0,1,256)
   ctx.fillStyle='#fff6d854';ctx.fillRect(0,i,256,1)
  }
 }else if(['grass','sand','snow','water'].includes(kind)){
  for(let i=0;i<3200;i++){
   const x=Math.random()*256,y=Math.random()*256
   ctx.fillStyle=i%2?'#ffffee68':kind==='grass'?'#31692c49':'#99665524'
   if(kind==='grass')ctx.fillRect(x,y,1.2,2+Math.random()*5)
   else if(kind==='water'||kind==='sand')ctx.fillRect(x,y,Math.random()*(kind==='water'?32:7),.8)
   else ctx.fillRect(x,y,1,1)
  }
 }
 const map=new T.CanvasTexture(cv);map.wrapS=map.wrapT=T.RepeatWrapping
 map.repeat.set(...({wood:[1,1],grass:[16,5],snow:[14,4],water:[8,3],sand:[18,5],floor:[26,14],cloth:[4,3],fur:[2,1]})[kind]);return map
 })
}
function surface(m,kind){
 const base=m.material
 m.material=shape('surface'+base.uuid+kind,()=>{
 const mat=base.clone()
 mat.bumpMap=texture(kind);mat.bumpScale=kind==='fur'?.008:.024
 if(kind!=='fur')mat.map=mat.bumpMap
 return mat
 })
}
function finishMaterials(){
 const night=home===5
 room.traverse(m=>{
 if(!m.isMesh||!m.material.isMeshStandardMaterial)return
 if(home>=8&&(m.parent===lower||m.parent===loft)&&m.position.y<0&&m.scale.x>10)surface(m,'wood')
 else if(m.parent===sofa||m.parent?.parent===sofa)surface(m,'cloth')
 else if(m.position.y<0&&m.parent===room&&m.geometry.type==='BoxGeometry'){
  const water=(home===2&&m.position.z<-9)||(home===3&&m.position.z<-7)
  surface(m,water?'water':home===0||night?'wood':home===2?'sand':home===4||home===7?'snow':'grass')
 }
 else if(m.geometry.type==='CylinderGeometry'&&m.scale.x>3)surface(m,'cloth')
 })
}
let drifting=[],ripples=[]
function landscape(id){
 const snow=id===4,lake=id===3,city=id===5
 const sky=city?'#292654':lake?'#a2dcf6':snow?'#bad6f3':'#ffdbbc'
 scene3.background=new T.Color(sky)
 const pine=(x,z,h)=>{
 const g=group(room,x,0,z)
 disc(g,'#674733',0,.19*h,0,.044*h,.38*h)
 for(let j=0;j<3;j++){
 const r=h*(.26-.047*j),y=h*(.42+j*.204)
 const cone=shape('pine',()=>new T.ConeGeometry(1,1,14))
 oval(g,['#21594e','#2a7161','#378472'][j],0,y,0,r,h*.51,r,cone)
 if(snow)oval(g,'#eff8ff',0,y+.071*h,0,r*.83,h*.414,r*.83,cone)
 }
 }
 const glow=(color)=>shape('glow'+color,()=>new T.MeshBasicMaterial({color}))
 if(city){
 for(let j=0;j<25;j++)block(room,j%2?'#986c61':'#a47664',0,-.106,-5+j*.55,48,.21,.54)
 for(let j=-18;j<=18;j++){
 const h=2.5+Math.sin(j*4.5)**2*4.6
 const x=j*1.58,z=-12-2*Math.cos(j*7)
 block(room,j%2?'#34375a':'#222943',x,h*.5-1,z,1.51,h,2.2)
 for(let k=0;k<5;k++){
 block(room,glow(k%2?'#ffc888':'#94c3e2'),x+Math.sin(j*k)*.39,h-1.44-k*.54,z+1.11,.18,.23,.02)
 }
 }
 for(let j=-15;j<=15;j++)block(room,'#383551',j*.76,.68,-4.65,.066,1.4,.09)
 block(room,'#463a59',0,1.39,-4.65,32,.12,.12)
 for(let j=-4;j<=4;j++)disc(room,'#423656',j*6,2,-4.64,.063,4)
 for(let j=-40;j<=40;j++){
 const x=j*.42,y=3.67+.4*Math.cos(x*Math.PI/3)
 oval(room,glow('#ffdc88'),x,y,-4.64,.079,.114,.079)
 block(room,'#453046',x,y+.14,-4.64,.44,.022,.021).rotation.z=-.4*Math.sin(x*Math.PI/3)
 }
 for(const s of [-1,1]){
 plant(room,s*half*.87,-3.4,1.12)
 const light=new T.PointLight(0xffad68,8,7)
 light.position.set(3*s,2.7,-2);room.add(light)
 }
 }else{
 block(room,lake?'#9cba75':snow?'#edf6ff':'#a9c875',0,-.13,1,80,.26,lake?10.6:32)
 for(let j=-11;j<=11;j++){
 oval(room,snow?'#b7cce3':'#81b5aa',j*3,-1,-18,4,3+Math.sin(j*2.3)*1.6,3)
 }
 if(lake){
 block(room,'#5ac5ce',0,-.19,-9,65,.28,10)
 for(let j=0;j<42;j++){
 const x=Math.sin(j*56)*13,z=-4.5-j%12*.65
 ripples.push(oval(room,'#d6f8ff',x,-.04,z,.18+.26*Math.abs(Math.sin(j)),.012,.033))
 }
 for(let j=-14;j<=14;j++)pine(j*1.47,-14,2.6+Math.cos(j*4))
 for(const s of [-1,1])pine(s*.88*half,-3.6,4.8)
 }else if(snow){
 for(let j=-9;j<=9;j++)pine(j*1.61,-8.7,4+Math.sin(j)*1.4)
 for(let j=-2;j<=2;j++){
 const hut=group(room,j*5-2.4,0,-6.4)
 block(hut,'#94543d',0,1,0,3.3,2,2.3)
 for(const s of [-1,1]){
 block(hut,'#fcf7ff',s*.91,2.64,0,2.35,.23,3).rotation.z=-s*.59
 block(hut,glow('#ffca69'),s*1.02,1.24,1.17,.63,.71,.06)
 block(hut,'#683622',s*1.02,1.24,1.21,.055,.78,.05)
 }
 block(hut,'#673c39',0,.77,1.18,.69,1.54,.12)
 block(hut,'#744231',0,1.94,0,1.93,1.93,2.26).rotation.z=.785
 }
 for(const s of [-1,1])pine(s*half*.92,-3.55,4.55)
 }else{
 for(let j=-5;j<=5;j++){
 const x=j*3.2+1.6,z=-6.8+Math.cos(j*6.1)
 disc(room,'#785146',x,1.58,z,.24,3.15)
 for(let k=0;k<12;k++){
 const a=k*2.4
 oval(room,['#ffdae3','#ffb7cd','#f793ac'][k%3],x+Math.sin(a)*1.34,3.4+Math.sin(k*6.95)*.71,z+Math.cos(a)*.83,.99,.78,.97)
 }
 }
 for(let j=-14;j<=14;j++)block(room,'#b74232',j*.8,.55,-4.5,.113,1.11,.13)
 for(const y of [.38,.96])block(room,'#ce4734',0,y,-4.5,26,.11,.17)
 for(const s of [-1,1]){
 const lantern=group(room,s*half*.86,0,-3.4)
 disc(lantern,'#705449',0,1.34,0,.074,2.68)
 oval(lantern,glow('#ffb367'),0,2.59,0,.326,.46,.326)
 for(const y of [2.19,2.99])disc(lantern,'#713233',0,y,0,.213,.091)
 }
 }
 for(let j=0;j<95;j++){
 const x=Math.sin(j*124)*half*1.27,z=Math.cos(j*47)*4.5
 if(Math.abs(x)<half*.72&&z>-1.75)continue
 oval(room,snow?'#dae6fc':lake?'#ffebb1':'#ffd3df',x,.021,z,.089,.03,.056)
 }
 }
 if(id===6||lake){
 for(let i=0;i<28;i++){
 const x=Math.sin(i*31)*half*1.55,z=-3.67+Math.cos(i*41)*.29
 const bush=oval(room,i%2?'#548f61':'#739b57',x,.26,z,.64,.35+.16*Math.sin(i*7),.45)
 bush.rotation.z=.25*Math.sin(i*3)
 for(let j=0;j<3;j++)oval(room,j%2?'#fff3be':'#ed8993',x+.23*Math.sin(j*9+i),.43+.08*Math.cos(j*4),z+.32,.067)
 }
 }
 if(id===6||snow)for(let j=0;j<86;j++){
 const flake=oval(room,snow?glow('#ffffff'):'#ffb3ce',Math.sin(j*7)*half*1.4,j*.09,Math.cos(j*55)*5,snow?.027:.058,.022,.032)
 drifting.push(flake)
 }
}
function ambientMotion(){
 if(!data.motion)return
 drifting.forEach((m,j)=>{
 m.position.y=7.4-(j*.764+clock*(home===4?.66:.44))%7.4
 m.position.x=Math.sin(j*7)*half*1.4+.39*Math.sin(clock+j)
 m.rotation.z=clock+j
 })
 ripples.forEach((m,j)=>m.scale.x=.34+.22*Math.cos(clock*1.3+j))
}

function horizonLight(mode){
 if(home===0||home>=8)return
 const dome=room.userData.sky||oval(room,shape('sky-shell',()=>new T.MeshBasicMaterial({side:T.BackSide,depthWrite:false,fog:false})),0,0,0,78,78,78,shape('dome',()=>new T.SphereGeometry(1,40,36)))
 room.userData.sky=dome;dome.renderOrder=-10;dome.castShadow=dome.receiveShadow=false
 dome.material.map=shape('skywash'+mode,()=>{
  const cv=document.createElement('canvas');cv.width=1536;cv.height=512
  const ctx=cv.getContext('2d'),grad=ctx.createLinearGradient(0,80,0,277)
  const colors=mode===3?['#0c1031','#292757','#b88da6']:mode===2?['#615ab8','#f5a48d','#ffe1ac']:['#3688d7','#81ceef','#fff8e3']
  colors.forEach((v,j)=>grad.addColorStop(j===0?0:j===1?.66:1,v))
  ctx.fillStyle=grad;ctx.fillRect(0,0,1536,512)
  if(mode===3){
   for(let i=0;i<650;i++){
    ctx.fillStyle='#fffadc';ctx.fillRect(i*135.6%1536,(i*i*31.73)%245,i%2+1,1)
   }
  }
  const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;return map
 })
}
function landscapeDetails(){
 if(home===0||home>=8||home===5)return
 const sand=home===2,snow=home===4||home===7
 // One batched mesh per biome. Keep the play area and furniture clear.
 const geometry=shape('meadow-'+home,()=>{
  const points=[],colors=[]
  let seed=home*147
  const rand=()=>((seed=seed*16807%2147483647)/2147483647)
  function tri(a,b,c,color){
   points.push(...a,...b,...c)
   const col=new T.Color(color)
   for(const factor of [.68,.85,1.1])colors.push(col.r*factor,col.g*factor,col.b*factor)
  }
  const palette=snow?['#fefeff','#c7e3f5']:sand?['#fff0c5','#cc915a','#fbb5a0']:['#80aa56','#508348','#b6d666','#699944']
  for(let j=0;j<2800;j++){
   const x=(rand()-.5)*(j<1300?17:76),z=rand()*17-3.4
   if(Math.abs(x)<1.55&&z<3.3)continue
   const h=.035+rand()*.15
   if(snow||sand){
    const k=h*.32
    tri([x-k,0,z-k],[x+k,0,z-k],[x,k*.45,z+k],palette[j%palette.length])
    continue
   }
   for(let k=0;k<5;k++){
    const a=k*2.4,u=x+Math.sin(a)*.064,v=z+Math.cos(a)*.064
    tri([u-.022,-.016,v],[u+.022,-.016,v+.02],[u+(u-x)*.95,h*(.7+rand()*.5),v+(v-z)*.96],palette[(j+k)%4])
   }
   if(j%7===0){
    const flower=home===6?'#ffcbdf':j%3?'#fffddd':'#f9a767'
    for(let i=0;i<6;i++){
     const a=i*Math.PI/3,u=.07*Math.sin(a),v=.07*Math.cos(a)
     tri([x,h,z],[x+u-v*.38,h+.025,z+v+u*.38],[x+u+v*.38,h+.025,z+v-u*.38],flower)
    }
   }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals()
  return g
 })
 const mesh=new T.Mesh(geometry,shape('tufts',()=>new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1})))
 mesh.receiveShadow=true;room.add(mesh)
 if(home===2||home===3){
  for(let j=0;j<50;j++)ripples.push(oval(room,shape('glints',()=>new T.MeshBasicMaterial({color:'#fbfbda',transparent:true,opacity:.54})),Math.sin(j*1.71)*24,sand?.002:-.031,(sand?-6:-4.75)-j%16*.26,.29,.008,.022))
 }
}
