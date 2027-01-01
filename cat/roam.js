// Only unique meshes are owned by an individual scene or cat.
function releaseMeshes(root){
 const shared=new Set([...shapes.values(),...mats.values(),ballGeo])
 root.traverse(m=>{
  if(m.isInstancedMesh)m.dispose()
  if(m.geometry&&!shared.has(m.geometry))m.geometry.dispose()
  if(m.material&&!shared.has(m.material))m.material.dispose()
 })
}

// Shared walkable footprints for tap navigation, laser tracking and direct controls.
const paths=(()=>{
 let boxes=[],corners=[],links=[]
 const inside=(p,b)=>p.x>b.l&&p.x<b.r&&p.z>b.t&&p.z<b.b
 const valid=p=>p.x>=-edge&&p.x<=edge&&p.z>=-3.35&&p.z<=front&&!boxes.some(b=>inside(p,b))
 function clear(a,b){
  const x=b.x-a.x,z=b.z-a.z
  for(const o of boxes){
   if(Math.min(a.x,b.x)>=o.r||Math.max(a.x,b.x)<=o.l||Math.min(a.z,b.z)>=o.b||Math.max(a.z,b.z)<=o.t)continue
   const i=(o.l-a.x)/x,j=(o.r-a.x)/x,k=(o.t-a.z)/z,h=(o.b-a.z)/z
   if(Math.max(0,Math.min(i,j),Math.min(k,h))<Math.min(1,Math.max(i,j),Math.max(k,h)))return false
  }
  return true
 }
 function project(p){
  if(!boxes.some(b=>inside(p,b)))return p
  const choices=[]
  for(const o of boxes)if(inside(p,o)){
   for(const x of [o.l-.03,o.r+.03])choices.push({x,z:p.z})
   for(const z of [o.t-.03,o.b+.03])choices.push({x:p.x,z})
  }
  const nearest=choices.concat(corners).filter(valid).sort((a,b)=>dist(p,a)-dist(p,b))[0]
  if(nearest){p.x=nearest.x;p.z=nearest.z}
  return p
 }
 function build(){
  boxes=[];corners=[]
  const sizes={swing:[2.39,3.02],slide:[4.28,1.61],bounce:[2.46,2.46],spin:[2.77,2.77],catch:[2.57,2.57],run:[4.15,2.05],special:[3.88,2.61]}
  for(const s of rides){
   const {x,z}=s.node.position,[w,h]=sizes[s.action]
   boxes.push({l:x-w,r:x+w,t:z-h,b:z+h})
   const side=['slide','run'].includes(s.action)
   const gate=side?{x:x-w-.14,z}:{x,z:z+(z>8?-1:1)*(h+.14)}
   Object.assign(s,gate);s.exit=side?{x:x+w+.14,z}:gate
  }
  for(const o of boxes)for(const x of [o.l-.06,o.r+.06])for(const z of [o.t-.06,o.b+.06])if(valid({x,z}))corners.push({x,z})
  for(const s of rides){project(s);project(s.exit)}
  links=corners.map(a=>corners.flatMap((b,i)=>a!==b&&clear(a,b)?[i]:[]))
 }
 // Shortest path through visible corners. Static corner links are built once per map.
 function route(a,b){
  if(!boxes.length||clear(a,b))return []
  const cost=corners.map(p=>clear(a,p)?dist(a,p):Infinity),prev=[],seen=[]
  for(;;){
   let i=-1,best=Infinity
   for(let j=0;j<cost.length;j++)if(!seen[j]&&cost[j]+dist(corners[j],b)<best){i=j;best=cost[j]+dist(corners[j],b)}
   if(i<0)return []
   seen[i]=true
   if(clear(corners[i],b)){
    const path=[]
    while(i!=null){path.unshift(corners[i]);i=prev[i]}
    return path
   }
   for(const j of links[i]){
    const d=cost[i]+dist(corners[i],corners[j])
    if(d<cost[j]){prev[j]=i;cost[j]=d}
   }
  }
 }
 return {build,project,route,clear}
})()

