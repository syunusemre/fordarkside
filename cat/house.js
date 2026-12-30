const storey=5.05, stairX=-7.54, stairZ=.38, treadCount=24
let landing=null,loft,stairs,lower,roof
function stairHeight(c){
 return c.stair?(c.stair.f-(home===9?1:0))*storey:0
}
function startSpiral(c){
 c.stair={time:clock,f:home===9?1:0}
 c.manual=clock+12
}
function advanceSpiral(c){
 const u=data.motion?clamp((clock-c.stair.time)/6,0,1):1
 const t=home===9?1-u:u,a=t*2*Math.PI
 c.stair.f=t
 c.x=stairX+1.67*Math.cos(a);c.z=stairZ+1.67*Math.sin(a)
 c.angle=-a+(home===9?Math.PI:0)
 c.speed=2.36;c.step=u*16*Math.PI
 if(u===1){
 landing=c.p.i
 c.stair=null
 changePlace(home===8?9:8)
 tip(locations[data.place][0])
 }
}
function houseCamera(c,dt){
 const aspect=W/H,wide=aspect>1.12,up=home===9
 const f=clamp((zoom-1)*1.7,0,1)
 const mid=(up?-1:1)*storey/2+2.65
 const target=new T.Vector3(c.x*(wide?f:.92),mid*(1-f)+(1.42+stairHeight(c))*f,0)
 if(c.stair)target.set(-4.8,mid,0)
 focus.lerp(target,1-Math.exp(-dt*studio.follow))
 const angle=clamp(.17+pitch,.08,.44),az=clamp(yaw,-.6,.6)
 const r=(wide?Math.max(25.8,37/aspect):19)/clamp(zoom,.68,1.94)
 camera.position.set(Math.sin(az)*r,Math.sin(angle)*r,Math.cos(az)*r).add(focus)
 camera.lookAt(focus);camera.updateMatrixWorld()
 loft.visible=roof.visible=Boolean(up||c.stair||zoom<1.39)
}
function spiral(){
 const g=group(room,stairX,home===9?-storey:0,stairZ)
 stairs=g
 pointOfInterest(g,home===9?'Döner merdiven · Aşağı in':'Döner merdiven · Yukarı çık','stairs',stairX+1.67,stairZ)
 disc(g,'#664338',0,3.05,0,.18,6.1)
 oval(g,'#edb346',0,6.13,0,.245)
 for(let i=0;i<treadCount;i++){
 const a=(i+.5)*Math.PI*2/treadCount,h=storey*(i+1)/treadCount
 const seg=group(g,0,0,0);seg.rotation.y=-a
 for(let j=0;j<4;j++){
 const x=.41+j*.55
 block(seg,j===3?'#d89760':'#b57347',x,h-.088,0,.566,.174,(x+.25)*.263,.022)
 }
 if(i>1&&i<21){
 disc(seg,'#684530',2.38,h+.53,0,.044,1.1)
 const bar=block(seg,'#754228',2.38,h+1.08,0,.144,.138,.72,.056)
 bar.rotation.x=-.32
 }
 }
 for(const h of [0,storey])block(g,'#c38b5e',1.93,h-.102,0,1.43,.2,1.33,.055)
}
function windowBay(f,x,y,curtain){
 const g=group(f,x,y,-4.08)
 block(g,'#ffedc7',0,0,0,3.12,2.81,.16,.075)
 block(g,'#91d6e7',0,.02,.1,2.83,2.56,.08)
 for(let j=-2;j<=2;j++)oval(g,j%2?'#79ab67':'#9ccb69',j*.528,-.91,.16,.39,.4,.04)
 block(g,ivory,0,0,.23,.088,2.59,.12)
 block(g,ivory,0,0,.23,2.91,.097,.12)
 block(g,'#ac6b48',0,1.55,.28,3.83,.095,.099)
 block(g,ivory,0,-1.46,.24,3.55,.14,.58,.04)
 for(const s of [-1,1])for(let j=0;j<3;j++){
 oval(g,curtain,s*(1.34+j*.163),.05,.33,.156,1.53,.173)
 }
}
function interior(){
 const up=home===9
 lower=group(room,0,up?-storey:0,0)
 loft=group(room,0,up?0:storey,0)
 roof=group(loft,0,4.97,0)
 scene3.background=new T.Color('#f8d7b2')
 const active=(f,g,title,key,x,z)=>{if(f===(up?loft:lower))pointOfInterest(g,title,key,x,z)}
 for(const f of [lower,loft]){
 const high=f===loft,wall=high?'#a6b6cc':'#f2ca98',drape=high?'#8973af':'#cb755f'
 for(let j=0;j<17;j++)surface(block(f,j%2?'#d79b6e':'#dea676',high?2:0,-.16,-4.03+j*.51,high?16.1:20.3,.31,.506),'wood')
 block(f,'#77452f',high?2:0,-.22,4.37,high?16.26:20.5,.38,.19)
 block(f,wall,0,2.44,-4.36,20.4,4.98,.33)
 block(f,high?'#c4adcf':'#a5bcab',6.25,2.44,-4.17,7.5,4.98,.14)
 for(const y of [.19,4.79])block(f,ivory,0,y,-4.01,20.28,.26,.28)
 for(const side of [-1,1]){
 block(f,wall,side*10.13,2.47,-.04,.26,4.99,8.68)
 block(f,'#855137',side*10.13,2.47,4.25,.3,5,.27)
 }
 block(f,'#fff0cf',2.38,2.4,-2.31,.27,4.97,3.97)
 block(f,'#955537',2.38,2.4,-.3,.31,4.99,.26)
 block(f,'#8e5538',2.38,4.59,1.9,.29,.56,4.83)
 windowBay(f,-7.49,2.57,drape)
 windowBay(f,-1.27,2.72,drape)
 windowBay(f,6.46,2.67,drape)
 const rug=group(f,-1.56,.022,.76)
 disc(rug,high?'#876bac':'#bf6954',0,0,0,3.6,.037,2.41)
 disc(rug,ivory,0,.022,0,3.46,.021,2.27)
 disc(rug,high?'#b79bd4':'#e89c75',0,.039,0,3.34,.017,2.16)
 plant(f,1.43,-3.16,.94)
 const light=group(f,8.98,0,-2.92)
 disc(light,timber,0,1.35,0,.068,2.7)
 disc(light,timber,0,.083,0,.49,.163)
 disc(light,'#ffcd7c',0,2.72,0,.61,.86)
 active(f,light,'Lamba · Aç veya kapat','lamp',8.75,-1.51)
 if(light.userData.spot){
 const lamp=new T.PointLight(0xffad5f,8,5);lamp.position.y=2.65;light.add(lamp);light.userData.spot.light=lamp
 }
 if(high){
 for(let j=0;j<9;j++)disc(f,timber,-6.06,.51,-.58-j*.426,.041,1.02)
 for(let j=0;j<8;j++)disc(f,timber,-6.06,.51,1.32+j*.425,.041,1.02)
 for(const z of [-2.28,2.82])block(f,timber,-6.06,1.06,z,.13,.14,3.45)
 }
 }
 spiral()
 const entry=group(lower,-4.51,0,-4.03)
 active(lower,entry,'Dışarı çık','exit',-4.51,-2.86)
 block(entry,timber,0,1.61,0,1.93,3.22,.22)
 block(entry,'#527d78',0,1.52,.14,1.68,3.03,.12)
 for(const y of [.84,2.26])block(entry,'#749b8e',0,y,.22,1.28,1.12,.08,.038)
 oval(entry,'#ffcc53',.62,1.47,.32,.09)
 const kitchen=group(lower,6.3,0,-3.02)
 active(lower,kitchen,'Mutfak · Mama ye','food',6.24,-1.49)
 block(kitchen,'#50837a',0,.76,0,4.53,1.52,1.51,.073)
 for(let j=-2;j<=2;j++){
 block(kitchen,'#79a99a',j*.892,.758,.765,.827,1.37,.11,.05)
 oval(kitchen,'#d59448',j*.892,1.18,.842,.058)
 }
 block(kitchen,ivory,0,1.56,0,4.73,.16,1.64,.055)
 disc(kitchen,berry,-1.38,1.84,0,.445,.41);disc(kitchen,ivory,-1.38,2.06,0,.46,.09)
 block(kitchen,'#68989d',.63,1.66,0,1.57,.075,.9,.03)
 plant(group(kitchen,1.92,1.65,0),0,0,.45)
 const fridge=group(lower,3.27,0,-3.03)
 block(fridge,ivory,0,1.64,0,1.42,3.28,1.53,.138)
 block(fridge,timber,0,2.13,.77,1.38,.066,.06)
 block(fridge,'#826650',-.48,1.59,.822,.071,.66,.09)
 const hearth=group(lower,8.9,0,.26)
 hearth.rotation.y=-1.21
 active(lower,hearth,'Şömine · Aç veya kapat','fire',7.27,.46)
 block(hearth,'#a4593d',0,1.09,0,2.58,2.18,.91)
 block(hearth,ivory,0,2.25,0,2.9,.24,1.23,.084)
 block(hearth,'#392732',0,.87,.49,1.89,1.68,.115)
 fire=group(hearth,0,0,.64)
 for(let j=-3;j<=3;j++)oval(fire,j%2?'#ff832b':'#ffd35a',j*.206,.6,0,.155,.64-.11*Math.abs(j),.115)
 fire.add(new T.PointLight(0xff7820,5,4))
 const bed=group(loft,6.48,0,-1.56)
 active(loft,bed,'Yatak odası · Uyu','bed',6.48,.95)
 block(bed,timber,0,.26,0,3.83,.51,3.73,.12)
 block(bed,'#9e698d',0,1.07,-1.86,3.93,2.09,.23,.11)
 block(bed,ivory,0,.58,0,3.83,.44,3.63,.18)
 block(bed,'#ab85c4',0,.804,.45,3.88,.23,2.79,.11)
 for(const s of [-1,1])oval(bed,ivory,.89*s,.98,-1.22,.8,.266,.49)
 for(let j=0;j<7;j++)block(bed,'#d6c1e7',0,.924,1.48+j*.043,3.7,.018,.023)
 const books=group(loft,-4.34,0,-3.32)
 active(loft,books,'Kitaplık · Dinlen','read',-4.34,-2.08)
 block(books,timber,0,1.69,0,2.19,3.38,.62)
 for(let i=0;i<32;i++)block(books,['#90bdaa','#ce8557','#58759e','#f5d481','#cc6264'][i%5],(i%8-3.5)*.241,.47+Math.floor(i/8)*.79,.35,.213,.585+i%3*.045,.386,.026)
 const desk=group(loft,3.44,0,-2.9)
 active(loft,desk,'Pencere · Dışarıyı izle','window',3.67,-1.57)
 block(desk,ivory,0,1.29,0,1.83,.144,1.12,.045)
 for(const s of [-1,1])block(desk,timber,s*.76,.64,0,.122,1.27,1.04)
 plant(group(desk,0,1.38,0),0,0,.54)
 block(roof,'#784532',0,-.06,0,20.6,.18,8.9)
 for(const s of [-1,1]){
 const panel=block(roof,'#994b41',s*5.18,1.47,0,11.29,.34,9.44)
 panel.rotation.z=-s*.281
 }
 for(let j=0;j<18;j++)block(roof,j%2?'#ce8c60':'#cf9267',0,j*.16,4.27,20.32*(1-j/18),.17,.17)
 disc(roof,ivory,0,1.2,4.44,.63,.09).rotation.x=Math.PI/2
 disc(roof,'#86cadd',0,1.2,4.5,.51,.09).rotation.x=Math.PI/2
 block(roof,timber,6.6,2.1,-1,1.23,2.49,1.08)
}
function finishHouse(){
 const other=home===8?loft:lower
 const spare=sofa.clone()
 other.add(spare)
 const base=home===8?'#625498':'#a8533e',pad=home===8?'#a295d8':'#ee9761'
 spare.children.forEach(m=>{
 if(m.material?.color?.getHexString()===(home===8?'a8533e':'625498'))m.material=material(base)
 if(m.material?.color?.getHexString()===(home===8?'ee9761':'a295d8'))m.material=material(pad)
 })
 other.add(post.clone())
 for(const f of [lower,loft])f.traverse(m=>{if(m.isMesh)m.castShadow=false})
}
