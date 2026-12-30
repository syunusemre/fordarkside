let front=15,rides=[]
const themes=[
 ['Ev','Minder','Tünel','#ce7357','#ffcf7b'],
 ['Bahçe','Çiçek','Kelebek','#df695b','#f7bf37'],
 ['Kumsal','Kum','Dalga','#139aaf','#ffd058'],
 ['Göl','Kütük','Yaprak','#97643d','#63af94'],
 ['Kar','Buz','Kartopu','#458dc4','#e7f9ff'],
 ['Teras','Neon','Ay','#7657d6','#49e8ee'],
 ['Sakura','Taç yaprak','Bahar','#ed81ae','#ffe7b3'],
 ['Yılbaşı','Kızak','Hediye','#be3042','#41ae76'],
 ['Salon','Ahşap','Kumaş','#a26a48','#f4b157'],
 ['Üst kat','Yastık','Bulut','#9a73d1','#efbbda']]
function park(){
 rides=[]
 if(home===0||home>=8){edge=home===0?17:9;front=home===0?6:3.7;return}
 const outside=home>0&&home<8
 edge=outside?38:19
 front=outside?14:11
 const [name,a,b,primary,trim]=themes[home]
 const floor=['#edb072','#97ce68','#f7cf8d','#9cba75','#edf6ff','#986c61','#a9c875','#edf6ff','#eca678','#dd9669'][home]
 themeZone();const base=block(room,floor,0,-.116,5,edge*2+4,.2,21)
 for(let x=-edge;x<=edge;x+=2){
 for(const z of [front+1,-4.8]){
 if(z<0&&Math.abs(x)<10)continue
 disc(room,primary,x,.32,z,.075,.64)
 oval(room,trim,x,.67,z,.097)
 }
 if(Math.abs(x)>11&&outside){
 const size=.7+Math.abs(Math.sin(x*13))*.85
 oval(room,home===4||home===7?'#c1dce8':home===6?'#eeaacb':'#559665',x,.24,-4.6,size,size*.74,.8)
 }
 }
 for(const x of [-edge-1,edge+1])block(room,trim,x,.2,5,.17,.44,20)
 block(room,primary,0,.29,front+1,edge*2,.13,.12)
 function station(x,z,kind,label){
 const g=group(room,x,0,z)
 pointOfInterest(g,label,kind,x+(kind==='slide'?-3:0),z+(kind==='swing'?1.4:0))
 const s=g.userData.spot
 s.park=true;rides.push(s)
 shadow(g,0,.036,0,kind==='slide'?4:2.5,2)
 if(kind==='slide'){
 for(let j=0;j<6;j++)block(g,trim,-2.95+.34*j,.2*(j+1),0,.36,.4*(j+1),1.47,.052)
 block(g,primary,-.87,2.31,0,1.15,.19,1.6,.067)
 for(const k of [-1,1]){
 disc(g,primary,-1.25,1.55,k*.74,.087,3.1)
 oval(g,trim,-1.25,3.13,k*.74,.147)
 }
 for(let j=0;j<22;j++){
 const t=(j+.5)/22,y=slideY(t)
 const angle=-Math.atan(Math.PI*1.15*Math.sin(t*Math.PI)/3.95)
 block(g,trim,-.35+t*3.95,y-.086,0,.285,.17,1.48,.035).rotation.z=angle
 for(const k of [-1,1])block(g,primary,-.35+t*3.95,y+.086,k*.742,.29,.29,.105,.039).rotation.z=angle
 }
 }else if(kind==='swing'){
 for(const k of [-1,1])for(const l of [-1,1])block(g,primary,k*1.47,1.93,l*.74,.145,4.16,.16,.05).rotation.x=-l*.38
 block(g,trim,0,3.86,0,3.62,.21,.25,.087)
 s.arm=group(g,0,3.83,0)
 for(const k of [-1,1])disc(s.arm,timber,k*.92,-1.53,0,.038,3.08)
 block(s.arm,primary,0,-3.15,0,2.11,.21,1.65,.1)
 block(s.arm,trim,0,-2.83,-.727,2,.65,.17,.08)
 }else if(kind==='bounce'){
 disc(g,primary,0,.23,0,1.69,.46)
 disc(g,'#35405e',0,.475,0,1.49,.07)
 hoop(g,trim,0,.5,0,1.54,.079)
 }else if(kind==='spin'){
 s.arm=group(g)
 disc(s.arm,primary,0,.18,0,2,.36)
 disc(s.arm,trim,0,1.25,0,.11,2.45)
 for(let j=0;j<8;j++)block(s.arm,trim,0,.37,0,3.86,.02,.065).rotation.y=j*Math.PI/8
 oval(s.arm,trim,0,2.47,0,.31)
 }else if(kind==='run'){
 for(let j=-2;j<=2;j++){
 const gate=hoop(g,j%2?primary:trim,j*1.65,1.16,0,1.26,.084)
 gate.rotation.set(0,Math.PI/2,0)
 }
 s.x=x-4.5
 }else{
 s.arm=group(g)
 disc(g,trim,0,.056,0,1.9,.12)
 for(let j=0;j<6;j++){
 const t=j*Math.PI/3
 const petal=oval(s.arm,primary,1.38*Math.sin(t),.23,1.38*Math.cos(t),.27,.18,.39)
 petal.rotation.y=t
 }
 oval(s.arm,trim,0,.45,0,.39)
 s.x=x+1.17
 }
 return g
 }
 station(-12,5,'slide',a+' kaydırağı')
 station(12,5,'swing',b+' salıncağı')
 station(-5,front-2,'bounce',a+' trambolini')
 station(5,front-2,'spin',b+' dönencesi')
 if(outside){
 for(const sign of [-1,1]){
 station(21*sign,1,sign<0?'run':'catch',sign<0?a+' parkuru':b+' avı')
 station(31*sign,9,sign<0?'swing':'slide',sign<0?'Batı salıncağı':'Doğu kaydırağı')
 station(32*sign,0,sign<0?'spin':'bounce',sign<0?'Orman dönencesi':'Ufuk trambolini')
 station(19*sign,11,sign<0?'catch':'run',sign<0?b+' takibi':a+' tüneli')
 for(let j=0;j<15;j++){
 const x=sign*(14+j*1.56),z=-3.74
 if(home===2){
 disc(room,timber,x,1,z,.055,2)
 oval(room,j%2?trim:primary,x,2,z,.91,.31,.95)
 }else if(home===5){
 block(room,'#343958',x,1.25,z,.19,2.5,.19)
 oval(room,gloss(trim),x,2.53,z,.24)
 }else if(home===4||home===7){
 for(let k=0;k<3;k++)oval(room,'#e2f5ff',x,.53+k*.69,z,.56-.09*k)
 oval(room,'#fe8f24',x,1.9,z+.38,.076,.076,.159)
 }else{
 disc(room,timber,x,1.25,z,.13,2.5)
 oval(room,home===6?'#ffb7d1':home===3?'#418368':'#73aa47',x,2.58,z,.99,home===3?1.82:.97,1)
 }
 }
 }
 }
}
function slideY(t){return .1+1.15*(1+Math.cos(t*Math.PI))}
function stopRide(c){
 if(c.ride){
 const s=c.ride.spot
 if(s.arm)s.arm.rotation.set(0,0,0)
 if(s.special)resetZone(s)
 s.rider=null;c.ride=null;c.rideHeight=0;c.action='';c.until=0
 }
}
function beginRide(c,s){
 if(s.rider&&s.rider!==c){tip('Sıra diğer kedide.');return}
 s.rider=c;c.ride={spot:s,start:clock}
 c.manual=c.wait=clock+13
}
function rideFrame(c){
 if(!c.ride)return
 const {spot:s,start}=c.ride,t=clock-start
 const {x,z}=s.node.position
 let h=0,end=6
 const k=s.action
 c.x=x;c.z=z;c.angle=0
 if(s.special){h=zoneMotion(c,s,t);end=8}
 else if(k==='slide'){
 const f=clamp((t-2.3)/2.25,0,1),v=f*f*(2-f)
 c.angle=Math.PI/2
 if(t<2.3){
 c.x=x-3.1+2.75*t/2.3;h=Math.min(2.4,Math.ceil(t*3.6)*.4)
 c.step=t*9
 }else{
 c.x=x-.35+3.95*v;h=slideY(v)
 }
 end=4.7
 }else if(k==='swing'){
 const a=.79*Math.sin(t*1.82)*Math.min(1,t,8-t)
 s.arm.rotation.x=a
 c.z=z-3.04*Math.sin(a);h=3.83-3.04*Math.cos(a);end=8
 }else if(k==='bounce')h=.51+2.2*Math.abs(Math.sin(t*Math.PI))**1.35
 else if(k==='run'){
 c.x=x-4.5+9*t/5;c.angle=Math.PI/2;c.step=t*11;end=5
 }else{
 const a=t*(k==='spin'?1.65:2.4)
 s.arm.rotation.y=a
 c.x=x+1.18*Math.cos(a);c.z=z-1.18*Math.sin(a)
 c.angle=a+Math.PI;h=k==='spin'?.39:.13+.38*Math.abs(Math.sin(t*5))
 c.step=t*10
 }
 c.rideHeight=h
 if(t>=end){
 stopRide(c);c.wait=clock+4
 if(s.special||k==='swing'||k==='spin'||k==='bounce')c.z=z+2.05
 c.p.v[1]=Math.min(100,c.p.v[1]+12);c.p.xp+=5;data.money+=3;render();tip('Harika! +5 XP · +3 altın')
 }
}
function roam(c){
 const trait=c.p.trait
 if(trait===0&&Math.random()<.42&&rides.length){
 const s=rides.filter(s=>!s.rider).sort((a,b)=>dist(c,a)-dist(c,b))[0]
 if(s){travel(c,{x:s.x,z:s.z,destination:s});return}
 }
 if(trait===2&&Math.random()<.64){c.action='sleep';c.until=clock+18;return}
 const x=trait===3?(c.x>0?1:-1)*edge*.85:clamp(c.x+(Math.random()-.5)*24,-edge,edge)
 travel(c,ground(x,Math.random()*(front+3)-3),4+Math.random()*5)
}