function surroundings(){
 const outside=home>0&&home<8
 const colors=['#e9af78','#97ce68','#f7cf8d','#9cba75','#edf6ff','#986c61','#a9c875','#edf6ff']
 const base=block(room,colors[home]||'#dea676',0,home>=8?-storey-.26:-.24,0,900,.38,900)
 base.receiveShadow=true
 if(!outside){
  if(!home){
   for(let j=0;j<30;j++)block(room,['#e8aa6f','#f4b977','#efb177'][j%3],0,-.112,-5+j*.59,42,.19,.586)
   block(room,'#ffe0b8',0,13,-5.66,100,36,.1)
  }
  const wall=group(room)
  room.userData.inside=wall
  const d=home?4.55:12,w=home?10.3:19
  block(wall,'#f8d3ae',0,3,d,2*w,7,.2)
  block(wall,ivory,0,.28,d-.12,2*w,.54,.12)
  const windows=group(wall,0,0,d-4.24);windows.rotation.y=Math.PI
  for(let i=-1;i<=1;i++)windowBay(windows,i*w*.58,3,'#cf8469')
  if(!home)for(const s of [-1,1])block(wall,'#ffdbb3',w*s,3,3,.2,8,18)
  wall.visible=false
 }else{
  if(home===2||home===3)block(room,'#49c6d8',0,-.24,-204,850,.34,397)
  for(let i=-10;i<=10;i++){
   const x=i*5,h=2+Math.sin(i*4)
   oval(room,home===5?'#494365':home===4||home===7?'#d4e8f5':home===2?'#ffdf9b':'#8bbc65',x,.15,21+Math.sin(i)*2,4,h,4)
  }
 }
}

