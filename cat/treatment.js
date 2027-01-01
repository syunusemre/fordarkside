// Visits run inside the main WebGL loop. No second renderer or background game timer.
const treatment=(()=>{
 if(!renderer)return {active:false}
 const overlay=document.createElement('section')
 overlay.id='visit';overlay.hidden=true
 overlay.innerHTML=`<div id="visitHeader"><button id="visitLeave" aria-label="Mekâna dön">‹</button><div><small id="visitPlace"></small><strong id="visitName"></strong></div><button id="visitTurn" aria-label="Kediyi döndür">↻</button></div>
 <div id="visitTarget" hidden><i></i></div>
 <div id="visitFooter"><div id="visitSteps"></div><div id="visitText" aria-live="polite"><strong id="visitTitle"></strong><span id="visitHelp"></span></div><progress id="visitProgress" max="100" value="0"></progress><button id="visitAction"></button></div>
 <div id="visitReport" hidden></div>`
 document.body.append(overlay)
 const scenes=[],cats=new WeakMap(),tools=new Map(),v=new T.Vector3(),ray=new T.Raycaster()
 const steps={
  bath:['Küvet zamanı','Kedini yukarı, küvete doğru sürükle.'],
  soap:['Köpükle','Süngeri sırtında ve gövdesinde gezdir.'],
  rinse:['Durula','Duş başlığını köpüklerin üzerinde gezdir.'],
  dry:['Kurula','Havluyla tüylerini nazikçe kurula.'],
  brush:['Tüylerini tara','Fırçayı gövdesinde ileri geri gezdir.'],
  wipe:['Patilerini temizle','İşaretli patinin üzerinde bezi gezdir.'],
  intake:['Muayene masası','Kedin hazır olduğunda kontrole başla.'],
  pulse:['Kalbini dinle','Stetoskop için göğsündeki halkaya dokun.'],
  ear:['Kulak kontrolü','Işığı tutmak için işaretli kulağa dokun.'],
  check:['Pati kontrolü','İşaretli patiyi büyüteçle incele.']
 }
 const plans=[['brush'],['bath','soap','rinse','dry'],['wipe','wipe'],['intake','pulse','ear','check']]
 let room3,cat,patient,kind,step,stage,amount,turn,startAngle,time=0,phase=0,grip=null,tool,target,work,touchTime=0
 let lift=0
 let active=false,clinic=false,complete=false,auto=0,turning=0,origin=0,started=0
 const bubbles=[],drops=[]
 function prepareCat(p){
  if(cats.has(p))return cats.get(p)
  const root=new T.Group(),c={root,...model(root,p.i)}
  c.acc.forEach(a=>{if(a)a.visible=false})
  c.collar.visible=false
  c.root.traverse(m=>{if(m.isMesh&&m.geometry.attributes.position.count<10000)m.castShadow=true})
  c.head.scale.multiplyScalar(1.02-.15*maturity(p))
  cats.set(p,c)
  return c
 }
 function open(p,k){
  if(!p||p!==pet()||active||laser.active||studio.photo)return
  if(dialog.open)dialog.close()
  panel.replaceChildren()
  kind=k;clinic=k===3;patient=p;active=true;complete=false
  room3=scenes[+clinic]??=buildCareRoom(clinic)
  cat=prepareCat(p);room3.scene.add(cat.root)
  room3.tub.visible=k===1;room3.table.visible=k!==1;room3.shade.visible=k!==1
  cat.root.position.set(0,.01,0)
  cat.root.scale.setScalar(1)
  cat.tail.rotation.set(-.58,.13,.28)
  time=0;turning=0;turn=startAngle=k===2?.16:clinic?.58:1.06
  cat.pivot.rotation.y=turn
  phase=0;lift=0;step=0;grip=null;catSound.stop()
  document.querySelector('main').inert=true
  document.body.classList.add('visiting')
  overlay.hidden=false
  $('visitPlace').textContent=clinic?'Pati Kliniği':k===1?'Pati Banyosu':'Bakım Salonu'
  $('visitName').textContent=p.name
  $('visitReport').hidden=true
  $('visitHeader').hidden=$('visitFooter').hidden=false
  for(const b of bubbles)b.visible=false
  for(const drop of drops)drop.visible=false
  if(k===1)prepareWater()
  setup()
  resize()
  frame(0)
  $('visitLeave').focus({preventScroll:true})
 }
 function prepareWater(){
  if(bubbles.length)return
  const foam=gloss('#fffdf9')
  for(let i=0;i<52;i++){
   const b=oval(room3.scene,foam,0,0,0,.1)
   b.visible=false;bubbles.push(b)
  }
  for(let i=0;i<18;i++){
   const d=oval(room3.scene,gloss('#87e1f6'),0,0,0,.025,.05,.025)
   d.visible=false;drops.push(d)
  }
 }
 function resize(){
  const aspect=W/H,cam=room3.cam
  cam.aspect=aspect;cam.fov=35;cam.updateProjectionMatrix()
  const distance=Math.max(4.45/aspect,innerHeight<520?5.55:5.65)/(2*Math.tan(Math.PI*35/360))
  const y=innerHeight<520?.52:.59
  cam.position.set(0,y+distance*.31,distance*.951)
  cam.lookAt(0,y,0);cam.updateMatrixWorld()
 }
 function hideTool(){
  if(tool)tool.visible=false
  tool=null
 }
 function release(){
  if(grip!=null&&overlay.hasPointerCapture(grip))overlay.releasePointerCapture(grip)
  grip=null;touchTime=0
  if(tool&&!auto)tool.visible=false
 }
 function close(){
  if(!active)return
  release();hideTool()
  $('visitReport').replaceChildren()
  cat.root.removeFromParent();active=false;overlay.hidden=true
  document.body.classList.remove('visiting')
  document.querySelector('main').inert=false
  last=performance.now()
  if(W!==world.clientWidth||H!==world.clientHeight)sizeView()
  render();greet()
 }
 function setup(){
  release();hideTool()
  stage=plans[kind][step];amount=0;auto=0;lift=0;target=null
  const info=steps[stage]
  const intro=stage==='bath'||stage==='intake'
  $('visitTitle').textContent=info[0]
  $('visitHelp').textContent=info[1]
  $('visitSteps').replaceChildren()
  plans[kind].forEach((id,i)=>{
   const mark=document.createElement('span')
   mark.className=i===step?'current':i<step?'done':''
   mark.textContent=i<step?'✓':i+1
   $('visitSteps').append(mark)
  })
  $('visitProgress').hidden=intro;$('visitProgress').value=0
  $('visitAction').hidden=!intro
  $('visitAction').textContent=clinic?'Muayeneye başla':'Küvete al'
  $('visitAction').onclick=begin
  if(stage==='dry'){
   room3.tub.visible=false;room3.table.visible=room3.shade.visible=true
   cat.root.position.set(0,.012,0)
   for(const m of [...bubbles,...drops])m.visible=false
  }
  $('visitTurn').disabled=clinic||kind===2||intro
  $('visitTarget').hidden=intro
  if(intro)return
  if(!tools.has(stage))tools.set(stage,makeCareTool(stage))
  tool=tools.get(stage);room3.scene.add(tool);tool.visible=false
  if(stage==='wipe')turn=step===0?.22:-.22
  if(clinic)turn=stage==='ear'?-.28:stage==='check'?.16:.47
 }
 function begin(){
  if(auto||!['bath','intake'].includes(stage))return
  $('visitAction').hidden=true
  $('visitHelp').textContent=clinic?'Kontrol hazırlanıyor…':'Küvete giriyor…'
  auto=clinic?.55:.88;started=time-lift*auto
  catSound.play('meow',patient)
 }
 function next(){
  if(!active||complete)return
  if(++step<plans[kind].length){setup();return}
  release();hideTool();complete=true
  $('visitTarget').hidden=true;$('visitTurn').disabled=true
  if(clinic){
   $('visitFooter').hidden=true
   const box=$('visitReport')
   box.hidden=false
   box.innerHTML='<div id="service"></div><p id="careNote" role="status"></p>'
   care.exam(patient,box,close)
   return
  }
  const reward=care.finish(patient,kind)
  $('visitSteps').replaceChildren()
  $('visitTitle').textContent=['Tüyleri ışıl ışıl!','Tertemiz ve kuru!','Patileri tertemiz!'][kind]
  $('visitHelp').textContent=reward?'Bakım tamamlandı · +2 dostluk':'Bakım tamamlandı'
  $('visitProgress').hidden=true
  $('visitAction').textContent='Bakımı bitir'
  $('visitAction').hidden=false
  $('visitAction').onclick=close
 }
 function point(node,x,y,z){return node.localToWorld(v.set(x,y,z)).clone()}
 function getTarget(){
  if(stage==='ear')return point(cat.head,.42,.55,.08)
  if(stage==='pulse')return point(cat.body,-.12,.91,.78)
  if(stage==='wipe'||stage==='check')return point(cat.body,step===0?-.267:.267,.135,.66)
  return point(cat.body,cat.pivot.rotation.y>0?-.27:.27,1.06,-.2)
 }
 function project(pos){
  const q=v.copy(pos).project(room3.cam)
  return {x:(q.x+1)*W/2,y:(1-q.y)*H/2}
 }
 function displayTarget(){
  if(complete||['bath','intake'].includes(stage))return
  target=getTarget()
  const xy=project(target)
  const marker=$('visitTarget')
  marker.hidden=!!auto||grip!==null
  marker.style.transform='translate('+xy.x+'px,'+xy.y+'px) translate(-50%,-50%)'
 }
 function putTool(pos){
  if(!tool)return
  tool.visible=true
  tool.position.copy(pos)
  tool.position.z+=.18
  tool.position.y+=stage==='rinse'?.56:.055
  tool.rotation.z=stage==='brush'?-.56:stage==='rinse'?.16:stage==='soap'?.28:0
 }
 function contact(x,y){
  const xy=project(target)
  const range=Math.max(34,Math.abs(project(target.clone().add(new T.Vector3(.34,0,0))).x-xy.x))
  if(clinic||kind===2)return Math.hypot(x-xy.x,y-xy.y)<range*1.3?target:null
  ray.setFromCamera({x:x/W*2-1,y:1-y/H*2},room3.cam)
  const near=ray.intersectObjects([cat.trunk,cat.chest,...cat.legs.map(l=>l.leg.children[0])],false)[0]
  if(near)return near.point
  return Math.hypot(x-xy.x,y-xy.y)<range?target:null
 }
 function use(x,y,first){
  const here=contact(x,y)
  if(!here){
   if(tool)tool.visible=false
   work=null;return
  }
  putTool(here)
  if(clinic){
   started=time;auto=1.18
   $('visitHelp').textContent=['','Kalp dinleniyor…','Kulaklar inceleniyor…','Patiler inceleniyor…'][step]
   return
  }
  const movement=work?Math.hypot(work.x-x,work.y-y):0
  work={x,y}
  const unit=Math.max(55,Math.min(H,W)*.23)
  amount=Math.min(100,amount+(first?11:Math.min(14,movement/unit*(kind===2?67:29))))
  $('visitProgress').value=amount
  touchTime=time+.27
  if(amount>=100){started=time;auto=.38;release()}
 }
 overlay.onpointerdown=e=>{
  if(e.button!==0||grip!==null||auto||complete||e.target!==overlay)return
  if(stage==='intake')return
  if(stage==='bath'){
   ray.setFromCamera({x:e.clientX/W*2-1,y:1-e.clientY/H*2},room3.cam)
   if(!ray.intersectObject(cat.root,true).length)return
   e.preventDefault();origin=e.clientY;grip=e.pointerId;overlay.setPointerCapture(grip)
   return
  }
  if(!target)return
  e.preventDefault();grip=e.pointerId;overlay.setPointerCapture(grip);work=null
  use(e.clientX,e.clientY,true)
 }
 overlay.onpointermove=e=>{
  if(grip!==e.pointerId||auto)return
  if(stage==='bath'){
   lift=clamp((origin-e.clientY)/Math.min(162,H*.21),0,.94)
   if(lift>.75){release();begin()}
  }else use(e.clientX,e.clientY,false)
 }
 overlay.onpointerup=e=>{
  if(grip!==e.pointerId)return
  if(stage==='bath'&&lift>.42)begin()
  release()
 }
 overlay.onpointercancel=overlay.onlostpointercapture=e=>{if(grip===e.pointerId)release()}
 overlay.oncontextmenu=e=>e.preventDefault()
 $('visitTurn').onclick=()=>{if(!auto){turning++;turn=startAngle+(turning%2?-2*startAngle:0)}}
 $('visitLeave').onclick=close
 window.addEventListener('blur',release)
 window.addEventListener('keydown',e=>{
  if(!active)return
  if(e.key==='Escape'){close();return}
  if(e.code==='Space'&&e.target!==$('visitAction')&&!complete&&!auto){
   e.preventDefault()
   if(stage==='bath'||stage==='intake')begin()
   else if(target){const xy=project(target);use(xy.x,xy.y,true)}
  }
 })
 function water(u){
  const entering=stage==='bath'
  if(entering&&grip===null&&!auto)lift=Math.max(0,lift-.065)
  const k=entering?(auto?u:lift):1
  const ease=k*k*(3-2*k)
  room3.tub.position.z=-.85*(1-ease)
  cat.root.position.z=1.45*(1-ease)
  cat.root.position.y=-1.045+1.085*ease+Math.sin(Math.PI*k)*1.28
  room3.duck.position.y=.46+.022*Math.sin(phase*2)
  room3.duck.rotation.z=.08*Math.sin(phase*2)
  const lather=stage==='soap'?amount/100:stage==='rinse'?1-amount/100:0
  for(let j=0;j<bubbles.length;j++){
   const b=bubbles[j],a=j*2.39
   if(j<15){
    b.visible=true
    b.position.set(1.18*Math.cos(a),.38+.015*Math.sin(j+phase*2),.73*Math.sin(a)+room3.tub.position.z)
    b.scale.setScalar(.058+(j%4)*.017)
   }else{
    b.visible=j-15<lather*(bubbles.length-15)
    if(!b.visible)continue
    const z=-.84+((j*31)%37)/37*1.17
    const r=Math.sqrt(1-((z+.1)/.92)**2)
    b.position.copy(point(cat.body,Math.sin(a)*.464*r,.86+Math.abs(Math.cos(a))*.53*r,z))
    b.scale.setScalar(.075+.021*(j%4)+.008*Math.sin(phase*3+j))
   }
  }
  const spray=stage==='rinse'&&tool?.visible
  for(let j=0;j<drops.length;j++){
   const b=drops[j]
   b.visible=spray
   if(!spray)continue
   const f=(j*.41+time*2.5)%1
   b.position.copy(tool.position).add(v.set(Math.cos(j*2.4)*(.11+.2*f),-.76*f,Math.sin(j*2.4)*.17))
  }
 }
 function frame(dt){
  if(patient!==pet()){close();return}
  if(W!==world.clientWidth||H!==world.clientHeight){sizeView();resize()}
  time+=dt;phase+=data.motion?dt:0
  const u=auto?clamp((time-started)/auto,0,1):0
  const responsive=data.motion?Math.min(1,dt*8):1
  cat.pivot.rotation.y+=(turn-cat.pivot.rotation.y)*responsive
  cat.head.rotation.y=-cat.pivot.rotation.y*.61+.075*Math.sin(phase*1.7)
  cat.head.rotation.x=-.15+.045*Math.cos(phase*2.6)+(touchTime>time?.1:0)
  cat.head.rotation.z=.045*Math.sin(phase*1.6)+(complete?.14:0)
  cat.head.position.y=1.42+.018*Math.sin(phase*2.4)
  cat.trunk.scale.y=.52+.009*Math.sin(phase*2.4)
  cat.tail.rotation.z=.34+.25*Math.sin(phase*1.65)
  for(const eye of cat.eyes)eye.scale.y=touchTime>time?.55:.95*clamp(Math.abs(phase%4-3)*10,.09,1)
  cat.root.updateMatrixWorld(true)
  if(kind===1&&stage!=='dry')water(u)
  room3.cam.updateMatrixWorld()
  displayTarget()
  if(auto){
   if(clinic&&stage!=='intake'){
    putTool(target);$('visitProgress').value=100*u
    tool.scale.setScalar(1+.06*Math.sin(u*25))
   }
   if(u>=1){
    auto=0
    next()
   }
  }
  renderer.render(room3.scene,room3.cam)
 }
 return {get active(){return active},open,frame,close}
})()