function themeZone(){
 const names=['Tüy avı','Kelebek kovala','Sörf yap','Sal gezisi','Buz pateni','Yıldız yakala','Çiçek yağmuru','Kızak yarışı','Tüy avı','Yıldız yakala']
 const z=home===0||home>=8?7.3:9
 const g=group(room,0,0,z)
 pointOfInterest(g,names[home],'special',0,z)
 const s=g.userData.spot
 s.special=s.park=true;s.pieces=[];rides.push(s)
 s.prop=group(g)
 if([2,3,4,7].includes(home)){
 disc(g,home===7?'#c7e1f6':home===4?'#91daea':'#269fc8',0,.044,0,3.91,.087,2.38)
 for(let j=0;j<16;j++){
 const a=j*Math.PI/8
 oval(g,'#e6faff',3.74*Math.cos(a),.102,2.2*Math.sin(a),.29,.04,.13)
 }
 if(home===2){
 oval(s.prop,'#ff783e',0,.185,0,.83,.13,1.74)
 oval(s.prop,ivory,0,.296,0,.16,.02,1.39)
 }else if(home===3){
 for(let j=-2;j<=2;j++)oval(s.prop,j%2?timber:'#d09053',j*.4,.194,0,.221,.174,1.51)
 }else if(home===7){
 block(s.prop,berry,0,.45,0,1.42,.18,2.21,.075)
 for(const k of [-1,1])block(s.prop,'#e6b74c',k*.59,.24,0,.111,.34,2.34,.05)
 }else hoop(g,ivory,0,.105,0,1.8,.027)
 }else{
 disc(g,themes[home][3],0,.027,0,2.91,.054,2.08)
 for(let j=0;j<12;j++){
 const a=j*Math.PI/6
 const m=group(g,2.23*Math.sin(a),.19,1.65*Math.cos(a))
 s.pieces.push(m)
 if(home===1){
 for(const k of [-1,1])oval(m,j%2?'#8e58bb':'#ffad28',k*.141,0,0,.16,.038,.224).rotation.z=k*.44
 oval(m,timber,0,0,0,.028,.038,.192)
 }else if(home===6){
 for(let k=0;k<5;k++)oval(m,'#ffe1ed',.095*Math.sin(k*1.257),0,.095*Math.cos(k*1.257),.095,.04,.1)
 oval(m,'#f8b83c',0,.037,0,.06)
 }else if(home===5||home===9){
 for(let k=0;k<5;k++)oval(m,'#ffdc64',.1*Math.sin(k*1.257),.1*Math.cos(k*1.257),0,.061,.141,.05).rotation.z=-k*1.257
 }else oval(m,j%2?'#7cadbe':'#f8cc41',0,.14,0,.082,.34,.09).rotation.z=.48
 }
 }
}
function resetZone(s){
 s.prop.position.set(0,0,0);s.prop.rotation.set(0,0,0)
 for(const m of s.pieces){m.position.y=.19;m.visible=true}
}
function zoneMotion(c,s,t){
 const a=t*Math.PI*.5,v=s.prop
 const x=Math.sin(a)*2,z=Math.sin(2*a)*.94
 c.x=x;c.z+=z;c.angle=Math.atan2(Math.cos(a),Math.cos(2*a))
 if(home===6){
 c.x=0;c.z=s.node.position.z;c.angle=.17*Math.sin(a)
 s.pieces.forEach((m,j)=>{m.position.y=4-(t*1.77+j*.71)%4})
 return .06
 }
 if(s.pieces.length){
 s.pieces.forEach((m,j)=>{m.position.y=.62+.41*Math.sin(a*3+j);m.rotation.y=a+j})
 c.step=t*11
 return .07+Math.pow(Math.max(0,Math.sin(a*4)),3)*.79
 }
 v.position.set(x,home===2?.135+.119*Math.sin(4*a):0,z)
 v.rotation.y=c.angle
 if(home===2)v.rotation.z=.11*Math.cos(a*4)
 return ({2:.31,3:.37,4:.1,7:.54})[home]+v.position.y
}