const pilot=(()=>{
 if(!renderer)return {active:false}
 let clearance=0,cat,heading=0,look=0,eyes=false,stickX=0,stickY=0,run=false,hop=-1,air=0,turn,stick,pace=0
 const keys=new Set(),bar=document.createElement('section')
 bar.id='pilot';bar.hidden=true
 bar.innerHTML='<div id="pilotTop"><button id="pilotExit">‹ Dön</button><b></b><button id="eyes">Kedi gözü</button></div><div id="steer" aria-label="Yön çubuğu"><i></i></div><div id="pedals"><button id="sprint">Koş</button><button id="leap">Zıpla</button></div><span id="driveTip">Çubukla yön ver · Ekranı kaydırarak dön</span>'
 document.body.append(bar)
 const button=document.createElement('button')
 button.id='drive';button.textContent='Yönet'
 $('cameraTools').prepend(button)
 function reset(){
  keys.clear();stickX=stickY=pace=0;turn=stick=null;run=false
  $('steer').firstChild.style.transform='';$('sprint').setAttribute('aria-pressed',false)
 }
 function view(){
  $('eyes').textContent=eyes?'Takip':'Kedi gözü'
  camera.fov=eyes?77:56;camera.updateProjectionMatrix()
 }
 function close(){
  if(!cat)return
  cat.wait=cat.manual=clock+4;cat.speed=0;cat=null;hop=-1;air=0
  reset();bar.hidden=true;document.body.classList.remove('driving')
  if(room.userData.inside)room.userData.inside.visible=false
  sizeView();zoom=1;pitch=yaw=0
 }
 button.onclick=()=>{
  const c=activeCat()
  if(!c||c.stair||c.jump||c.on||c.bed)return tip('Önce kedini yere indir.')
  wake(c);game=chase=null;c.goal=null;cat=c;c.manual=c.wait=Infinity
  marker.visible=false;drag=null;heading=c.angle;look=0;clearance=0;eyes=false
  bar.querySelector('b').textContent=c.p.name
  $('driveTip').textContent=mobileDevice.matches?'Çubukla yön ver · Ekranı kaydırarak dön':'WASD · Shift ile koş · Boşluk ile zıpla'
  bar.hidden=false;document.body.classList.add('driving');view()
  if(room.userData.inside)room.userData.inside.visible=true
  if(home>=8){roof.visible=false;loft.visible=home===9}
 }
 $('pilotExit').onclick=close
 $('eyes').onclick=()=>{eyes=!eyes;view()}
 const jump=()=>{if(hop<0)hop=clock}
 $('leap').onpointerdown=jump
 $('sprint').onpointerdown=e=>{e.target.setPointerCapture(e.pointerId);run=true;e.target.setAttribute('aria-pressed',true)}
 $('sprint').onlostpointercapture=()=>{run=false;$('sprint').setAttribute('aria-pressed',false)}
 const pad=$('steer')
 function steer(e){
  const r=pad.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2
  const k=Math.max(35,Math.hypot(x,y))
  stickX=x/k;stickY=-y/k
  pad.firstChild.style.transform='translate('+stickX*31+'px,'+(-stickY*31)+'px)'
 }
 pad.onpointerdown=e=>{stick=e.pointerId;pad.setPointerCapture(stick);steer(e)}
 pad.onpointermove=e=>{if(e.pointerId===stick)steer(e)}
 pad.onlostpointercapture=()=>{stick=null;stickX=stickY=0;pad.firstChild.style.transform=''}
 bar.onpointerdown=e=>{if(e.target===bar){turn=e;bar.setPointerCapture(e.pointerId)}}
 bar.onpointermove=e=>{
  if(turn?.pointerId!==e.pointerId)return
  heading-=(e.clientX-turn.clientX)*.008
  look=clamp(look+(e.clientY-turn.clientY)*.005,-.28,.5);turn=e
 }
 bar.onlostpointercapture=e=>{if(e.pointerId===turn?.pointerId)turn=null}
 window.addEventListener('blur',reset)
 document.addEventListener('visibilitychange',reset)
 window.addEventListener('keydown',e=>{
  if(!cat)return
  if(e.code==='Escape')return close()
  if(e.code==='Space'){e.preventDefault();if(!e.repeat)jump()}
  keys.add(e.code)
 })
 window.addEventListener('keyup',e=>keys.delete(e.code))
 const key=(a,b)=>Number(keys.has(a)||keys.has(b))
 function move(dt){
  if(cat!==activeCat()||home!==data.place||dialog.open)return close()
  const c=cat,t=Math.min(.1,dt)
  if(camera.fov!==(eyes?77:56))view()
  heading-=clamp(stickX+key('KeyD','ArrowRight')-key('KeyA','ArrowLeft'),-1,1)*t*2.5
  const throttle=clamp(stickY+key('KeyW','ArrowUp')-key('KeyS','ArrowDown'),-1,1)
  pace+=(throttle*(run||key('ShiftLeft','ShiftRight')?7:3.35)-pace)*(1-Math.exp(-t*12))
  const old={x:c.x,z:c.z}
  const dx=Math.sin(heading)*pace*t,dz=Math.cos(heading)*pace*t
  for(const axis of ['x','z']){
   const q=ground(c.x+(axis==='x'?dx:0),c.z+(axis==='z'?dz:0))
   if(dist(q,c)<Math.abs(axis==='x'?dx:dz)+.001&&paths.clear(c,q))Object.assign(c,q)
  }
  c.angle=heading;c.speed=dist(old,c)/Math.max(.001,t);c.step+=dist(old,c)*4.7/scale
  const f=hop<0?1:clamp((clock-hop)/.68,0,1)
  air=4*f*(1-f)
  if(f===1)hop=-1
  const height=contactHeight(c)+air*1.14*scale
  const x=Math.sin(heading),z=Math.cos(heading)
  const r=eyes?0:Math.max(4.15,5.35*scale)
  const y=height+(eyes?1.49*scale:1.02*scale)
  const a=eyes?.13+look:.39+look
  camera.position.set(c.x-r*x*Math.cos(a),y+r*Math.sin(a),c.z-r*z*Math.cos(a))
  if(!eyes&&rides.length){
   const end={x:camera.position.x,z:camera.position.z}
   clearance+=((paths.clear(c,end)?0:3.8)-clearance)*(1-Math.exp(-t*9))
   camera.position.y+=clearance
  }
  if(!eyes&&room.userData.inside){
   const wall=home?9.7:18.65
   camera.position.x=clamp(camera.position.x,-wall,wall)
   camera.position.z=clamp(camera.position.z,home?-3.8:-4.8,home?4.05:11.65)
  }
  camera.lookAt(c.x+(eyes?x:0),y-(eyes?Math.tan(a):0),c.z+(eyes?z:0))
  camera.updateMatrixWorld()
 }
 return {get active(){return !!cat},get eyes(){return eyes&&!!cat},get air(){return air},move,close,controls:c=>cat===c}
})()

