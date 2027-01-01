const furniture=[
 ['Kadife puf',25,'#e87d92'],['Ahşap sehpa',35,'#aa6547'],['Salon bitkisi',20,'#5ea75a'],['Okuma lambası',35,'#ffba48'],['Kitaplık',60,'#a86542'],['Örgü halı',45,'#619fba'],['Kedi yatağı',50,'#a07ed6'],['İkili kanepe',90,'#339b95']
]
data.decor??=[]
let furnishings=[]
function loadDecor(){
 furnishings=[]
 for(const item of data.decor){
 if(item.place!==home)continue
 const g=group(room,home>=8?clamp(item.x,-5,8.6):item.x,.015,home>=8?clamp(item.z,-3,3.3):item.z),color=furniture[item.id][2]
 g.rotation.y=item.turn*Math.PI/2
 furnishings.push(g)
 const box=(x,y,z,w,h,d,r=.05,col=color)=>block(g,col,x,y,z,w,h,d,r)
 if(item.id===0){
 disc(g,color,0,.35,0,.82,.65);oval(g,color,0,.67,0,.825,.15,.825)
 hoop(g,ivory,0,.61,0,.81,.026)
 }else if(item.id===1){
 box(0,.81,0,2,.15,1.2)
 for(const x of [-.81,.81])for(const z of [-.42,.42])box(x,.4,z,.12,.8,.12)
 plant(group(g,0,.88,0),0,0,.3)
 }else if(item.id===2)plant(g,0,0,1.32)
 else if(item.id===3){
 disc(g,timber,0,.06,0,.45,.12);disc(g,timber,0,1.26,0,.054,2.5)
 disc(g,color,0,2.49,0,.6,.75)
 const light=new T.PointLight(0xffc175,5,4);light.position.y=2;g.add(light)
 }else if(item.id===4){
 box(0,1.3,0,2.21,2.6,.43)
 for(let i=0;i<32;i++)box(i%8*.247-.86,.37+Math.floor(i/8)*.62,.28,.209,.49,.32,.02,['#edbf6b','#456099','#b95546','#bddeaa','#548c90'][i%5])
 }else if(item.id===5){
 disc(g,color,0,.034,0,2.2,.046,1.39)
 disc(g,ivory,0,.059,0,2.06,.01,1.25)
 disc(g,color,0,.069,0,1.97,.012,1.18)
 }else if(item.id===6){
 disc(g,color,0,.09,0,1.2,.18);hoop(g,color,0,.26,0,1.05,.19)
 oval(g,ivory,0,.16,0,.96,.105,.96)
 }else{
 box(0,.48,0,3,.81,1.65,.21);box(0,1.24,-.66,3,1.54,.42,.2)
 for(const x of [-1.38,1.38])box(x,.91,0,.36,.73,1.67,.17)
 }
 shadow(g,0,.008,0,1.85,1.1)
 g.traverse(m=>{if(m.isMesh&&!m.material.transparent)m.castShadow=m.receiveShadow=true})
 }
}
function decorPanel(id=0){
 if(![0,8,9].includes(home)){
 openPanel('Ev dekorasyonu','<p>Mobilyalarını salonda veya evin iki katında düzenleyebilirsin.</p><button class="primary">Salona git</button>')
 panel.querySelector('button').onclick=()=>{
   changePlace(0)
   layout()
   decorPanel()
 }
 return
 }
 const item=data.decor.find(o=>o.id===id)
 const [name,cost]=furniture[id]
 openPanel('Ev dekorasyonu','<p>'+locations[home][0]+' · '+data.money+' altın</p><div id="plan"></div><p id="planNote"></p><div id="decoButtons"></div><div class="destinations" id="catalog">'+furniture.map(([n,v,color],j)=>'<button style="border-top:7px solid '+color+'" aria-pressed="'+(id===j)+'">'+n+'<small>'+(data.decor.some(o=>o.id===j)?'Dolabımda':v+' altın')+'</small></button>').join('')+'</div>')
 const plan=$('plan')
 if(home===0){
   const back=document.createElement('button')
   back.className='primary'
   back.textContent=data.salonFrom?'← Geri dön · '+locations[data.salonFrom][0]:'← Mekânlara dön'
   back.onclick=leaveSalon
   plan.before(back)
 }
 for(const o of data.decor.filter(o=>o.place===home)){
 const b=document.createElement('button')
 b.style.cssText='left:'+(home>=8?5+(clamp(o.x,-5,8.6)+5)/13.6*90:50+o.x/38*100)+'%;top:'+(home>=8?5+(clamp(o.z,-3,3.3)+3)/6.3*90:(o.z+3.35)/14.35*100)+'%;background:'+furniture[o.id][2]+';transform:translate(-50%,-50%) rotate('+o.turn*90+'deg)'
 b.textContent=o.id+1;b.title=furniture[o.id][0]
 b.onclick=e=>{e.stopPropagation();decorPanel(o.id)}
 plan.append(b)
 }
 $('planNote').textContent=item?name+' · Taşımak için planda boş bir yere dokun.':name+' · İlk yerleşim için satın al.'
 function commit(){
 for(const g of furnishings)room.remove(g)
 loadDecor();save();render();decorPanel(id)
 }
 function button(label,fn,disabled=false){
 const b=document.createElement('button');b.textContent=label;b.disabled=disabled;b.onclick=fn;$('decoButtons').append(b)
 }
 if(!item)button('Satın al · '+cost+' altın',()=>{
 if(data.money<cost||data.decor.some(o=>o.id===id))return
 data.money-=cost;data.decor.push({id,place:home,x:(id%4-1.5)*2.8,z:home>=8?(id<4?1:3):id<4?4.2:7.3,turn:0});commit()
 },data.money<cost)
 else{
 plan.onclick=e=>{
 const r=plan.getBoundingClientRect()
 item.x=home>=8?clamp(((e.clientX-r.left)/r.width-.05)*13.6/.9-5,-5,8.6):clamp(((e.clientX-r.left)/r.width-.5)*38,-17,17)
 item.z=home>=8?clamp(((e.clientY-r.top)/r.height-.05)*6.3/.9-3,-3,3.3):clamp((e.clientY-r.top)/r.height*14.35-3.35,-2.5,10)
 item.place=home;commit()
 }
 if(item.place===home){
 button('Döndür',()=>{item.turn=(item.turn+1)%4;commit()})
 button('Depoya kaldır',()=>{item.place=-1;commit()})
 button('Yerinde gör',()=>{dialog.close();order([activeCat()],'floor',{x:item.x,z:item.z+1.55})})
 }
 }
 $('catalog').querySelectorAll('button').forEach((b,j)=>b.onclick=()=>decorPanel(j))
}
$('decorate').onclick=()=>decorPanel()
$('decorate').hidden=!renderer

