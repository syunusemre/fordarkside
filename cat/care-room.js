// A separate scene keeps the home, sleeping cats and camera intact during each visit.
function buildCareRoom(clinic){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(38,1,.1,60)
 const pearl='#fff9ee',sea='#39a99d',navy='#275370',pink='#ff836e',gold='#ffbf57',oak='#bb7749'
 scene.background=new T.Color(clinic?'#b5e4e0':'#f9d5ae')
 scene.add(new T.HemisphereLight(0xfff9ef,0xe9c3a9,1.65))
 const sun=new T.DirectionalLight(0xfff2d6,1.93)
 sun.position.set(-3.8,6,3.8);sun.castShadow=true
 sun.shadow.mapSize.set(768,768)
 Object.assign(sun.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:.2,far:21})
 sun.shadow.normalBias=.017;sun.shadow.bias=-.0003;scene.add(sun)
 const rim=new T.DirectionalLight(0xc7faff,1.4)
 rim.position.set(2,4,-4);scene.add(rim)
 const bg=group(scene)
 function sign(parent,x,y,z,w,h,key,draw){
  const mat=shape('care-label-'+key,()=>{
   const cv=document.createElement('canvas');cv.width=768;cv.height=384
   draw(cv.getContext('2d'))
   const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace
   return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false})
  })
  return oval(parent,mat,x,y,z,w,h,1,shape('flat',()=>new T.PlaneGeometry()))
 }
 function tiles(wall){
  const mat=shape('tiles-'+wall+clinic,()=>{
   const cv=document.createElement('canvas');cv.width=cv.height=512
   const ctx=cv.getContext('2d')
   ctx.fillStyle=wall?'#f9f8ed':'#fff7ed';ctx.fillRect(0,0,512,512)
   for(let i=0;i<4;i++)for(let j=0;j<4;j++){
    const t=(i*3+j*5)%4
    ctx.fillStyle=(wall?clinic?['#bee6db','#c8eee3','#bee8e2','#c5e9df']:['#ffdfc1','#ffead4','#ffe1c3','#ffe5c9']:clinic?['#89c8cd','#a2d6d6','#9ed3d3','#90c7d2']:['#8dd1ce','#a6dcd3','#96d5cb','#9eddd7'])[t]
    ctx.fillRect(128*i+1,128*j+1,126,126)
    ctx.fillStyle='#ffffff55';ctx.fillRect(128*i+2,128*j+2,124,3)
   }
   const map=new T.CanvasTexture(cv)
   map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(7,wall?3:6)
   return new T.MeshStandardMaterial({map,roughness:.54})
  })
  const m=oval(bg,mat,0,wall?3.4:-1.08,wall?-3.45:0,23,wall?9:19,1,shape('flat',()=>new T.PlaneGeometry()))
  if(!wall)m.rotation.x=-Math.PI/2
  m.receiveShadow=true
 }
 tiles(true);tiles(false)
 block(bg,pearl,0,-.96,-3.38,22,.23,.13)
 block(bg,clinic?sea:oak,0,1,-3.37,22,.1,.15)
 function bottle(g,x,y,z,color,h=.55){
  const b=group(g,x,y,z);b.scale.setScalar(h/.55)
  block(b,color,0,.2,0,.25,.4,.22,.075)
  disc(b,pearl,0,.43,0,.073,.098)
  block(b,navy,.047,.512,0,.21,.048,.077,.02)
  block(b,pearl,0,.185,.108,.195,.132,.016)
  if(clinic){
   block(b,sea,0,.185,.12,.089,.03,.009);block(b,sea,0,.185,.12,.03,.09,.009)
  }else oval(b,gold,0,.182,.119,.04,.04,.01)
 }
 function shelf(x,y,z){
  block(bg,oak,x,y,z,1.85,.12,.64,.05)
  for(let j=0;j<3;j++)bottle(bg,x-.67+j*.32,y+.06,z,[pink,sea,'#bc99d6'][j],.55+.15*(j%2))
  for(let j=0;j<3;j++)block(bg,[pearl,'#ffb668','#96d9d0'][j],x+.5,y+.14+j*.148,z,.68,.148,.47,.071)
 }
 function locker(x){
  const g=group(bg,x,0,-2.67)
  block(g,clinic?'#76b9bc':'#d39a69',0,-.12,0,2.52,1.88,1.16,.09)
  block(g,pearl,0,.839,0,2.64,.16,1.27,.061)
  for(let i=0;i<2;i++)for(let j=0;j<3;j++){
   const x=i*1.21-.605,y=j*.56-.68
   block(g,clinic?'#e0f1ed':'#ffe7be',x,y,.58,1.16,.51,.11,.043)
   block(g,clinic?navy:oak,x,y+.08,.676,.34,.07,.08,.033)
  }
  return g
 }
 for(const s of [-1,1]){locker(s*2.65);plant(group(bg,s*3.38,.92,-2.5),0,0,.69)}
 if(clinic){
  block(bg,pearl,0,2.89,-3.13,3.52,1.06,.16,.068)
  sign(bg,0,2.88,-3.02,3.25,1.2,'clinic',ctx=>{
   ctx.fillStyle='#e86161';ctx.fillRect(22,167,112,52);ctx.fillRect(52,137,52,112)
   ctx.fillStyle='#256460';ctx.font='900 88px Arial';ctx.fillText('PATİ KLİNİĞİ',163,225)
  })
  const display=group(bg,-1.6,1.8,-2.19);display.rotation.y=.23
  block(display,navy,0,0,0,1.65,1.12,.14,.067)
  block(display,navy,0,-.68,0,.14,.38,.13)
  sign(display,0,0,.076,1.5,.95,'monitor',ctx=>{
   ctx.fillStyle='#122f42';ctx.fillRect(0,0,768,384)
   ctx.fillStyle='#235166'
   for(let i=0;i<768;i+=32){ctx.fillRect(i,0,2,384);ctx.fillRect(0,i,768,2)}
   ctx.fillStyle='#ff9b99';ctx.font='bold 58px Arial';ctx.fillText('♥',38,73)
   ctx.strokeStyle='#6df9ba';ctx.lineWidth=11;ctx.beginPath()
   for(let j=0;j<3;j++)for(const [x,y] of [[0,221],[64,221],[96,174],[120,290],[144,86],[178,234],[207,221],[252,221]])ctx.lineTo(j*253+x,y)
   ctx.stroke()
  })
  shelf(2.48,2.29,-3.06)
  for(let j=0;j<4;j++)bottle(bg,1.44+j*.34,.925,-2.49,[pink,gold,sea,navy][j])
  for(const s of [-1,1]){
   block(bg,navy,s*4.3,1.2,-3.31,1.44,2.73,.08)
   block(bg,'#95dbf4',s*4.3,1.2,-3.24,1.31,2.6,.09)
   block(bg,pearl,s*4.3,1.2,-3.18,.05,2.6,.08)
   block(bg,pearl,s*4.3,1.2,-3.18,1.3,.05,.08)
  }
 }else{
  shelf(-1.99,1.94,-3.04);shelf(2.28,2.28,-3.03)
  const mirror=group(bg,0,2.28,-3.19)
  oval(mirror,oak,0,0,0,1.03,1.25,.11)
  oval(mirror,'#ffeaba',0,0,.045,1,1.21,.092)
  oval(mirror,gloss('#a8def0'),0,0,.094,.93,1.14,.07)
  for(let i=0;i<2;i++)block(mirror,'#dbf6ff',-.35+i*.19,.43,.167,.072,.73-i*.26,.02).rotation.z=-.58
  for(const s of [-1,1])for(let j=0;j<3;j++)bottle(bg,s*(1.57+j*.35),.925,-2.46,[gold,pink,sea][j])
 }
 const table=group(scene),tub=group(scene)
 block(table,clinic?navy:oak,0,-.67,0,2.69,.76,1.54,.12)
 block(table,clinic?'#adced7':'#ffcc9d',0,-.244,0,4.22,.29,2.55,.144)
 block(table,pearl,0,-.115,0,4.23,.18,2.56,.085)
 const mat=block(table,clinic?'#5bc7b1':'#ff9f9e',0,-.04,0,3.83,.094,2.22,.047)
 surface(mat,'cloth')
 for(let i=0;i<2;i++)block(table,clinic?'#326985':'#a46b43',0,-.56-i*.36,.768,2.55,.32,.045,.02)
 for(const s of [-1,1])block(table,pearl,0,-.74+s*.18,.814,.65,.067,.073,.032)
 shadow(scene,0,-1.064,0,3.2,2)
 if(!clinic){
  // Hollow elliptical porcelain shell and a separate water surface.
  const ceramic=gloss('#fdf5df'),blue=gloss('#53c7bf')
  const bowl=shape('porcelain',()=>new T.LatheGeometry([[.01,-.89],[1.22,-.89],[1.41,-.81],[1.57,-.66],[1.69,-.27],[1.77,.29],[1.81,.49],[1.72,.5],[1.6,.38],[1.51,.02],[.01,.02]].map(([r,y])=>new T.Vector2(r,y)),72))
  oval(tub,blue,0,0,0,1,1,.63,bowl)
  const lip=hoop(tub,ceramic,0,.495,0,1.78,.059);lip.scale.y*=.63
  const stripe=hoop(tub,'#ffe4ae',0,.268,0,1.767,.016);stripe.scale.y*=.63
  disc(tub,ceramic,0,-.945,0,1.25,.2,.78)
  disc(tub,shape('bathWater',()=>new T.MeshStandardMaterial({color:'#74d9f2',transparent:true,opacity:.70,roughness:.12,depthWrite:false})),0,.321,0,1.63,.014,1.035)
  const brass=gloss('#ffca70')
  disc(tub,brass,-1.48,.905,-.4,.075,.98)
  block(tub,brass,-1.26,1.37,-.4,.59,.151,.154,.073)
  disc(tub,brass,-1.026,1.29,-.4,.075,.215)
  for(const s of [-1,1])oval(tub,s>0?pink:navy,-1.48,.83,-.4+s*.143,.069)
  const duck=group(tub,1.22,.42,.49)
  oval(duck,'#ffca30',0,0,0,.224,.151,.153)
  oval(duck,'#ffd84d',-.113,.159,0,.147)
  oval(duck,'#ff813f',-.244,.131,.038,.085,.039,.072)
  oval(duck,'#562d26',-.17,.182,.132,.022)
  duck.name='duck'
 }
 for(const obj of [table,tub,bg])obj.traverse(m=>{
  if(m.isMesh&&!m.material.transparent){m.receiveShadow=true;m.castShadow=obj!==bg||m.position.z>-3}
 })
 const shade=shadow(scene,0,.019,0,1.35,1)
 return {scene,cam,tub,table,shade,duck:tub.getObjectByName('duck')}
}
// Tools share the same scene depth as the patient. Their working tip follows the pointer.
function makeCareTool(type){
 const g=new T.Group(),coral='#f17362',metal=gloss('#e5eeec'),aqua='#39aaad',grip='#5a3e4e'
 const pad=(c,w,h,d)=>block(g,c,0,0,0,w,h,d,Math.min(h,w,d)*.48)
 if(type==='soap'){
  pad('#ffbc4b',.44,.275,.19)
  for(let i=0;i<13;i++)oval(g,'#dc8836',Math.sin(i*5)*.157,Math.cos(i*3)*.084,.095,.016+i%3*.004,.014,.004)
 }else if(type==='rinse'){
  disc(g,metal,0,.01,0,.191,.113)
  block(g,aqua,.26,0,0,.43,.106,.104,.048)
  for(let j=-2;j<=2;j++)block(g,'#99eaff',j*.067,-.25,0,.024,.47,.024).rotation.z=.055*j
 }else if(type==='dry'||type==='wipe'){
  pad('#fff2db',.47,.3,.19)
  for(const s of [-1,1])block(g,'#54bab2',s*.161,0,.099,.034,.253,.009)
 }else if(type==='brush'){
  pad(coral,.368,.382,.125)
  block(g,grip,.022,-.346,0,.137,.44,.11,.049)
  oval(g,'#ffbe6b',0,.015,.071,.121,.136,.023)
  for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++)oval(g,metal,i*.067,j*.116,-.112,.018,.021,.082)
 }else if(type==='pulse'){
  oval(g,metal,0,0,0,.17,.17,.075)
  oval(g,grip,0,0,.048,.134,.134,.048)
  oval(g,aqua,0,0,.083,.096,.096,.037)
  const path=shape('steth-tube',()=>new T.TubeGeometry(new T.CatmullRomCurve3([[0,-.11,0],[0,-.33,0],[.24,-.49,.06],[.47,-.43,.05],[.61,-.26,.02]].map(p=>new T.Vector3(...p))),18,.035,8,false))
  oval(g,grip,0,0,0,1,1,1,path)
 }else if(type==='ear'){
  block(g,aqua,.19,-.24,0,.135,.493,.156,.064)
  block(g,metal,.176,.034,0,.29,.18,.18,.07)
  oval(g,'#fff39f',.024,.034,0,.09,.06,.06)
 }else{
  hoop(g,metal,0,0,0,.183,.149).rotation.x=0
  block(g,aqua,.244,-.242,0,.115,.364,.1,.042).rotation.z=.78
 }
 return g
}