// Orbit around the target throughout the transition, never interpolate the eye and aim separately.
function overview(angle,radius){
 const u=clamp((.42-zoom)/.15,0,1),t=u*u*(3-2*u)
 const portrait=W<H,span=edge+4,depth=(front+5)/2+4
 const height=Math.max((portrait?depth:span)/camera.aspect,portrait?span:depth)/Math.tan(camera.fov*Math.PI/360)
 const az=yaw*(1-t)+(portrait?Math.PI/2:0)*t
 const elevation=angle+(Math.PI/2-.001-angle)*t
 const r=radius+(height*(portrait?1.82:1.34)-radius)*t
 const x=focus.x*(1-t),y=focus.y*(1-t),z=focus.z*(1-t)+(front-3.35)*.5*t
 camera.position.set(x+Math.sin(az)*Math.cos(elevation)*r,y+Math.sin(elevation)*r,z+Math.cos(az)*Math.cos(elevation)*r)
 camera.lookAt(x,y,z);camera.updateMatrixWorld()
}
function trackPin(c){
 const show=!pilot.active&&!studio.photo&&!laser.active&&c.root.visible&&(zoom<.7||multi||c.ride)
 if(!show){if(c.pin)c.pin.hidden=true;return}
 if(!c.pin){
  const b=c.pin=document.createElement('button')
  b.className='tracker'
  document.querySelector('main').append(b)
  b.onclick=()=>{select(c.p.i);mode(false,solo);zoom=1;pitch=yaw=0;focus.set(c.x,1,c.z)}
 }
 const v=c.pinPoint??=new T.Vector3()
 v.set(c.x,c.root.position.y+2.25*c.root.scale.x,c.z).project(camera)
 const selected=activeCat(),chosen=c===selected
 const hidden=v.z>1||v.z<0||(!chosen&&dist(c,selected)<scale*(zoom<.7?5:1.5))
 if(c.pin.hidden!==hidden)c.pin.hidden=hidden
 if(hidden)return
 if(chosen&&zoom>.42){
  const q=c.pinNeighbor??=new T.Vector3()
  for(const other of cats3){
   if(other===c||!other.root.visible)continue
   q.set(other.x,other.root.position.y+2.25*other.root.scale.x,other.z).project(camera)
   if(q.z<1&&Math.abs(q.x-v.x)*W<148&&q.y>v.y&&(q.y-v.y)*H<140)v.y=q.y
  }
 }
 const label=chosen?c.p.name:'•'
 if(c.pin.textContent!==label)c.pin.textContent=label
 c.pin.style.zIndex=chosen?2:1
 c.pin.style.left=clamp((1+v.x)*W/2,40,W-40)+'px'
 c.pin.style.top=clamp((1-v.y)*H/2,55,H-70)+'px'
}
