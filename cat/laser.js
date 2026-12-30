const laser=(()=>{
 if(!renderer)return {active:false}
 let active=false,team=[],pointer=null,pad,spot,target,origin,homeAtStart,loftShown,roofShown
 let touchOffset=0,lastX,lastY,rounds=0,cool=0,motion=0,travelled=0,anchor
 const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),-.1),hit=new T.Vector3()
 pad=document.createElement('div');pad.id='laserPad';pad.hidden=true
 pad.innerHTML='<div id="laserHead"><strong>Lazer</strong><span id="hits"></span><button id="laserExit">Bitir</button></div><div id="laserTip" role="status"></div>'
 document.body.append(pad)
 function makeSpot(){
  const g=group(scene3)
  const mat=(color,opacity)=>new T.MeshBasicMaterial({color,opacity,transparent:true,depthWrite:false})
  for(const [r,color,opacity] of [[.25,'#ff2042',.14],[.165,'#ff2042',.32],[.092,'#ff0033',1],[.041,'#fff9ce',1]]){
   const m=oval(g,mat(color,opacity),0,.01*(1-r),0,r,r,1,shape('laser-disc',()=>new T.CircleGeometry(1,32)))
   m.rotation.x=-Math.PI/2;m.renderOrder=20+g.children.length
  }
  return g
 }
 function start(){
  if(drag||!pet()||!activeCat()||active||home!==data.place)return
  const selected=commandCats()
  if(selected.some(c=>c.stair||c.jump))return tip('Kedin yere inince tekrar dene.')
  team=selected.filter(c=>state(c)!=='sleep'&&!c.snuggle&&!c.ride&&c.p.v[2]>=5)
  if(!team.length)return tip('Dinlenmiş, uyanık ve oyuncağa binmemiş bir kedi seç.')
  anchor=team.includes(activeCat())?activeCat():team[0]
  if(visibleCats().some(c=>c.stair||c.goal?.destination?.action==='enter'))return tip('Önce mekân geçişini tamamla.')
  active=true;homeAtStart=home;rounds=motion=travelled=cool=0
  origin={x:anchor.x,z:clamp(anchor.z,.7,front-1)}
  if(home>=8){loftShown=loft.visible;roofShown=roof.visible;roof.visible=false;if(home===8)loft.visible=false}
  spot??=makeSpot();spot.visible=false
  pad.hidden=false;document.body.classList.add('laserMode')
  catSound.stop()
  document.querySelector('main').inert=true
  game=null;chase=null;endGroom();marker.visible=false
  for(const cat of team){
   wake(cat);cat.goal=null;cat.manual=cat.wait=Infinity
   if(cat.on||cat.bed)travel(cat,ground(cat.x,.45),8)
  }
  $('hits').textContent='0 yakalama'
  $('laserTip').textContent='Zemine basılı tut ve ışığı sürükle'
  cameraLock()
 }
 function cameraLock(){
  const radius=W/H<.8?11.5:10
  camera.position.set(origin.x,radius*.79,origin.z+radius*.65)
  camera.lookAt(origin.x,.32,origin.z)
  camera.updateMatrixWorld()
 }
 function aim(){
  const rect=pad.getBoundingClientRect()
  ray.setFromCamera(new T.Vector2((lastX-rect.left)/rect.width*2-1,1-(lastY-touchOffset-rect.top)/rect.height*2),camera)
  if(!ray.ray.intersectPlane(plane,hit))return
  const radius=home>=8?3.4:6.8
  target=ground(clamp(hit.x,origin.x-radius,origin.x+radius),clamp(hit.z,-.42,front-.1))
  if(!spot.visible){spot.position.set(target.x,.116,target.z);spot.visible=true}
 }
 function release(){
  if(pointer==null)return
  const id=pointer;pointer=null
  if(pad.hasPointerCapture(id))pad.releasePointerCapture(id)
  spot.visible=false;target=null;travelled=motion=0
  for(const cat of team){
   if(cat.goal?.laser){cat.goal=null;cat.speed=0}
   cat.pounce=0
  }
  $('laserTip').textContent='Yeniden basılı tutarak devam et'
 }
 function stop(){
  if(!active)return
  release();active=false;pad.hidden=true;document.body.classList.remove('laserMode')
  if(homeAtStart===home&&home>=8){loft.visible=loftShown;roof.visible=roofShown}
  for(const cat of team){
   cat.manual=cat.wait=clock+5;cat.hold=clock+4;cat.pounce=0
  }
  document.querySelector('main').inert=false
  team=[];tip(rounds?'Oyun bitti · '+rounds+' yakalama':'Lazer kapandı')
 }
 function frame(dt){
  if(!active)return
  if(homeAtStart!==home||dialog.open||!team.every(c=>cats3.includes(c)))return stop()
  cameraLock()
  for(const c of team)c.wait=c.manual=Infinity
  if(pointer==null)return
  aim()
  if(!target)return
  const pos=spot.position,d=dist(pos,target)
  // Fast pointer movement is speed limited without adding lag to slow movements.
  const step=Math.min(d,dt*13)
  if(d>.001){pos.x+=(target.x-pos.x)*step/d;pos.z+=(target.z-pos.z)*step/d}
  travelled+=step
  motion+=dt
  const size=1+.09*Math.sin(clock*7)
  spot.scale.setScalar(size)
  for(const [i,c] of team.entries()){
   if(c.jump||c.on||c.bed)continue
   const gap=dist(c,pos),reach=.79*c.root.scale.x
   if(gap>reach+.14){
    const goal={x:pos.x+(c.x-pos.x)*reach/gap,z:pos.z+(c.z-pos.z)*reach/gap,laser:true,route:[]}
    if(i&&gap>1.5)goal.x+=Math.sin(i*2.4)*.28
    c.goal=goal
   }else{
    c.goal=null;c.speed=0
    if(gap>.04)c.angle+=Math.atan2(Math.sin(Math.atan2(pos.x-c.x,pos.z-c.z)-c.angle),Math.cos(Math.atan2(pos.x-c.x,pos.z-c.z)-c.angle))*Math.min(1,dt*12)
    if(clock>cool&&motion>.36&&travelled>.65){
     c.pounce=clock+.44;cool=clock+.85;travelled=motion=0
     rounds++;$('hits').textContent=rounds+' yakalama'
     $('laserTip').textContent='Yakaladı! Işığı başka bir yere taşı.'
     if(rounds===1){
      for(const cat of team){
       decay(cat.p);cat.p.v[1]=Math.min(100,cat.p.v[1]+12);cat.p.v[2]=Math.max(0,cat.p.v[2]-3)
      }
      journal.record(1,team.map(c=>c.p));render()
     }
    }
   }
  }
 }
 pad.onpointerdown=e=>{
  if(pointer!==null||e.button!==0||e.target!==pad)return
  e.preventDefault();pointer=e.pointerId;pad.setPointerCapture(pointer)
  touchOffset=e.pointerType==='touch'?Math.min(40,innerHeight*.06):0
  lastX=e.clientX;lastY=e.clientY;aim()
  $('laserTip').textContent='Işığı hareket ettir · Bırakınca söner'
 }
 pad.onpointermove=e=>{
  if(e.pointerId!==pointer)return
  lastX=e.clientX;lastY=e.clientY
 }
 pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{if(e.pointerId===pointer)release()}
 pad.oncontextmenu=e=>e.preventDefault()
 $('laserOpen').onclick=start;$('laserExit').onclick=stop
 window.addEventListener('blur',stop)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 window.addEventListener('keydown',e=>{if(e.key==='Escape')stop()})
 return {get active(){return active},frame,stop,tracking:c=>active&&team.includes(c)&&spot.visible}
})()
