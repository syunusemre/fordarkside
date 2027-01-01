const visibleCats=()=>solo||home>=8?[activeCat()]:cats3
const commandCats=()=>multi?visibleCats():[activeCat()]
const state=c=>c.until>clock?c.action:''
let chase=null,nextChase=7,nextNap=15
function wake(c){
 if(c.stair){c.stair=null;c.x=-5.27;c.z=.38}
 stopRide(c)
 if(c.bed){c.bed=false;c.jump={start:clock,from:{x:c.x,y:.91,z:c.z},to:{x:c.x,y:0,z:.05}}}
 c.watching=0
 if(c.groom)endGroom()
 c.snuggle=null
 c.stretch=0
 c.action='';c.until=0;c.nap=false;c.scratch=0
 c.wait=c.hold=clock+5
}
function sleepLabel(){
 const all=commandCats()
 const label=all.every(c=>state(c)==='sleep')?'Uyandır':'Uyut'
 const btn=footer.lastElementChild
 if(btn.textContent!==label)btn.innerHTML=icon('moon')+label
}
function act(a){
 if(!renderer)return legacyAct(a)
 const list=commandCats()
 const waking=a===3&&list.every(c=>state(c)==='sleep')
 if(!waking&&list.every(c=>c.cool>clock&&state(c)===['eat','play','love','sleep'][a]))return
 chase=null
 if(game?.team.some(c=>list.includes(c)))game=null
 const cared=[]
 let total=0
 for(const c of list){
 const p=c.p
 if(!waking&&a===3&&state(c)==='sleep')continue
 wake(c)
 c.manual=clock+6
 if(waking)continue
 if(c.goal?.seat&&a===3)c.nap=false
 else c.goal=null
 c.action=['eat','play','love','sleep'][a]
 c.until=a===3?Infinity:clock+1.9
 decay(p)
 c.careTimers??=[0,0,0,0]
 const j=[0,1,1,2][a],xp=c.careTimers[a]>clock?0:p.v[j]===100&&a!==1?2:10
 if(a===0)p.v[0]=100
 if(xp){
 cared.push(p);c.careTimers[a]=clock+1.4
 p.v[j]=Math.min(100,p.v[j]+[30,28,12,45][a])
 if(a===1){p.v[2]=Math.max(0,p.v[2]-10)}
 data.money+=xp/2+(p.xp%100+xp>=100?30:0)
 p.xp+=xp;total+=xp;c.cool=clock+1.4
 }
 }
 if(studio.prefs.freedom===2&&!multi&&a===2)jealous(list[0])
 if(a===3&&!waking&&multi)snuggle(list,true)
 if(a===1)playBall(list)
 if(cared.length&&a!==3)catSound.play(a===2?'purr':'meow',cared[0])
 const affection=journal.record(a,cared)
 render();sleepLabel()
 const msg=waking?'Günaydın!':['Afiyet olsun!','Oyun zamanı!','Mırrr…','Tatlı rüyalar…'][a]
 speak(a===2&&journal.rank(pet())>=2?'İyi ki varsın!':msg)
 tip((multi?list.length+' kedi · ':'')+msg+(total?'  +'+total+' XP':'')+affection)
}
function social(list){
 if(!data.motion||dialog.open)return
 const free=list.filter(c=>!c.ride&&(!c.goal||c.manual<clock)&&!c.stair&&!c.goal?.destination&&!c.stretch&&!c.groom&&!c.snuggle&&!c.jump&&!c.on&&!c.goal?.seat&&!state(c)&&(c.manual||0)<clock&&!game?.team.includes(c))
 if(chase){
 const {leader,follower,end}=chase
 if(clock>end||solo||state(leader)||state(follower)){chase=null;return}
 if(!leader.goal||dist(leader,leader.goal)<.22){
 leader.goal=ground(leader.x+(leader.x>0?-1:1)*7,clamp(leader.z+Math.random()*6-3,0,front))
 }
 const d=dist(leader,follower)||1
 if(d>scale*1.42)follower.goal=ground(leader.x+(follower.x-leader.x)*scale/d,leader.z+(follower.z-leader.z)*scale/d)
 else follower.goal=null
 return
 }
 if(studio.prefs.freedom!==2)return
 if(!game&&clock>nextNap&&free.length&&!list.some(c=>c.on||c.jump||c.goal?.seat)){
 const c=free.find(o=>o.p.trait===2)||free.at(-1)
 c.nap=true
 travel(c,{x:seat.x,z:seat.z+1.3*seat.k+.71*scale,seat:true},9)
 nextNap=clock+39
 return
 }
 if(!game&&free.length>=2&&clock>nextChase){
 const [leader,follower]=free.sort((a,b)=>a.p.trait-b.p.trait)
 leader.goal=null
 chase={leader,follower,end:clock+6}
 nextChase=clock+30;nextGame=clock+14
 return
 }
 if(!game&&free.length>=2&&clock>nextGame){playBall(free.slice(-2));nextGame=clock+25}
}
let yaw=0,pitch=0,zoom=1
const focus=renderer&&new T.Vector3(0,1.17,0)
function cameraFrame(dt){
 const c=activeCat(),small=W/H<.9
 if(home>=8){houseCamera(c,dt);return}
 const center=solo?new T.Vector3(c.x*.97,1.2+c.y*.55,c.z*.94):multi?groupCenter(small):new T.Vector3(c.x,c.y+scale*1.05,c.z)
 if(multi&&zoom>.68){
  const far=cats3.some(o=>Math.abs(o.x-center.x)>(small?2.5:6)/zoom||Math.abs(o.z-center.z)>3.5/zoom)
  if(far)center.set(c.x,c.y+scale,c.z)
 }
 center.y+=stairHeight(c)+(c.rideHeight||0)*.55;focus.lerp(center,1-Math.exp(-dt*studio.follow))
 const angle=clamp((small?.58:.437)+pitch,.23,1.24)
 const r=(small?13.1:12.1)/(zoom*(solo?(small?.86:.84):1))
 camera.position.set(Math.sin(yaw)*Math.cos(angle)*r,Math.sin(angle)*r,Math.cos(yaw)*Math.cos(angle)*r).add(focus)
 camera.lookAt(focus);camera.updateMatrixWorld();overview()
}
function magnify(f){zoom=clamp(zoom*f,.27,2.55)}
function pointer(){
 $('out').onclick=()=>magnify(.83)
 $('in').onclick=()=>magnify(1.2)
 $('resetView').onclick=()=>{pitch=yaw=0;zoom=1;const c=activeCat();if(c){focus.set(c.x,1,c.z);if(multi)mode(false)}}
 world.onwheel=e=>{e.preventDefault();magnify(Math.exp(-e.deltaY*.0014))}
 const points=new Map()
 window.addEventListener("blur",()=>{drag=null;points.clear()})
 let spread=0
 const distance=()=>{const [a,b]=points.values();return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)}
 world.onpointerdown=e=>{
 world.setPointerCapture(e.pointerId);points.set(e.pointerId,e)
 if(points.size>1){spread=distance();drag=null;return}
 drag={...(studio.photo?{}:pick(e)),x:e.clientX,y:e.clientY,az:yaw,el:pitch}
 }
 world.onpointercancel=e=>{points.delete(e.pointerId);drag=null}
 world.onpointermove=e=>{
 if(points.has(e.pointerId))points.set(e.pointerId,e)
 if(points.size>1){
 const d=distance();magnify(d/Math.max(1,spread));spread=d;return
 }
 if(drag&&!drag.cat){
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y
 if(Math.hypot(dx,dy)>6||drag.orbit){
 drag.orbit=true
 yaw=clamp(drag.az-dx*.006*studio.speed,-1.24,1.24)
 pitch=clamp(drag.el+dy*.005*studio.speed,-.2,.65)
 }
 }else if(!studio.photo&&!drag&&e.pointerType==='mouse'){
 const hit=pick(e)
 world.style.cursor=hit.cat||hit.type==='floor'?'grab':'pointer'
 world.title=hit.cat?.p.name||hit.type?.name||({sofa:'Koltuğa çık',post:'Tırmala',ball:'Topla oyna',floor:'Dokunarak yürüt, sürükleyerek kamerayı döndür'})[hit.type]
 }
 }
 world.onpointerup=e=>{
 points.delete(e.pointerId)
 const d=drag;drag=null
 if(!activeCat()||studio.photo||!d||d.orbit||activeCat().stair)return
 const moved=Math.hypot(d.x-e.clientX,d.y-e.clientY)>9
 if(d.cat&&!moved){
 if(d.cat!==activeCat())select(d.cat.p.i)
 else if(!multi&&!state(d.cat))act(2)
 return
 }
 const dest=moved?pick(e):d
 if(!dest.point&&!dest.type?.action)return
 if(d.cat&&d.cat!==activeCat())select(d.cat.p.i)
 if(d.cat&&dest.cat&&d.cat!==dest.cat){startGroom(d.cat,dest.cat);return}
 order(d.cat?[d.cat]:commandCats(),dest.type||'floor',dest.point)
 }
}
