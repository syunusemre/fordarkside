let edge=10,spots=[],bulbs=[],fire=null
const ivory='#fff1c8',timber='#935134',berry='#be3042'
function pointOfInterest(node,name,action,x,z){
 const spot={node,name,action,x,z}
 spots.push(spot);node.userData.spot=spot
 return node
}
function groupCenter(small){
 const x=cats3.map(c=>c.x),z=cats3.map(c=>c.z)
 return new T.Vector3((Math.min(...x)+Math.max(...x))/2,small?1.48:1.17,(Math.min(...z)+Math.max(...z))/2)
}
function safeGround(x,z){
 x=clamp(x,-edge,edge);z=clamp(z,-3.35,front)
 if(z<-.75&&Math.abs(x-seat.x)<2.4*seat.k+.38)z=-.55
 if(z<-.75&&Math.abs(x-stake.x)<.88*stake.k+.36)z=-.38
 if(home>=8){x=Math.max(-5.15,x);if(Math.abs(x-2.4)<.7&&z<.3)z=.5}
 if(home>0&&home<8&&Math.abs(Math.abs(x)-8.65)<1.92&&z<-.28)z=-.22
 return paths.project({x,z})
}
function waypoint(c){
 const goal=c.goal
 if(c.on)return goal
 if(rides.length){
  if(!goal.route){
   paths.project(goal)
   goal.route=paths.route(c,goal)
  }
  while(goal.route.length&&dist(c,goal.route[0])<.1)goal.route.shift()
  return goal.route[0]||goal
 }
 if(goal.seat||goal.scratch||goal.climb)return goal
 // Approach back corners via the clear strip in front of the furniture.
 if(!goal.route){
 const route=[]
 if(home>=8&&(goal.x-2.4)*(c.x-2.4)<0)route.push({x:c.x,z:1.4},{x:goal.x,z:1.4})
 if(Math.abs(goal.x-c.x)>1.35){
 if(!route.length&&c.z<-.66)route.push({x:c.x,z:.22})
 if(!route.length&&goal.z<-.66)route.push({x:goal.x,z:.22})
 }
 goal.route=route
 }
 if(goal.route.length&&dist(c,goal.route[0])<.09)goal.route.shift()
 return goal.route[0]||goal
}
function visit(spot,list){
 game=null;chase=null;endGroom()
 const chosen=list.includes(activeCat())?activeCat():list[0]
 if(spot.action==="enter"){
 list=[chosen]
 for(const c of cats3)if(c!==chosen&&c.goal?.destination?.action==="enter")c.goal=null
 }
 for(const c of list){
 wake(c);c.manual=clock+22
 const offset=c===chosen?0:((list.indexOf(c)%3)-1)*scale*1.55
 travel(c,{x:spot.x+offset,z:spot.z+(c===chosen?0:1+Math.floor(list.indexOf(c)/3)*scale),destination:c===chosen?spot:null},20)
 }
 tip(spot.name)
}
function arrive(c,spot){
 if(spot.park){beginRide(c,spot);return}
 const key=spot.action
 if(key==='stairs'){startSpiral(c);return}
 if(key==='floorChange'||key==='enter'||key==='exit'){
 if(key==='enter'){if(c!==activeCat())return;data.returnPlace=home}
 const next=key==='floorChange'?(home===8?9:8):key==='enter'?8:(data.returnPlace??1)
 changePlace(next);tip(locations[next][0]);return
 }
 if(key==='house'||key==='bed'){
 if(key==='bed'){c.x=spot.node.position.x;c.z=spot.node.position.z+.3;c.bed=true;c.y=.91}
 c.action='sleep';c.until=Infinity;c.sleepCount=-1
 tip('Tatlı rüyalar…')
 }else if(key==='food'||key==='water'){
 c.action='eat';c.until=clock+3
 decay(c.p);if(key==='food')c.p.v[0]=100;render()
 tip(key==='food'?'Afiyet olsun!':'Su molası')
 }else if(key==='fire'){
 fire.visible=!fire.visible;tip(fire.visible?'Şömine yanıyor':'Şömine söndü')
 }else if(key==='lamp'){
 spot.light.visible=!spot.light.visible;tip(spot.light.visible?'Işık açıldı':'Işık kapandı')
 }else if(key==='toy'){
 playBall([c])
 }else if(key==='tree'){
 for(const m of bulbs)m.visible=!m.visible
 tip('Ağaç ışıkları değişti')
 }else if(key==='gift'){
 const today=new Date().toDateString()
 if(data.giftDay!==today){data.giftDay=today;data.money+=50;render();tip('Yılbaşı hediyen · +50 altın')}
 else tip('Bugünkü hediyeni aldın. Yarın tekrar uğra!')
 }else if(key==='window'){c.angle=Math.PI;c.action='sit';c.until=clock+8;c.watching=c.until;tip('Kuşları izliyorum…')}else if(key==='read'){
 c.action='sit';c.until=clock+7;tip('Kitap köşesinde dinlenme zamanı')
 }
}
function hut(x,z,big){
 const g=group(room,x,0,z),w=big?3.6:2.52,h=big?3.48:1.76
 pointOfInterest(g,big?'İki katlı eve gir':'Kulübede uyu',big?'enter':'house',x,z+(big?2.05:1.28))
 block(g,big?'#e8ac70':'#68afa5',0,h/2,0,w,h,2,.095)
 block(g,timber,0,.81,1.025,1.42,1.65,.08,.04)
 block(g,big?'#865035':'#472f36',0,.74,1.095,1.22,1.55,.09,.04)
 if(big){
 oval(g,ivory,.41,.7,1.18,.083)
 block(g,ivory,0,1.92,1.06,w+.16,.13,.21)
 for(const s of [-1,1]){
 block(g,ivory,s*.89,2.65,1.06,.95,1.1,.11)
 block(g,'#ffbf54',s*.89,2.65,1.13,.78,.96,.06)
 block(g,timber,s*.89,2.65,1.18,.064,1,.05)
 block(g,timber,s*.89,2.65,1.18,.8,.065,.05)
 }
 }else oval(g,'#f9baa0',0,.16,1.23,1.16,.18,.89)
 for(let j=0;j<14;j++)block(g,big?'#efab74':'#68afa5',0,h+j*w*.019,0,w*(1-j/14),w*.025,2)
 for(const s of [-1,1]){
 block(g,big?berry:'#ef9753',s*w*.26,h+w*.134,0,w*.65,.19,2.51,.072).rotation.z=-s*.49
 }
 shadow(g,0,.015,0,w,.98)
}
function festival(){
 const g=group(room,-half*.39,0,-3.72)
 pointOfInterest(g,'Yılbaşı ağacı · Işıklar','tree',g.position.x,-.4)
 disc(g,timber,0,.62,0,.28,1.24)
 for(let j=0;j<4;j++)oval(g,j%2?'#13604e':'#23765a',0,1.61+j*.76,0,1.89-j*.34,2.39,1.89-j*.34,shape('pine',()=>new T.ConeGeometry(1,1,24)))
 for(let j=0;j<65;j++){
 const a=j*2.39,y=.72+j*.061,r=2.06-y*.365
 const b=oval(g,shape('bulb'+j%4,()=>new T.MeshBasicMaterial({color:['#ffe983','#ff4457','#9af6ff','#fff4dd'][j%4]})),Math.cos(a)*r,y,Math.sin(a)*r,.091)
 bulbs.push(b)
 }
 for(let j=0;j<5;j++){
 const a=j*Math.PI*.4
 oval(g,'#ffca2b',Math.sin(a)*.17,5.08+Math.cos(a)*.17,0,.136,.307,.104).rotation.z=-a
 }
 const gift=group(room,0,0,-1.66)
 pointOfInterest(gift,'Günlük hediyeyi aç','gift',0,-.37)
 block(gift,berry,0,.41,0,.96,.82,.89,.048)
 block(gift,ivory,0,.42,0,.156,.84,.91)
 block(gift,ivory,0,.48,0,.97,.118,.906)
 for(const s of [-1,1])oval(gift,ivory,s*.16,.91,0,.212,.094,.112).rotation.z=s*.43
}
function buildExplore(){

 if(home===0){
 const door=group(room,-9,0,-4.86)
 pointOfInterest(door,'İki katlı eve gir','enter',-9,-3)
 block(door,timber,0,1.63,0,2.15,3.3,.29)
 block(door,'#649989',0,1.52,.17,1.89,3.07,.12)
 oval(door,'#ffcc53',.66,1.53,.29,.104)
 return
 }
 if(home>=8)return
 if(home<8){
 hut(10-1.41,-2.24,true)
 hut(-10+1.12,-1.84,false)
 }
 if(home===7)festival()
 const water=group(room,10-1.17,0,3.36)
 pointOfInterest(water,'Su iç','water',water.position.x-.81,3.36)
 disc(water,'#68b3bf',0,.16,0,.58,.32);disc(water,'#a2e2ff',0,.33,0,.5,.037)
 const toy=group(room,-10+1.55,0,3.47)
 pointOfInterest(toy,'Oyun köşesi','toy',toy.position.x+.75,3.47)
 for(let j=0;j<4;j++)disc(toy,['#dd7860','#f6c659','#71b6b0','#9275ce'][j],0,.132+j*.226,0,.64-j*.095,.219)
 oval(toy,berry,0,1.08,0,.17)
}
function festiveMotion(){
 if(!data.motion)return
 bulbs.forEach((b,j)=>b.scale.setScalar(.084+.032*Math.sin(clock*2+j)))
 if(home===8&&fire)fire.scale.y=.96+.065*Math.sin(clock*12)
}
$('explore').innerHTML=svg('<path fill="#82c7aa" d="M5 15L23 6L42 15L59 6V49L42 58L23 49L5 58Z"/><path d="M23 6V49M42 15V58"/><path fill="#ff755f" d="M32 43Q4 13 32 9Q60 13 32 43Z"/><circle cx="32" cy="22" r="5" fill="white"/>')+'Keşfet'
$('explore').onclick=()=>{
 const options=[...rides,...spots.filter(s=>!s.park),{name:'Koltuğa çık',type:'sofa'},{name:'Tırmalama direği',type:'post'},{name:'Merkeze dön',type:'floor'}]
 openPanel('Keşfet','<p>'+locations[home][0]+'</p><div id="map" aria-label="Haritada gitmek istediğin yere dokun"></div><p>Haritaya dokunarak yürü veya aşağıdan bir etkinlik seç.</p><div class="destinations">'+options.map(o=>'<button>'+o.name+'</button>').join('')+'</div>')
 const map=$('map')
 function dot(o,title,kind){
 const dot=document.createElement('span')
 dot.textContent=title;dot.className=kind
 dot.style.left=(50+45*o.x/edge)+'%';dot.style.top=(10+79*(o.z+3.35)/(front+3.35))+'%'
 map.append(dot);return dot
 }
 for(const obj of spots){
 if(!obj.park&&home>0&&home<8)continue
 const pin=dot(obj,obj.name.split(' · ')[0].replace('İki katlı eve gir','Ev').replace('Kulübede uyu','Kulübe').replace('Dışarı çık','Çıkış').replace('Kitaplıkta dinlen','Kitaplık').replace('Şömineyi aç veya kapat','Şömine').replace('Lambayı aç veya kapat','Lamba').replace('Günlük hediyeyi aç','Hediye'),'pin')
 if(obj.park){pin.textContent=({special:'★',slide:'↘',swing:'↔',run:'➜',bounce:'↑',spin:'⟳',catch:'✦'})[obj.action];pin.classList.add('ridePin');pin.title=obj.name}
 const anchors={tree:[29,16],gift:[50,35],window:[73,12],lamp:[64,31],read:[25,14],fire:[25,14],exit:[49,14],stairs:[13,52],food:[88,38],bed:[88,38]}
 if(anchors[obj.action]){
 const [left,top]=anchors[obj.action];pin.style.left=left+'%';pin.style.top=top+'%'
 }
 pin.onclick=e=>{e.stopPropagation();dialog.close();visit(obj,commandCats())}
 }
 for(const cat of visibleCats()){
  const pin=dot(cat,'',cat===activeCat()?'dot selected':'dot')
  pin.title=cat.p.name;pin.style.pointerEvents='auto'
  pin.onclick=e=>{e.stopPropagation();select(cat.p.i);mode(false,solo);zoom=1;pitch=yaw=0}
 }
 map.onclick=e=>{
 const r=map.getBoundingClientRect()
 const pt={x:((e.clientX-r.left)/r.width-.5)*edge/.9*2,z:((e.clientY-r.top)/r.height-.1)*(front+3.35)/.79-3.35}
 dialog.close();order(commandCats(),'floor',pt)
 }
 panel.querySelectorAll('.destinations button').forEach((b,j)=>b.onclick=()=>{
 const target=options[j]
 dialog.close();order(commandCats(),target.type||target,{x:0,z:1.24})
 })
}

