let solo=false,multi=false,clock=0,last=0,drag=null,notice,nextGame=8,game=null,prior='',marker,ballShadow
const activeCat=()=>cats3.find(c=>c.p.i===data.active)
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
function tip(message){
 clearTimeout(notice);$('hint').textContent=message
 notice=setTimeout(()=>$('hint').textContent='',4200)
}
function mode(all,alone=false){
 if(alone)endGroom();solo=alone;game=null;chase=null;marker.visible=false;
 $('solo').setAttribute('aria-pressed',alone)
 multi=all
 $('one').setAttribute('aria-pressed',!all&&!alone)
 $('multi').setAttribute('aria-pressed',all)
 if(studio.prefs.hints)tip(solo?'Yalnızca seçtiğin kedi görünür. Kedilerim menüsünden değiştirebilirsin.':all?'Yere dokun, hepsi gitsin. Tek bir kediyi de sürükleyebilirsin.':'Kedini seç, sonra yere veya bir eşyaya dokun.')
}
$('solo').onclick=()=>mode(false,true)
$('one').onclick=()=>mode(false)
$('multi').onclick=()=>mode(true)
function spawn(p){
 const root=group(scene3),shade=shadow(scene3,0,0,0,1.12,1.05)
 const ring=hoop(scene3,new T.MeshBasicMaterial({color:0xfffcce}),0,0,0,.86,.029)
 const c={root,shade,ring,p,...model(root,p.i),step:0,angle:.14,speed:0}
 root.userData.cat=c
 root.traverse(m=>{if(m.isMesh&&m.geometry.attributes.position.count<10000)m.castShadow=true});c.bowl=group(scene3)
 disc(c.bowl,'#f16559',0,.087,0,.32,.17)
 hoop(c.bowl,'#fff2bf',0,.18,0,.29,.108)
 for(let i=0;i<12;i++)oval(c.bowl,'#925435',Math.sin(i*4)*.17,.19,Math.cos(i*4)*.17,.068)
 c.bowl.visible=false
 c.mouth=oval(c.head,'#55232b',0,-.225,.625,.112,.104,.025)
 c.tongue=oval(c.head,'#ff8d9d',0,-.265,.65,.078,.049,.073)
 c.mouth.visible=c.tongue.visible=false
 drawing.cat(c);cats3.push(c)
}
const mobileDevice=matchMedia("(pointer:coarse), (max-width: 760px)")
function sizeView(){
 W=Math.max(1,world.clientWidth);H=Math.max(1,world.clientHeight)
 const aspect=W/H
 const ratio=studio.ratio()
 if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio)
 if(renderer.domElement.width!==Math.floor(W*ratio)||renderer.domElement.height!==Math.floor(H*ratio))renderer.setSize(W,H)
 camera.fov=aspect<.9?49:39;camera.aspect=aspect
 camera.position.set(0,aspect<.9?8.6:6.25,11)
 camera.lookAt(0,aspect<.9?1.48:1.17,0);camera.updateProjectionMatrix();camera.updateMatrixWorld()
}
function layout(){
 if(W!==world.clientWidth||H!==world.clientHeight)sizeView()
 const aspect=camera.aspect,extent=clamp(aspect*(aspect<.9?5.68:4.11),1.89,8.4)
 if(!room||home!==data.place||half!==extent){half=extent;buildPlace()}
 const residents=home>=8?[activeCat()]:cats3
 document.body.classList.toggle('pack',residents.length>3)
 const n=residents.length,cols=Math.min(n,Math.ceil(Math.sqrt(n*half/3.2))),rows=Math.ceil(n/cols)
 scale=Math.min(n===1?1.32:n<=3?1.04:.82,half*1.38/cols/1.68,3.65/(rows*1.74))
 game=null;chase=null;endGroom()
 for(const c of cats3){
 if(home>=8&&c.place<8&&!c.outside&&!c.jump&&!c.ride)c.outside={x:c.x,z:c.z,y:c.y,on:c.on,place:c.place}
 }
 residents.forEach((c,j)=>{
 const count=Math.min(cols,n-Math.floor(j/cols)*cols)
 const sleepingHere=state(c)==="sleep"&&c.on&&c.place===home
 const savedX=c.x
 stopRide(c);c.stair=null;c.bed=false;c.snuggle=null;c.place=home
 Object.assign(c,{x:(j%cols-(count-1)/2)*scale*2.14,z:(n>4?2.14:1.54)-Math.floor(j/cols)*scale*2.17,y:.09,wait:clock+5+j*.6,goal:null,jump:null,on:false,scratch:0,hold:0})
 if(home>=8){c.x=clamp(c.x,-4.88,8.5);c.z=clamp(c.z,.5,3.3);if(landing===c.p.i){c.x=-5.27;c.z=.38;landing=null}}
 if(sleepingHere)Object.assign(c,{x:clamp(savedX,seat.x-1.35*seat.k,seat.x+1.35*seat.k),y:seat.y,z:seat.z+.31*seat.k,on:true})
 if(home<8&&c.outside){
 if(c.outside.place===home)Object.assign(c,c.outside)
 delete c.outside
 }
 c.root.scale.setScalar(scale);c.bowl.scale.setScalar(scale)
 c.shade.scale.set(scale*1.16,scale*1.28,1)
 c.ring.scale.setScalar(n>4?scale*.87:scale)
 })
 marker.visible=false
}
function ground(x,z){
 return safeGround(x,z)
}
function travel(c,g,hold=9){
 if(c.bed){c.bed=false;c.jump={start:clock,from:{x:c.x,y:.91,z:c.z},to:{x:c.x,y:0,z:.05}}}
 c.stair=null;c.scratch=0;c.hold=clock+hold;c.wait=c.hold
 if(c.jump&&c.jump.to.y>.1){c.jump=null;c.on=true}
 if(c.on&&!c.jump)c.jump={from:{x:c.x,y:c.y,z:c.z},to:{x:c.x,z:seat.z+1.28*seat.k+.63*scale,y:.09},start:clock}
 c.goal=g
}
function order(list,type,pt){
 if(type?.action)return visit(type,list)
 chase=null;game=null;nextGame=clock+13
 list.forEach(c=>{wake(c);c.manual=clock+12})
 const n=list.length
 const cols=Math.min(n,Math.max(1,Math.min(Math.ceil(Math.sqrt(n*1.4)),Math.floor(half*1.4/(scale*1.48)))))
 const rows=Math.ceil(n/cols)
 const gap=scale*1.65
 const capacity=Math.max(1,Math.floor(3.36*seat.k/(1.32*scale)))
 if(type==='ball'){playBall(list);return}
 list.forEach((c,j)=>{
 if(type==='sofa'&&j<capacity){
 let x=seat.x+(j-(Math.min(n,capacity)-1)/2)*1.29*scale
 if(n===1&&!c.on){
 const taken=visibleCats().filter(o=>o!==c&&(o.on||o.goal?.seat||o.jump?.to.y>.1)).map(o=>o.goal?.x??o.x)
 if(taken.length){
 const slots=Array.from({length:capacity},(_,index)=>seat.x+(index-(capacity-1)/2)*1.29*scale)
 const free=slots.find(v=>taken.every(t=>Math.abs(v-t)>scale*1.13))
 if(free===undefined){tip('Koltuk dolu. Önce bir kediyi aşağı indir.');return}
 x=free
 }
 }
 if(!c.on)travel(c,{x,z:seat.z+1.3*seat.k+.71*scale,seat:true},16)
 else c.wait=clock+14
 }else if(type==='post'&&j<2){
 travel(c,{x:stake.x+(j===0?1:-1)*(.65*scale+.24*stake.k),z:stake.z+.52*scale,scratch:true})
 }else{
 const center=type==='sofa'?seat:type==='post'?stake:pt
 const row=Math.floor(j/cols),count=Math.min(cols,n-row*cols)
 const width=(count-1)*gap/2
 const x=clamp(center.x,-edge+width,edge-width)
 const z=clamp(center.z,-3.3+(rows-1)*gap*.44,front-(rows-1)*gap*.44)
 travel(c,ground(x+(j%cols-(count-1)/2)*gap,z+(row-(rows-1)/2)*gap*.88))
 }
 })
 if(type==='sofa'&&n>1)tip(n>capacity?'Koltuk dolunca diğer kediler yanına gelir.':'Hop, koltuğa!')
 if(type==='post')tip('Tırmalama zamanı!')
 if(type==='floor'){
 marker.visible=true;marker.position.set(list[0].goal.x,.119,list[0].goal.z);marker.until=clock+1.4
 }
}
function playBall(list){
 const team=list.slice()
 if(team.length===1&&cats3.length>1&&!multi&&!solo){
 const other=visibleCats().filter(c=>c!==team[0]&&!state(c)&&!c.ride&&!c.goal?.destination).sort((a,b)=>dist(a,team[0])-dist(b,team[0]))[0]
 if(other)team.push(other)
 }
 const n=team.length
 const r=Math.max(1.17*scale,n*.258*scale)
 const anchor=team.includes(activeCat())?activeCat():team[0]
 const center={x:clamp(anchor.x,home>=8?-5.2+r:-edge+r,edge-r),z:clamp(anchor.z,.62,front-Math.min(r,1.56))}
 const start={x:ball.position.x,z:ball.position.z}
 team.forEach((c,j)=>{
 const a=j*Math.PI*2/n
 travel(c,{x:center.x+r*Math.cos(a),z:center.z+Math.min(r,1.56)*Math.sin(a),play:true},11)
 })
 game={team,start,center,t:clock,ready:0};nextGame=clock+17
}
function pick(e){
 const ray=new T.Raycaster()
 ray.layers.enable(1)
 ray.setFromCamera(new T.Vector2(e.clientX/W*2-1,1-e.clientY/H*2),camera)
 const point=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),new T.Vector3())
 const hits=ray.intersectObjects([sofa,post,ball,...spots.map(s=>s.node),...visibleCats().map(c=>c.root)],true)
 for(const hit of hits){
 let obj=hit.object
 while(obj){
 if(!obj.visible)break
 if(obj.userData.spot)return {type:obj.userData.spot,point}
 if(obj.userData.cat)return {cat:obj.userData.cat,point}
 if(obj===sofa||obj===post||obj===ball)return {type:obj===sofa?'sofa':obj===post?'post':'ball',point}
 obj=obj.parent
 }
 }
 return {type:'floor',point}
}
function updateGame(){
 if(!game)return
 const g=game,t=clock-g.t
 if(!g.ready&&(g.team.every(c=>!c.goal&&!c.jump)||t>22))g.ready=clock
 if(g.ready&&clock-g.ready>4.8){game=null;return}
 const u=clamp(t/1.12,0,1),a=g.ready?(clock-g.ready)*3.5:0
 ball.position.set(g.start.x*(1-u)+g.center.x*u+Math.cos(a)*scale*.36*u,.09+.32*ball.scale.x+Math.abs(Math.sin(a))*.17,g.start.z*(1-u)+u*(g.center.z+(g.team.length>2?.35*scale*Math.sin(a):0)))
 ball.rotation.z=a+t
}
function animateCat(c,dt,action){
 const selected=c===activeCat(),doing=state(c)
 updateRest(c)
 const inGame=game?.team.includes(c),playing=inGame&&game.ready
 const phase=doing==='sleep'?2:data.motion?clock*1.8+c.p.i*3.39:2
 const tracking=laser.tracking(c)
 let facing=tracking?c.angle:-c.x*.09+Math.sin(phase*.47)*.21
 let lift=0,tilt=0,moving=false
 if(!c.stair&&!c.ride&&!c.groom&&!c.stretch&&c!==chase?.leader&&c!==chase?.follower&&!c.goal&&!c.jump&&!inGame&&!doing&&clock>c.wait&&data.motion&&studio.prefs.freedom!==0&&!dialog.open){
 if(!c.on&&Math.random()<.28&&!visibleCats().some(o=>o.on||o.goal?.seat)){
 c.nap=true;travel(c,{x:seat.x,z:seat.z+1.3*seat.k+.71*scale,seat:true},8)
 }else roam(c)
 }
 if(pilot.controls(c)){moving=c.speed>.08;facing=c.angle;lift=pilot.air;tilt=-.17*lift}
 else if(c.stair){advanceSpiral(c);moving=true;facing=c.angle}
 else if(c.jump){
 const {start,from,to}=c.jump,u=data.motion?clamp((clock-start)/.77,0,1):1
 const f=clamp((u-.14)/.86,0,1)
 c.x=from.x+(to.x-from.x)*f;c.z=from.z+(to.z-from.z)*f
 c.y=from.y+(to.y-from.y)*f+3.12*scale*f*(1-f)
 facing=to.z<from.z?Math.PI:0
 tilt=(f-.5)*.89;lift=Math.sin(f*Math.PI)
 if(u>=1){c.on=to.y>.1;c.jump=null;c.wait=clock+10;if(c.on&&c.nap){c.nap=false;c.action="sleep";c.until=clock+24}}
 }else if(c.goal&&(c.goal.seat||!doing||doing==='play'||!data.motion)){
 const g=waypoint(c),d=dist(c,g)
 facing=Math.atan2(g.x-c.x,g.z-c.z)
 const turn=Math.atan2(Math.sin(facing-c.angle),Math.cos(facing-c.angle))
 c.speed+=(Math.min((tracking||c===chase?.leader||c===chase?.follower?4.6:(d>6?5.75:[3.1,2.7,2.21,2.42][c.p.trait]))*Math.sqrt(scale),d*5)-c.speed)*Math.min(1,dt*6)
 const step=data.motion||tracking?Math.min(d,c.speed*dt*clamp(1.3-Math.abs(turn)*.55,.08,1)):d
 if(d>.001){c.x+=(g.x-c.x)*step/d;c.z+=(g.z-c.z)*step/d}
 c.step+=step*5.45/scale;moving=true
 if(d-step<.049&&g===c.goal){
 c.goal=null;c.speed=0
 if(g.seat)c.jump={start:clock,from:{x:c.x,y:c.y,z:c.z},to:{x:g.x,y:seat.y,z:seat.z+.31*seat.k}}
 if(g.destination)arrive(c,g.destination)
 if(g.scratch)c.scratch=clock+3.5
 c.wait=Math.max(clock+2.5,c.hold)
 }
 }
 const scratching=c.scratch>clock
 if(c.watching>clock&&doing==='sit')facing=Math.PI
 if(scratching)facing=Math.atan2(stake.x-c.x,stake.z-c.z)
 if(playing)facing=Math.atan2(game.center.x-c.x,game.center.z-c.z)
 if(!pilot.controls(c)&&!c.stair&&!c.ride&&!c.goal?.destination&&!c.jump&&!c.on&&!scratching&&!inGame&&!c.groom&&!c.snuggle){
 for(const o of cats3){
 if(solo||o.stair||!o.root.visible||doing==='sleep'||o===c||o.on||o.jump)continue
 const d=dist(c,o)
 if(d<scale*1.31&&d>.001){
 const f=(scale*1.31-d)*Math.min(.45,dt*(moving?.7:4))/d
 c.x=clamp(c.x+(c.x-o.x)*f,home>=8?-5.4:-edge,edge)
 c.z=clamp(c.z+(c.z-o.z)*f,-3.4,front)
 }
 }
 }
 if(doing==="sleep"&&!c.jump&&!c.goal)facing=c.snuggle?c.snuggle.side*.115:c.on?-.28:-.35
 if(c.groom&&!c.goal)facing=c.groom.side*.46
 c.angle+=Math.atan2(Math.sin(facing-c.angle),Math.cos(facing-c.angle))*Math.min(1,dt*7.6)
 const paw=tracking&&c.pounce>clock?Math.sin((c.pounce-clock)/.44*Math.PI):playing?Math.max(0,Math.cos((clock-game.ready)*3.5-Math.atan2(c.z-game.center.z,c.x-game.center.x)))**3:0
 rideFrame(c)
 if(!c.ride&&!c.stair&&!c.jump)paths.project(c)
 const stride=c.ride?Number(["run","catch"].includes(c.ride.spot.action)||c.ride.spot.action==="slide"&&clock-c.ride.start<2.3):moving?Math.min(1,c.speed/(1.4*Math.sqrt(scale))):0
 const rest=doing==='sleep'&&!c.jump&&!c.goal

 c.bowl.visible=doing==='eat'
 c.bowl.position.set(c.x+Math.sin(c.angle)*scale,c.y,c.z+Math.cos(c.angle)*scale)
 const surface=c.ride?c.rideHeight:contactHeight(c)+stairHeight(c)
 c.root.position.set(c.x,c.jump?c.y:surface+(pilot.controls(c)?pilot.air*1.14*scale:0),c.z)
 c.pivot.rotation.y=c.angle
 c.pivot.rotation.x=c.ride?.spot.action==="swing"?c.ride.spot.arm.rotation.x:c.ride?.spot.action==="slide"?.64*Math.sin(Math.PI*clamp((c.x-c.ride.spot.node.position.x+.35)/3.95,0,1)):0
 poseCat(c,dt,{rest,stride,phase,lift,tilt,scratching,paw,playing:playing||(tracking&&!moving),doing,moving})
 companionPose(c)
 dress(c);lifeFrame(c)
 c.ring.visible=!pilot.active&&!laser.active&&!studio.photo&&!c.ride&&(selected||multi&&!c.snuggle)
 c.ring.position.set(c.x,surface+.018,c.z)
 c.shade.position.set(c.x,surface+.008,c.z)
 if(selected){
 $('bubble').style.visibility=zoom<.72||c.stair||c.ride||c.p.v[0]<=20?'hidden':''
 if($('bubble').style.visibility==='hidden')return
 const v=new T.Vector3(c.x,c.y+stairHeight(c)+(2.41-c.fold*(c.kind===3||c.kind===4?0:c.kind===5?.38:.88))*scale,c.z).project(camera),size=H*scale*.249
 const hud=$('pet').style
 hud.width=hud.height=size+'px'
 hud.left=Math.round(clamp((1+v.x)*W/2,74,W-74))+'px'
 hud.top=Math.round(Math.max(96,(1-v.y)*H/2))+'px'
 }
}
let graphicsLost=false
function tick(now){
 requestAnimationFrame(tick)
 if(document.hidden||now-last<studio.interval||!world.clientWidth||!world.clientHeight)return
 const dt=Math.min(.15,(now-last)/1000)
 last=now
 if(graphicsLost)return
 if(treatment.active){treatment.frame(dt);return}
 if(studio.frozen&&activeCat()){
  if(W!==world.clientWidth||H!==world.clientHeight)sizeView()
  cameraFrame(dt);renderer.render(scene3,camera);return
 }
 clock+=dt
 if(!data.pets.length){if(cats3.length){removeDeparted();renderer.clear()}return}
 if(W!==world.clientWidth||H!==world.clientHeight)sizeView()
 if(home!==data.place||cats3.length!==data.pets.length||!activeCat()||cats3.some(c=>!data.pets.includes(c.p))){
 removeDeparted();data.pets.filter(p=>!cats3.some(c=>c.p===p)).forEach(spawn);layout()
 }
 const visible=visibleCats()
 for(const c of cats3){
 c.root.visible=c.shade.visible=visible.includes(c)
 if(!c.root.visible){if(c.pin)c.pin.hidden=true;c.ring.visible=c.bowl.visible=false;if(c.warning)c.warning.hidden=true}
 }
 if(game?.team.some(c=>!visible.includes(c)))game=null
 if(!pilot.active&&!laser.active&&!visible.some(c=>c.stair)){companions(visible);social(visible)}
 if(!Number.isFinite(focus.x+focus.y+focus.z))focus.set(0,1,0)
 if(pilot.active)pilot.move(dt);else if(laser.active)laser.frame(dt);else cameraFrame(dt)
 sleepLabel()
 updateGame()
 ball.scale.setScalar(Math.min(1,scale*1.16))
 ball.position.y=game?ball.position.y:.088+.32*ball.scale.x;ballShadow.position.set(ball.position.x,.101,ball.position.z)
 if(clock>marker.until)marker.visible=false
 for(const c of visible)animateCat(c,dt)
 for(const c of visible)trackPin(c)
 if(pilot.eyes)activeCat().root.visible=activeCat().shade.visible=false
 room.userData.sky?.position.copy(camera.position)
 ambientMotion();festiveMotion();renderer.render(scene3,camera)
}
if(renderer){
 world.append(renderer.domElement)
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();graphicsLost=true;drag=null;laser.stop();tip('Görüntü yenileniyor…')})
 renderer.domElement.addEventListener('webglcontextrestored',()=>{graphicsLost=false;last=performance.now();sizeView();tip('Oyun devam ediyor')})
 scene3=new T.Scene();scene3.matrixAutoUpdate=false;scene3.onBeforeRender=drawing.update;camera=new T.PerspectiveCamera(39,1,.055,520)
 scene3.add(new T.HemisphereLight(0xfffbf6,0xe4c5ba,1.61))
 const sun=new T.DirectionalLight(0xfff1d8,2.02)
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFSoftShadowMap
 sun.castShadow=true;const shadowSize=mobileDevice.matches?512:1024;sun.shadow.mapSize.set(shadowSize,shadowSize)
 Object.assign(sun.shadow.camera,{left:-9,right:9,bottom:-8,top:8,near:.4,far:28})
 sun.shadow.normalBias=.028;sun.shadow.bias=-.00035
 sun.position.set(-4,9,3);scene3.add(sun)
 const rim=new T.DirectionalLight(0xffefd6,1.65)
 rim.position.set(2,4,-6);scene3.add(rim)
 marker=hoop(scene3,'#ffffff',0,0,0,.21,.16)
 ballShadow=shadow(scene3,0,0,0,.53,.42)
 studio.init();mode(studio.prefs.startMode===1,studio.prefs.startMode===2);pointer();sitControl()
 requestAnimationFrame(tick)
}else{
 $('explore').hidden=true;$('cameraTools').hidden=true; $('mode').hidden=true
 const script=document.createElement('script');script.src='fallback.js';document.body.append(script)
 tip('WebGL kullanılamıyor. 2D görünüm açık.')
}






