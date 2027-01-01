const catSound=(()=>{
 let volume=.68,current
 try{const value=localStorage.getItem('pati.sound');if(value!==null&&Number.isFinite(+value))volume=Math.max(0,Math.min(1,+value))}catch{}
 const clips={meow:new Audio('meow.mp3'),purr:new Audio('purr.mp3')}
 function stop(){if(current)current.pause()}
 function play(key,p=pet()){
  stop()
  if(!volume||document.hidden)return
  try{
  const clip=current=clips[key]
  clip.currentTime=0;clip.volume=volume
  clip.preservesPitch=false
  clip.playbackRate=p?(.95+(p.i%5)*.025+(1-maturity(p))*.075):1
  clip.play().catch(()=>{})
  }catch{/* Audio may be unavailable on mobile. */}
 }
 function settings(){
  settingsPage('Kedi sesleri','<div id="soundBox"><label for="catVolume">Ses düzeyi <output></output></label><input id="catVolume" type="range" min="0" max="100"><button id="mute"></button><button id="testMeow">Miyavlamayı dinle</button><button id="testPurr">Mırlamayı dinle</button></div>',()=>$('settings').click())
  const input=$('catVolume')
  function update(){
   input.value=Math.round(volume*100)
   $('soundBox').querySelector('output').textContent='%'+input.value
   $('mute').textContent=volume?'Sesi kapat':'Sesi aç'
   if(current)current.volume=volume
   if(!volume)stop()
   try{localStorage.setItem('pati.sound',volume)}catch{}
  }
  input.oninput=()=>{volume=input.value/100;update()}
  $('mute').onclick=()=>{volume=volume?0:.68;update()}
  $('testMeow').onclick=()=>play('meow')
  $('testPurr').onclick=()=>play('purr')
  update()
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 return {settings,play,stop,get volume(){return volume}}
})()

const care=(()=>{
 const brush=svg('<path fill="#ffa18e" d="M8 11Q9 6 15 6H45Q54 6 54 15V27Q54 32 47 32H33V51Q33 61 25 59Q18 58 20 48L23 32H13Q8 32 8 26Z"/><path d="M13 15H49V28H13Z" fill="#fff0cb"/><path d="M19 20v15m7-15v15m7-15v15m7-15v15m7-15v15"/>')
 const laserIcon=svg('<path d="M12 55L5 48L33 20L43 30L16 57Z" fill="#af9aec"/><path d="M33 20l6-6 10 10-6 6z" fill="#ffd075"/><circle cx="27" cy="36" r="4" fill="#ff7682"/><path d="M44 19l10-10" stroke="#ff3954"/><circle cx="55" cy="8" r="5" fill="#ff3954"/>')
 const vet=svg('<rect x="7" y="15" width="50" height="41" rx="10" fill="#80d9bd"/><path d="M21 15V8H43V15"/><path fill="#fffdf4" d="M27 23H37V31H45V41H37V49H27V41H19V31H27Z"/>')
 const bath=svg('<path d="M5 28H59Q57 54 42 54H22Q7 53 5 28Z" fill="#97dafa"/><circle cx="19" cy="20" r="8" fill="#fff"/><circle cx="34" cy="13" r="6" fill="#fff"/><circle cx="42" cy="23" r="5" fill="#fff"/><path d="M15 55l-2 4m36-4 2 4"/>')
 const paws=svg('<path fill="#ff9c98" d="M10 46Q9 38 22 30Q32 17 42 30Q55 38 54 46Q53 57 42 55L32 52L22 55Q10 57 10 46Z"/><g fill="#ffbbb1"><ellipse cx="10" cy="24" rx="6" ry="8"/><ellipse cx="24" cy="13" rx="6" ry="9"/><ellipse cx="40" cy="13" rx="6" ry="9"/><ellipse cx="54" cy="24" rx="6" ry="8"/></g>')
 const names=['Tüy tarama','Banyo','Pati bakımı'],art=[brush,bath,paws],hours=[24,72,48]
 const dock=document.createElement('div');dock.id='careDock'
 dock.innerHTML='<button id="careOpen">'+brush+'Bakım</button><button id="laserOpen">'+laserIcon+'Lazer</button>'
 $('cameraTools').before(dock)
 $('laserOpen').hidden=!renderer
 $('careOpen').onclick=()=>open()
 const now=()=>Date.now(),hour=3600000
 function valid(v){return Array.isArray(v)&&v.length===4&&v.every(n=>Number.isSafeInteger(n)&&n>=0&&n<1e14)}
 function stamps(p){return valid(p.care)?p.care:[0,0,0,0]}
 function status(p,i){
  const time=stamps(p)[i]||p.born-hours[i]*hour*.5
  return Math.max(0,Math.min(100,Math.ceil(100-(now()-time)*100/(hours[i]*hour))))
 }
 function open(clinic=false,p=pet(),message=''){
  if(!p)return
  settingsPage('Pati Merkezi','<div id="carePage"><div id="patient">'+kitty(p.i,true,p.acc)+'<div><strong></strong><small></small></div></div><div id="clinicTabs"><button id="groomTab">Bakım</button><button id="vetTab">Veteriner</button></div><div id="service"></div><p id="careNote" role="status"></p></div>',()=>dialog.close())
  $('patient').querySelector('strong').textContent=p.name
  $('patient').querySelector('small').textContent=breeds[p.i][0]+' · '+stage(p)
  $('groomTab').onclick=()=>open(false,p)
  $('vetTab').onclick=()=>renderer?treatment.open(p,3):open(true,p)
  $(clinic?'vetTab':'groomTab').setAttribute('aria-pressed','true')
  const box=$('service')
  if(!clinic){
   names.forEach((name,i)=>{
    const b=document.createElement('button'),value=status(p,i)
    b.innerHTML=art[i]+'<div>'+name+'<progress max="100" value="'+value+'"></progress></div><small>%'+value+'</small><b>›</b>'
    b.onclick=()=>renderer?treatment.open(p,i):groom(p,i);box.append(b)
   })
   $('careNote').textContent=message||'Bir bakım seç ve parmağını kedinin üzerinde gezdir. Bakım her kedi için ayrı kaydedilir.'
  }else{
   const date=stamps(p)[3]
   box.innerHTML='<section id="clinic">'+vet+'<strong>Rutin kontrol</strong><p></p><button id="examine">Muayene et · Ücretsiz</button></section>'
   $('clinic').querySelector('p').textContent=date?'Son ziyaret · '+new Date(date).toLocaleString('tr-TR'):'Henüz muayene olmadı.'
   $('examine').onclick=()=>exam(p)
   $('careNote').textContent='Oyun içi kontrol, kedinin ihtiyaçlarını ve bakım durumunu değerlendirir.'
  }
 }
 function groom(p,i){
  settingsPage(names[i],'<div id="groomBox"><p>Parmağınla sürükle veya kedine birkaç kez dokun.</p><button id="groomTarget" aria-label="Bakım yap">'+kitty(p.i,true,p.acc)+'<span>'+art[i]+'</span></button><progress max="100" value="0"></progress><strong id="percent">%0</strong></div>',()=>open(false,p))
  const target=$('groomTarget'),tool=target.querySelector('span'),bar=$('groomBox').querySelector('progress')
  let id,x,y,total=0,done=false
  function advance(n){
   if(done)return
   total=Math.min(100,total+n);bar.value=total;$('percent').textContent='%'+Math.floor(total)
   if(total<100)return
   done=true
   const reward=finish(p,i)
   open(false,p,names[i]+' tamamlandı.'+(reward?' Dostluğunuz güçlendi!':''))
  }
  function move(e){
   const rect=target.getBoundingClientRect()
   const u=Math.max(0,Math.min(rect.width,e.clientX-rect.left)),v=Math.max(0,Math.min(rect.height,e.clientY-rect.top))
   tool.style.left=u+'px';tool.style.top=v+'px'
   const distance=Math.hypot(u-x,v-y);x=u;y=v
   return distance
  }
  target.onpointerdown=e=>{
   if(id!=null)return
   id=e.pointerId;target.setPointerCapture(id);move(e);advance(10)
  }
  target.onpointermove=e=>{if(id===e.pointerId)advance(move(e)/5)}
  target.onlostpointercapture=()=>id=null
  target.onclick=e=>{if(e.detail===0)advance(10)}
 }
 function finish(p,i){
  decay(p)
  const reward=status(p,i)<=90
  p.care=stamps(p);p.care[i]=now()
  if(reward){p.bond=Math.min(200,(p.bond||0)+2);p.v[1]=Math.min(100,p.v[1]+6)}
  render();catSound.play('purr',p)
  return reward
 }
 function exam(p,host=panel,leave=()=>dialog.close()){
  decay(p);p.care=stamps(p);p.care[3]=now();render()
  const scores=[...p.v,...hours.map((_,i)=>status(p,i))]
  const labels=[...needs,...names],advice=['Mama ver','Birlikte oyna','Uyut',...names]
  const low=scores.map((v,i)=>v<=(i<3?30:50)?i:-1).filter(i=>i>=0)
  const box=host.querySelector('#service')
  box.innerHTML='<section id="report"><strong>Muayene sonucu</strong>'+scores.map((v,i)=>'<div>'+labels[i]+'<b>%'+Math.round(v)+'</b></div>').join('')+'<button id="treat"></button></section>'
  host.querySelector('#careNote').textContent=low.length?'Önerilenler · '+low.map(i=>advice[i]).join(', '):'Her şey yolunda. Tüm ihtiyaçlar karşılandı.'
  const treat=box.querySelector('#treat')
  if(!low.length){treat.textContent='Tamam';treat.onclick=leave;return}
  treat.textContent='Destek bakımı uygula · Ücretsiz'
  treat.onclick=()=>{
   treat.disabled=true
   for(const i of low){
    if(i<3)p.v[i]=Math.max(p.v[i],65)
    else p.care[i-3]=now()
   }
   render();catSound.play('purr',p)
   if(host===panel)open(false,p,'Bakım tamamlandı. Kedinin ihtiyaçları dengelendi.')
   else{
    exam(p,host,leave)
    host.querySelector('#careNote').textContent='Destek bakımı tamamlandı. Kedin eve dönmeye hazır.'
   }
  }
 }
 return {open,valid,brush,laserIcon,exam,finish}
})()
