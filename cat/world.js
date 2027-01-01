const locations=[['Salon','room'],['Çiçek Bahçesi','garden'],['Kumsal','beach'],['Çam Gölü','lake'],['Kar Köyü','snow'],['Gece Terası','city'],['Sakura Parkı','sakura'],['Yılbaşı Meydanı','holiday'],['Ev · Alt Kat','room'],['Ev · Üst Kat','room']]
const salonBack=document.createElement('button')
salonBack.id='salonBack'
$('decorate').before(salonBack)
function leaveSalon(){
 if(!data.salonFrom){$('places').click();return}
 changePlace(data.salonFrom)
 dialog.close()
}
salonBack.onclick=leaveSalon
function changePlace(i){
 if(i===0&&data.place>0&&data.place<8)data.salonFrom=data.place
 if(i>0&&i<8)delete data.salonFrom
 salonBack.hidden=i!==0
 salonBack.textContent=data.salonFrom?'← Geri':'← Çıkış'
 salonBack.title=data.salonFrom?locations[data.salonFrom][0]+' konumuna dön':'Mekânları aç'
 data.place=i
 document.querySelector('main').style.backgroundImage='url('+(i>=8?'home-view':locations[i][1]+(i>=3?'-view':''))+'.png)'
 save()
}
changePlace(data.place||0)
$('places').innerHTML=svg('<rect x="4" y="9" width="56" height="46" rx="8" fill="#a9e5ff"/><circle cx="43" cy="23" r="7" fill="#ffdc50"/><path fill="#98cd69" d="M5 44L22 23L40 44L49 35L60 46Q60 55 52 55H12Q5 55 5 44Z"/>')+'Mekânlar'
$('places').onclick=()=>{
 openPanel('Mekânlar',locations.slice(0,renderer?9:3).map(([name,file],i)=>`<button class="scene"><img src="${i===8?'home-view':i<3?file:file+'-view'}.png">${i===8?'İki Katlı Ev':name} ${i===data.place?'✓':''}</button>`).join(''))
 panel.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{if(i===8&&data.place<8)data.returnPlace=data.place;changePlace(i);dialog.close()})
 if(renderer&&pet()){
  const b=document.createElement('button');b.id='vetPlace';b.className='scene'
  b.innerHTML='<img src="clinic-view.png" alt="">Pati Kliniği'
  b.onclick=()=>treatment.open(pet(),3);panel.querySelector('.scene').after(b)
 }
}
const T=window.THREE, world=$('world')
let renderer
try{renderer=new T.WebGLRenderer({alpha:true,antialias:true})}catch{}
const ballGeo=renderer&&new T.SphereGeometry(1,20,14)
const mats=new Map()
function material(color){
 if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,roughness:.75}))
 return mats.get(color)
}
function group(parent,x=0,y=0,z=0){
 const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g
}
function oval(parent,c,x,y,z,w,h=w,d=w,geo=ballGeo){
 const o=new T.Mesh(geo,typeof c==='object'?c:material(c))
 o.scale.set(w,h,d);o.position.set(x,y,z);parent.add(o);return o
}
function coat(i,head){
 const [,,base,mark,type]=breeds[i],geo=shape("coatSphere",()=>new T.SphereGeometry(1,112,80)).clone()
 const pos=geo.attributes.position,colors=new Float32Array(pos.count*3)
 const col=new T.Color(),main=new T.Color(base),pattern=new T.Color(mark),cream=new T.Color('#fff4df')
 const bib=head&&['stripe','split','spot'].includes(type)
 for(let n=0;n<pos.count;n++){
 const x=Math.abs(pos.getX(n)),y=pos.getY(n),z=pos.getZ(n)
 col.copy(main)
 let m=0
 if(type==='stripe'){
 if(head)m=+(y>.43+1.1*x*x&&Math.abs(Math.sin(x*13+y*.45))<.5&&x<.58||x>.74&&y<.08&&y>-.42&&Math.sin(24*y+x*4)>.48)
 else m=+(y>-.2+.22*Math.cos(7*z)&&Math.cos(z*15+y*2)>.45)
 }else if(type==='spot')m=+(Math.sin(x*18+z*9)*Math.cos(y*16+z*11)>.47)
 else if(type==='van')m=+(head&&y>.58&&x>.17)
 else if(type==='mask'||type==='split')m=head?Math.min(1,Math.max(0,(z-.29)*2.5)):Math.max(0,-z-.2)
 col.lerp(pattern,m*.88)
 if(bib&&z>.55&&y<.18-1.85*x&&y>-.8)col.copy(cream)
 col.multiplyScalar((.92+.15*Math.random())*(1+.17*y))
 // Round the cheekbones, soften the forehead and taper the waist behind the ribs.
 if(head){
  const cheek=Math.exp(-(((y+.22)*3.8)**2))
  pos.setXYZ(n,pos.getX(n)*(.95+.07*cheek-.14*Math.max(0,-y-.33)),y,z*(1-.09*Math.max(0,y)))
  if(z>.36)col.multiplyScalar(1-.29*Math.exp(-(((x-.435)*6)**2+((y-.1)*6)**2)))
 }else{
  const waist=Math.exp(-(((z+.28)*4)**2))
  pos.setXYZ(n,pos.getX(n)*(1-.115*waist),y+.105*waist*Math.max(0,-y),z)
 }
 col.toArray(colors,n*3)
 }
 geo.setAttribute('color',new T.BufferAttribute(colors,3))
 geo.computeVertexNormals()
 return geo
}
function model(root,i){
 const [,,fur,dark,type,eye]=breeds[i],point=['split','mask'].includes(type)
 const white=i===8?'#53485b':point?dark:'#fff4df',feet=type==='solid'?fur:white
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.95})
 const pivot=group(root),body=group(pivot),head=group(body,0,1.42,.65)
 const legs=[],eyes=[],acc=[null,group(head),group(head),group(head)]
 const trunk=oval(body,mat,0,.84,-.1,.46,.52,.92,coat(i,false))
 const chest=oval(body,feet,0,.87,.48,.395,.48,.343)
 const collar=group(body,0,1.07,.48)
 oval(collar,'#c63736',0,0,0,.46,.14,.451)
 oval(collar,'#ffb225',0,-.114,.447,.093)
 oval(collar,'#8d4a28',0,-.134,.534,.028,.023,.014)
 const round=[2,9,11].includes(i),fluff=[5,6,7,9].includes(i)
 head.scale.setScalar(round?1:.91)
 oval(head,mat,0,0,0,.68,.59,.563,coat(i,true))
 const earGeo=new T.SphereGeometry(1,32,26),v=earGeo.attributes.position
 for(let j=0;j<v.count;j++){
 const f=.85-.65*v.getY(j)
 v.setXYZ(j,v.getX(j)*f,v.getY(j),v.getZ(j)*f)
 }
 earGeo.computeVertexNormals()
 const pupil='#14121b'
 for(const s of [-1,1]){
 for(const side of [-1,1]){
 const leg=group(body,s*.267,.79,side*.54)
 legs.push({leg,phase:s*side,side})
 oval(leg,fur,0,-.238,0,.17,side===1?.405:.352,side===1?.172:.226)
 oval(leg,fur,0,-.49,0,.131,.25,.131)
 oval(leg,feet,0,-.679,.048,.157,.127,.202,pawShape())
 }
 const ear=group(head,s*.424,.458,-.025)
 ear.rotation.z=-s*(i===11?1.55:.39)
 oval(ear,point||type==='van'?dark:fur,0,0,0,.292,i===7?.51:.4,.175,earGeo)
 oval(ear,'#d9827c',0,.036,.054,.219,.297,.135,earGeo)
 for(let j=0;j<3;j++)oval(ear,white,(j-1)*.058,-.094,.18,.042,.101+j*.013,.024,earGeo).rotation.z=(1-j)*.27
 if(fluff)for(let j=0;j<4;j++)oval(head,fur,s*(.53-.029*j),-.055*j,0,.133,.24,.27,earGeo).rotation.z=s*(1.7+j*.27)
 const e=group(head,s*.285,.048,.477)
 e.scale.set(.93,.95,.95);e.rotation.y=s*.37;eyes.push(e)
 oval(e,'#3e251f',0,0,0,.163,.179,.095)
 oval(e,irisMaterial(i===3&&s===1?'#edb235':eye),0,-.006,.017,.15,.163,.101,irisShape())
 e.pupil=oval(e,gloss(pupil),0,.012,.056,.078,.14,.085)
 oval(e,new T.MeshBasicMaterial({color:0xffffff}),-.042,.076,.134,.033)
 oval(e,shape('catchlight',()=>new T.MeshBasicMaterial({color:'#e7faff'})),.048,-.047,.133,.014)
 oval(head,white,s*.112,-.153,.491,.173,.138,.126)
 whiskers(head,s)
 oval(head,'#49292b',s*.048,-.18,.611,.053,.009,.008).rotation.z=s*.22
 oval(acc[1],'#ef397c',.38+.123*s,.48,.3,.134,.104,.073).rotation.z=s*.32
 oval(acc[3],'#242035',s*.286,.042,.617,.226,.189,.05).rotation.y=s*.31
 oval(acc[3],'#867bab',s*.286-.06,.11,.678,.061,.016,.01).rotation.z=.78
 }
 oval(head,white,0,-.246,.461,.144,.111,.13)
 oval(head,'#cc706a',0,-.095,.607,.079,.052,.045,earGeo).rotation.z=Math.PI
 oval(acc[1],'#ff95af',.38,.48,.37,.067)
 oval(acc[3],'#221a2c',0,.053,.622,.16,.025,.025)
 oval(acc[2],'#ffba18',0,.6,0,.315,.109,.3)
 for(let j=-2;j<=2;j++)oval(acc[2],'#ffca21',j*.121,.72-Math.abs(j)*.02,.12,.099,.18,.096,earGeo)
 oval(acc[2],'#fd415f',0,.613,.299,.054)
 const tail=group(body,0,.84,-.73)
 const path=new T.CatmullRomCurve3(Array.from({length:12},(_,j)=>{
 const t=j/11
 return new T.Vector3(.17*Math.sin(t*4),t*1.07,-.06-.54*Math.sin(t*2.4))
 }))
 const radius=fluff?.16:.097
 const tube=new T.TubeGeometry(path,40,radius,12,false),tints=[]
 const tint=t=>point||type==='van'||type==='stripe'&&Math.cos(t*21-2)>.25?dark:fur
 for(let j=0;j<tube.attributes.position.count;j++)tints.push(...new T.Color(tint(tube.attributes.uv.getX(j))).toArray())
 tube.setAttribute('color',new T.Float32BufferAttribute(tints,3))
 tail.add(new T.Mesh(tube,mat))
 oval(tail,tint(1),...path.getPoint(1).toArray(),radius)
 if(renderer){growFur(body,head,fluff,i);surface(trunk,"fur");for(const {leg} of legs)surface(leg.children[0],"fur")}return {pivot,body,head,eyes,legs,acc,tail,trunk,chest,collar,radius}
}


