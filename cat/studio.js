// Device preferences stay local. The same save can run at different quality levels.
const studio=(()=>{
 const defaults={quality:1,light:0,sensitivity:1,hints:1,freedom:2,startMode:0,follow:1}
 const prefs={...defaults}
 try{
  const saved=JSON.parse(localStorage.getItem('pati.display')||'{}')
  for(const key in prefs)if(Number.isInteger(saved[key])&&saved[key]>=0&&saved[key]<({quality:3,light:4,sensitivity:3,hints:2,freedom:3,startMode:3,follow:3})[key])prefs[key]=saved[key]
 }catch{}
 let backdrop,windowView,lightPatch,pupilWidth=.078,photo=false,frozen=false,bar,priorZoom
 const quality=['Tasarruf','Dengeli','Yüksek'],lights=['Mekâna göre','Gündüz','Gün batımı','Ay ışığı']
 const mobile=()=>mobileDevice.matches
 const ratio=()=>Math.min(devicePixelRatio,[1,mobile()?1.4:1.7,2.3][prefs.quality],Math.sqrt([1100000,2400000,4400000][prefs.quality]/Math.max(1,W*H)))
 function texture2D(key,size,paint){
  return shape('art-'+key,()=>{
   const cv=document.createElement('canvas');cv.width=cv.height=size
   const ctx=cv.getContext('2d');paint(ctx,size)
   const tex=new T.CanvasTexture(cv)
   tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy())
   return tex
  })
 }
 function sky(mode){
  return texture2D('valley'+mode,512,(ctx,n)=>{
   const night=mode===3,dusk=mode===2
   const grad=ctx.createLinearGradient(0,0,0,n)
   const colors=night?['#151948','#584693','#f09b9a']:dusk?['#8373d5','#ff9a86','#ffe89e']:['#63bce8','#ace9ff','#fff8c5']
   colors.forEach((v,i)=>grad.addColorStop(i/2,v))
   ctx.fillStyle=grad;ctx.fillRect(0,0,n,n)
   function circle(x,y,r,color){
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()
   }
   if(night)for(let i=0;i<70;i++)circle(i*103%512,i*i*37%321,1+i%3*.5,'#fff6de')
   ctx.shadowBlur=34;ctx.shadowColor='#fff397'
   circle(347,dusk?283:146,night?49:61,night?'#fff9ce':'#fff6b6')
   ctx.shadowBlur=0
   for(let i=0;i<4;i++){
    const x=[50,358,136,426][i],y=[135,86,272,216][i]
    ctx.fillStyle=night?'#9d90dc55':'#fff9e5ba'
    ctx.fillRect(x-83,y,152,17)
    circle(x-23,y,27,ctx.fillStyle);circle(x+14,y,17,ctx.fillStyle)
   }
   for(let i=0;i<3;i++){
    ctx.fillStyle=(night?['#645c9b','#454676','#25365d']:dusk?['#e98e80','#af6977','#625578']:['#92c8bb','#83c89a','#57ac85'])[i]
    ctx.beginPath();ctx.moveTo(0,n)
    for(let x=0;x<=n;x+=4)ctx.lineTo(x,347+i*47+34*Math.sin(x*.014+i*4)+9*Math.sin(.025*x))
    ctx.lineTo(n,n);ctx.fill()
   }
  })
 }
 function rugArt(rug){
  const map=texture2D('rug',1024,(ctx,n)=>{
   ctx.translate(n/2,n/2)
   function circle(x,y,r,color){
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill()
   }
   circle(0,0,510,'#bd664b');circle(0,0,499,'#ffe3b5');circle(0,0,484,'#ce7250')
   circle(0,0,417,'#ffdfac');circle(0,0,409,'#e8a464');circle(0,0,402,'#ffdfa8')
   for(let i=0;i<32;i++){
    ctx.rotate(Math.PI/16)
    ctx.fillStyle='#ffdeb0'
    ctx.beginPath();ctx.moveTo(0,-476);ctx.lineTo(30,-452);ctx.lineTo(0,-428);ctx.lineTo(-30,-452);ctx.fill()
    circle(0,-452,9,'#c2694a')
    circle(40,-452,5,'#ffecc5')
    if(i%4===0){
     circle(0,-320,22,'#efb87b')
     for(let j=-1;j<=1;j++)circle(j*23,-354+Math.abs(j)*9,10,'#efb87b')
    }
   }
   ctx.lineWidth=2
   for(let r=3;r<510;r+=5){
    ctx.strokeStyle=r%2?'#7e391716':'#fffbea3d';ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.stroke()
   }
  })
  const m=oval(rug,shape('rugMat',()=>new T.MeshStandardMaterial({map,alphaTest:.5,roughness:1})),0,.093,0,8.74,5.7,1,shape('flat',()=>new T.PlaneGeometry()))
  m.rotation.x=-Math.PI/2
 }
 function windowArt(frame){
  windowView=shape('windowMat',()=>new T.MeshBasicMaterial({map:sky(1)}))
  block(frame,windowView,0,0,0,5.3,4.25,.14)
  const mesh=group(frame)
  for(let j=0;j<9;j++){
   const x=-2.3+j*.57,y=1.84-.37*Math.cos(x*1.25)
   if(j){
    const prev=1.84-.37*Math.cos((x-.57)*1.25)
    block(mesh,'#986445',x-.285,(prev+y)/2,.49,Math.hypot(.57,y-prev),.023,.02).rotation.z=Math.atan2(y-prev,.57)
   }
   oval(mesh,shape('bulb'+j%2,()=>new T.MeshBasicMaterial({color:j%2?'#fffbd3':'#ffdc7e'})),x,y-.085,.51,.085,.117,.085)
  }
  const map=texture2D('light',256,(ctx,n)=>{
   ctx.filter='blur(6px)';ctx.fillStyle='#fff2ad'
   ctx.transform(.76,0,.19,.92,6,8)
   for(let i=0;i<4;i++)ctx.fillRect(10+122*(i%2),10+122*Math.floor(i/2),106,106)
  })
  lightPatch=shape('sunpatch',()=>new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  const p=oval(room,lightPatch,-half*.4,.096,-.2,Math.min(6,half*1.5),5.9,1,shape('flat',()=>new T.PlaneGeometry()))
  p.rotation.x=-Math.PI/2;p.raycast=()=>{}
 }
 function lighting(){
  if(!scene3||!room)return
  const mode=prefs.light||(home===5?3:home===6?2:1)
  const night=mode===3,dusk=mode===2
  pupilWidth=night?.115:dusk?.096:.078
  scene3.background.copy(backdrop)
  if(night||dusk)scene3.background.set(night?'#292454':'#ffb38a')
  else if(home===5)scene3.background.set('#9cdbf3')
  if(home===0){
   windowView.map=sky(mode)
   lightPatch.opacity=night?.045:dusk?.21:.135
   lightPatch.color.set(night?'#879dff':'#fff1c4')
  }
  for(const l of scene3.children){
   if(l.isHemisphereLight){
    l.color.set(night?'#aebaff':dusk?'#ffd3cd':home===4?'#d3eaff':'#fffaf4')
    l.groundColor.set(night?'#9071b1':dusk?'#f09f92':'#ebcebf')
    l.intensity=night?1.17:dusk?1.38:1.57
   }else if(l.isDirectionalLight){
    if(l.castShadow){
     l.color.set(night?'#ffd7b1':dusk?'#ffb477':'#fff0d9')
     l.intensity=night?1.18:dusk?2.12:2.02
     l.position.set(dusk?-7:-4,dusk?5:9,3)
    }else{
     l.color.set(night?'#929fff':dusk?'#ffc1ae':'#fff7e1')
     l.intensity=night?2.06:dusk?1.72:1.41
    }
   }
  }
  horizonLight(mode)
  const outside=home>0&&home<8
  scene3.fog=outside?new T.Fog(scene3.background,24,68):null
 }
 function refresh(){
  backdrop=scene3.background.clone();lighting()
 }
 function graphics(){
  renderer.shadowMap.enabled=prefs.quality!==0
  const sun=scene3.children.find(m=>m.isDirectionalLight&&m.castShadow)
  const size=[512,mobile()?768:1024,mobile()?1024:2048][prefs.quality]
  if(sun.shadow.mapSize.x!==size){
   sun.shadow.map?.dispose();sun.shadow.map=null;sun.shadow.mapSize.set(size,size)
  }
  sizeView()
 }
 function settings(play=false){
  settingsPage(play?'Oynanış':'Görüntü ve kamera','<div id="studio"></div>',()=>$('settings').click())
  const root=$('studio')
  function choice(key,title,labels,desc,change){
   const section=document.createElement('section')
   section.innerHTML='<h3>'+title+'</h3><div></div><p>'+desc+'</p>'
   const box=section.querySelector('div')
   box.style.gridTemplateColumns='repeat('+(labels.length===3?3:2)+',1fr)'
   labels.forEach((label,i)=>{
    const b=document.createElement('button')
    b.textContent=label;b.setAttribute('aria-pressed',prefs[key]===i)
    b.onclick=()=>{
     prefs[key]=i
     Array.from(box.children).forEach((btn,j)=>btn.setAttribute('aria-pressed',i===j))
     try{localStorage.setItem('pati.display',JSON.stringify(prefs))}catch{}
     change?.()
    }
    box.append(b)
   })
   root.append(section)
  }
  if(play){
   choice('startMode','Oyun açıldığında',['Tekli','Toplu','Tek Kedi'],'Oyuna tekrar girdiğinde seçtiğin modla başlarsın.')
   choice('freedom','Kedilerin hareketleri',['El ile','Gezinti','Sosyal'],'El ile seçersen yeni hareketler için seni beklerler. Gezintide tek başlarına dolaşır, sosyal modda birbirleriyle de oynarlar.',()=>{chase=null})
   choice('follow','Kamera takibi',['Yumuşak','Normal','Hızlı'],'Kedi yürürken kameranın ona ne hızla yetişeceğini seç.')
   choice('hints','Yönlendirmeler',['Gizle','Göster'],'Mod değiştirdiğinde kısa ipuçları gösterir.',()=>{if(!prefs.hints)$('hint').textContent=''})
   return
  }
  choice('light','Işık',lights,'Mekâna göre seçeneği her sahnenin kendi ışığını kullanır.',lighting)
  choice('quality','Grafik kalitesi',quality,'Tasarruf gölgeleri azaltır. Yüksek kalite daha fazla pil kullanabilir.',graphics)
  choice('sensitivity','Kamera hızı',['Yavaş','Normal','Hızlı'],'Parmağınla veya fareyle kamerayı döndürme hızını ayarla.')
 }
 function snap(){
  const button=$('shutter')
  button.disabled=true
  renderer.render(scene3,camera)
  renderer.domElement.toBlob(blob=>{
   button.disabled=false
   if(!blob){button.textContent='Tekrar dene';return}
   const url=URL.createObjectURL(blob),a=document.createElement('a')
   a.href=url;a.download='Pati-Evi-'+Date.now()+'.png';a.click()
   setTimeout(()=>URL.revokeObjectURL(url),30000)
  },'image/png')
 }
 function togglePhoto(value){
  photo=value;frozen=false
  document.body.classList.toggle('photoMode',value)
  $('lightCycle').textContent=lights[prefs.light]
  bar.hidden=!value;dialog.close()
  $('freeze').textContent='Dondur'
  if(value){
   priorZoom=zoom;zoom=Math.min(home>=8?1.85:2.4,zoom*1.24)
   for(const cat of cats3)cat.ring.visible=false
   marker.visible=false
  }else zoom=priorZoom
 }
 function init(){
  graphics()
  bar=document.createElement('section');bar.id='photoBar';bar.hidden=true
  bar.innerHTML='<button id="freeze">Dondur</button><button id="shutter">Fotoğraf çek</button><button id="exitPhoto">Çık</button>'
  bar.insertAdjacentHTML('beforeend','<div id="photoTop"><button id="photoLess" aria-label="Uzaklaştır">−</button><button id="lightCycle"></button><button id="photoMore" aria-label="Yakınlaştır">+</button></div>')
  const topControls=bar.querySelector('#photoTop')
  document.body.append(bar,topControls)
  $('photoLess').onclick=()=>magnify(.86)
  $('photoMore').onclick=()=>magnify(1.16)
  $('lightCycle').onclick=()=>{
   prefs.light=(prefs.light+1)%4
   $('lightCycle').textContent=lights[prefs.light];lighting()
   try{localStorage.setItem('pati.display',JSON.stringify(prefs))}catch{}
  }
  $('freeze').onclick=()=>{frozen=!frozen;$('freeze').textContent=frozen?'Oynat':'Dondur'}
  $('shutter').onclick=snap
  $('exitPhoto').onclick=()=>togglePhoto(false)
  window.addEventListener('keydown',e=>{if(photo&&e.key==='Escape')togglePhoto(false)})
 }
 return {init,ratio,refresh,settings,rugArt,windowArt,prefs,quality,lights,
  get pupilWidth(){return pupilWidth},
  get follow(){return [2.5,5,10][prefs.follow]},
  get speed(){return [.6,1,1.55][prefs.sensitivity]},
  get interval(){return prefs.quality===0?40:mobile()&&prefs.quality===1?30:16},
  get frozen(){return frozen},get photo(){return photo},enter:()=>togglePhoto(true)}
})()
