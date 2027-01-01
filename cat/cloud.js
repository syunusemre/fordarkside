(()=>{
const supported=!!window.PatiFirebase && location.protocol!=='file:'
let remoteRev=0,retry=false,loginAttempt=0
let syncTimer,pending=false,conflict=null,session=null,registration,expired=false
let status=playerId?'Bağlantı kontrol ediliyor…':'Misafir kaydı bu cihazda.'
const pref='pati.notify.'+(playerId||'guest')
const enabled=()=>localStorage[pref]==='yes'
function report(s){
 status=s
 if($('syncState'))$('syncState').textContent=s
 if(playerId&&$('prefsStatus'))$('prefsStatus').textContent=s
}
function api(name,values={}){
 return PatiFirebase.call(name,values,playerId,rev=>{
  remoteRev=rev
  if(rev>progressMeta.rev&&!pending&&!document.hidden)sync()
 })
}
function authMessage(e){
 return ({
 'auth/invalid-credential':'E-posta veya parola hatalı.',
 'auth/email-already-in-use':'Bu adres kayıtlı olabilir. Giriş yapmayı dene.',
 'auth/weak-password':'Daha güçlü bir parola seç.',
 'auth/invalid-email':'E-posta adresini kontrol et.',
 'auth/too-many-requests':'Çok fazla deneme. Biraz bekle.',
 'auth/popup-closed-by-user':'Giriş penceresi kapandı.',
 'auth/account-exists-with-different-credential':'Bu e-posta için daha önce kullandığın yöntemle giriş yap.',
 'auth/popup-blocked':'Google giriş penceresine izin ver.',
 'permission-denied':'Bulut kaydına erişim sağlanamadı.',
 'resource-exhausted':'Günlük kayıt kotası doldu. Kaydın cihazda korunuyor.'
 })[e.code]||'Bağlantı kurulamadı. İnternetini kontrol edip tekrar dene.'
}
async function connect(method,credentials){
 const attempt=++loginAttempt
 const {id}=method==='resume'?{id:await PatiFirebase.current()}:await api(method,credentials)
 if(attempt!==loginAttempt)return
 const r=await api('load',{id})
 if(attempt!==loginAttempt)return
 const prior=JSON.parse(localStorage['pati.save.'+id]||'null')
 if(prior?.dirty)return useSave(id,prior)
 if(r.game)return useSave(id,{game:cleanRecord(r.game),rev:r.rev,dirty:false,updated:r.updated})
 const guest=playerId?JSON.parse(localStorage.patiV1||'null'):data
 useSave(id,{game:guest||{pets:[fresh(0,'Tarçın')],active:0,money:120,owned:[0],motion:true,decor:[],place:0},rev:0,dirty:true})
}
function useSave(id,record){
 localStorage['pati.save.'+id]=JSON.stringify(record)
 localStorage['pati.player']=id
 location.reload()
}
function storeMeta(){localStorage[progressKey]=JSON.stringify(progressMeta)}
function info(g){return g.pets.length+' kedi · '+g.money+' altın · '+locations[g.place||0][0]}
function showConflict(){
 settingsPage('İki farklı kayıt','<p>Her iki cihazda da ilerleme var. Hangisiyle devam etmek istersin? Diğer kaydın bir kopyası bu cihazda saklanır.</p><button id="remote" class="primary"></button><button id="local" class="primary"></button><button class="primary" id="later">Sonra seç</button>',preferences)
 const other=conflict
 $('remote').textContent='Bulut · '+info(other.game)
 $('local').textContent='Bu cihaz · '+info(data)
 $('later').onclick=()=>dialog.close()
 $('remote').onclick=()=>{
  localStorage['pati.backup.'+playerId]=JSON.stringify(data)
  useSave(playerId,other)
 }
 $('local').onclick=()=>{
  localStorage['pati.backup.'+playerId]=JSON.stringify(other.game)
  progressMeta.rev=other.rev;progressMeta.dirty=true;storeMeta()
  conflict=null;dialog.close();sync()
 }
}
let inbox=[],stopInbox,isAdmin=false
function monitor(){
 if(stopInbox||!PatiFirebase.observe)return
 PatiFirebase.authorized().then(()=>{
  isAdmin=true
  if($('accountActions')&&dialog.open)account()
 }).catch(()=>{})
 stopInbox=PatiFirebase.observe(playerId,list=>{
  inbox=list
  if(inbox.length)window.queueCloud()
 },()=>{stopInbox=null;retry=true})
}
function award(g,r){
 if(r.item&&!g.owned.includes(r.item)){
  g.owned.push(r.item)
  return items[r.item]||extras[r.item-16][0]
 }
 const coins=r.coins||prices[r.item]||extras[r.item-16][2]
 g.money=Math.min(1e12,g.money+coins)
 return coins+' altın'
}
async function sync(force=false){
 if(!supported||!playerId||pending||expired||localStorage['pati.player']!==playerId)return
 if(!navigator.onLine){retry=true;report('Çevrimdışısın. İlerlemen bu cihazda saklanıyor.');return}
 if(conflict){if(force)showConflict();return}
 pending=true;retry=false
 try{
  if(!progressMeta.dirty||!session){
   const r=await api('load',{rev:progressMeta.rev})
   session=r;monitor();remoteRev=Math.max(remoteRev,r.rev)
   if($('mail'))$('mail').textContent=r.email
   if(r.rev!==progressMeta.rev){
    if(!r.game)throw Error()
    const other={game:cleanRecord(r.game),rev:r.rev,updated:r.updated,dirty:false}
    if(progressMeta.dirty&&progressSignature(other.game)===progressSignature(progressMeta.game)){
     Object.assign(progressMeta,other);storeMeta();report('Eşitlendi');return
    }
    if(progressMeta.dirty){
     conflict=other
     report('Kayıtlar farklı. Seçim yapmak için eşitlemeye dokun.')
     if(force||!dialog.open&&!treatment.active)showConflict()
     else tip('İki kayıt var. Ayarlar → Hesabım')
     return
    }
    if(!force&&(treatment.active||dialog.open||game||drag||cats3.some(c=>c.stair||c.jump))){
     report('Yeni kayıt hazır. Eşitlemek için dokun.');return
    }
    useSave(playerId,other);return
   }
  }
  const reward=inbox[0]
  if(progressMeta.dirty||reward){
   const snapshot=progressMeta.game
   const next=reward?{...snapshot,owned:[...snapshot.owned]}:snapshot
   if(reward)award(next,reward)
   const result=await api('save',{game:next,rev:progressMeta.rev,reward:reward?.id})
   const changed=snapshot!==progressMeta.game
   if(reward){
    inbox=inbox.filter(r=>r.id!==reward.id)
    const label=award(data,reward)
    progressMeta.game=JSON.parse(JSON.stringify(data))
    baseline=progressSignature(data)
    tip('Hediye geldi! '+label)
   }
   Object.assign(progressMeta,result,{dirty:changed})
   storeMeta()
   if(reward)render()
   if(progressMeta.dirty||inbox.length)window.queueCloud()
  }
  report(progressMeta.dirty?'Kaydediliyor…':'Eşitlendi · '+new Date(progressMeta.updated).toLocaleString('tr-TR'))
 }catch(e){
  if(e.status===409){session=null;setTimeout(()=>sync(force),100)}
  else if(e.status===401||e.code==='unauthenticated'){expired=true;report('Oturum sona erdi. Tekrar giriş yap.');if($('syncState'))account()}
  else{retry=true;report(e.code==='permission-denied'||e.code==='resource-exhausted'?authMessage(e):'Bağlantı yok. İlerlemen bu cihazda, bağlantı gelince eşitlenecek.')}
 }finally{pending=false}
}
window.queueCloud=()=>{clearTimeout(syncTimer);syncTimer=setTimeout(()=>sync(),1250)}
function login(register=false){
 settingsPage(register?'Hesap oluştur':'Giriş yap',`<form id="loginForm">
 <p>${register?'Bu cihazdaki oyunun kopyası yeni hesabına kaydedilecek.':'Hesabındaki kayıt açılır. Misafir kaydın bu cihazda kalır.'}</p>
 <label>E-posta<input type="email" autocomplete="username" required maxlength="254"></label>
 <label>Parola<input type="password" minlength="10" maxlength="128" required autocomplete="${register?'new':'current'}-password" placeholder="En az 10 karakter"></label>
 <p id="authNote" role="status"></p>
 <button class="primary">${register?'Hesap oluştur':'Giriş yap'}</button>
 <button class="primary" id="switchAuth" type="button">${register?'Zaten hesabım var':'Yeni hesap oluştur'}</button></form>`,account)
 $('switchAuth').onclick=()=>login(!register)
 const form=$('loginForm')
 if(!register){
  const reset=document.createElement('button')
  reset.type='button';reset.className='primary';reset.textContent='Parolamı unuttum'
  reset.onclick=async()=>{
   const input=form.querySelector('input')
   if(!input.reportValidity())return
   reset.disabled=true
   try{
    await api('reset',{email:input.value.trim()})
    $('authNote').textContent='Adres kayıtlıysa parola yenileme bağlantısı e-postana gelecek.'
   }catch(e){$('authNote').textContent=authMessage(e)}
   finally{reset.disabled=false}
  }
  form.append(reset)
 }
 form.onsubmit=async e=>{
  e.preventDefault()
  const note=$('authNote')
  const controls=[...form.querySelectorAll('button')]
  controls.forEach(b=>b.disabled=true)
  note.textContent='Bağlanıyor…'
  try{
   const [email,password]=form.querySelectorAll('input')
   await connect(register?'register':'login',{email:email.value.trim(),password:password.value})
  }catch(e){
   note.textContent=authMessage(e)
   controls.forEach(b=>b.disabled=false)
  }
 }
}
function cleanRecord(g){
 const index=(n,max)=>Number.isInteger(n)&&n>=0&&n<max
 const product=n=>index(n,16+extras.length)
 const value=(n,max)=>Number.isFinite(n)&&n>=0&&n<=max
 if(!Array.isArray(g.pets)||g.pets.length>breeds.length||
    new Set(g.pets.map(p=>p.i)).size!==g.pets.length||
    (g.pets.length?!g.pets.some(p=>p.i===g.active):g.active!==null)||
    !index(g.place,locations.length)||!value(g.money,1e12)||
    !Array.isArray(g.owned)||!g.owned.every(product)||
    !Array.isArray(g.decor)||g.decor.length>furniture.length)throw Error()
 if(g.daily!==undefined&&!journal.safe(g.daily))throw Error()
 for(const p of g.pets){
  if(p.care!==undefined&&!care.valid(p.care))throw Error()
  if(p.bond!==undefined&&(!Number.isInteger(p.bond)||!value(p.bond,200)))throw Error()
  if(!index(p.i,breeds.length)||!index(p.trait,traits.length)||!value(p.xp,1e12)||
     !value(p.born,1e14)||!value(p.time,1e14)||!product(p.acc)||
     typeof p.name!=='string'||p.name.length>40||!Array.isArray(p.v)||p.v.length!==3||
     !p.v.every(n=>value(n,100))||
     (p.outfit!==undefined&&(!Array.isArray(p.outfit)||p.outfit.length!==6||
       !p.outfit.every((n,i)=>product(n)&&(!n||slotOf(n)===i)))))throw Error()
 }
 for(const d of g.decor)if(!index(d.id,furniture.length)||!index(d.turn,4)||
  !value(Math.abs(d.x),50)||!value(Math.abs(d.z),50)||!Number.isFinite(d.x)||!Number.isFinite(d.z)||
  !(d.place===-1||index(d.place,locations.length)))throw Error()
 if(g.salonFrom!==undefined&&!index(g.salonFrom,8)||g.returnPlace!==undefined&&!index(g.returnPlace,8))throw Error()
 return g
}
function transfer(){
 settingsPage('Kayıt aktar','<p>Yedek dosyası kedilerini, altınlarını ve eşyalarını içerir. Parolan dosyaya eklenmez.</p><button id="exportGame" class="primary">Yedeği indir</button><p id="importNote"></p>',preferences)
 $('exportGame').onclick=()=>{
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}))
  a.download='pati-evi-'+Date.now()+'.json';a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }
 const note=$('importNote')
 if(playerId){note.textContent='İçe aktarmak için önce misafir moduna dön.';return}
 const button=document.createElement('button'),input=document.createElement('input')
 button.className='primary';button.textContent='Yedekten yükle'
 input.type='file';input.accept='.json';input.hidden=true
 panel.append(button,input)
 button.onclick=()=>input.click()
 input.onchange=async()=>{
  try{
   const f=input.files[0]
   if(!f||f.size>48000)throw Error()
   const g=cleanRecord(JSON.parse(await f.text()))
   if(!confirm(info(g)+' yüklensin mi? Mevcut misafir kaydı değişecek.'))return
   localStorage.patiV1=JSON.stringify(g)
   location.reload()
  }catch{note.textContent='Geçerli bir Pati Evi yedeği seç.'}
 }
}
function account(){
 settingsPage('Hesabım','<p id="mail"></p><p id="syncState" role="status"></p><section id="accountActions"></section>',preferences)
 const add=(label,handler)=>{
  const btn=document.createElement('button');btn.className='primary';btn.textContent=label;btn.onclick=handler;$('accountActions').append(btn)
 }
 report(status)
 if(!supported){report('Hesap için oyunu fordarkside.me/cat/ üzerinden aç.');return}
 if(!playerId||expired){
  add('Google ile giriş yap',async event=>{
   const button=event.currentTarget
   const attempt=loginAttempt+1
   button.disabled=true
   const unlock=setTimeout(()=>{button.disabled=false},1200)
   report('Google hesabını seç. Pencere kapandıysa tekrar deneyebilirsin.')
   try{await connect('google')}
   catch(e){if(attempt===loginAttempt)report(authMessage(e))}
   finally{clearTimeout(unlock);button.disabled=false}
  })
  $('accountActions').firstElementChild.id='googleLogin'
  if(!playerId)PatiFirebase.current?.().then(id=>{
   if(id&&$('googleLogin')&&dialog.open)add('Açık oturumla devam et',()=>connect('resume').catch(e=>report(authMessage(e))))
  })
  add('Giriş yap',()=>login())
  if(!playerId)add('Hesap oluştur',()=>login(true))


 }
 if(playerId){
  $('mail').textContent=session?.email||'Pati Evi hesabı'
  const uid=document.createElement('small')
  uid.textContent='Oyuncu ID · '+playerId
  uid.style.userSelect='text'
  $('mail').after(uid)
  if(isAdmin&&!expired)add('Yönetim paneli',()=>window.open('./admin.html','_blank','noopener'))
  if(!expired)add(conflict?'Kayıt seç':'Şimdi eşitle',()=>sync(true))
  if(localStorage['pati.backup.'+playerId])add('Yedek kaydı incele',()=>{
   const backup=JSON.parse(localStorage['pati.backup.'+playerId])
   if(!confirm(info(backup)+' kaydına dönülsün mü?'))return
   localStorage['pati.backup.'+playerId]=JSON.stringify(data)
   useSave(playerId,{...progressMeta,game:backup,dirty:true})
  })
  add('Çıkış yap',async()=>{
   if(pending)return report('Eşitleme bitince tekrar dene.')
   if(progressMeta.dirty&&!confirm('Bekleyen kayıt bu cihazda kalacak. Çıkılsın mı?'))return
   try{
    stopInbox?.();await api('logout')
    localStorage.removeItem(pref)
    localStorage.removeItem('pati.player')
    location.reload()
   }catch{report('Çıkış için bağlantını kontrol et.')}
  })
 }
}
async function localNotice(body,tag){
 if(!enabled()||!registration||Notification.permission!=='granted')return
 try{await registration.showNotification('Pati Evi',{body,tag,icon:'pati-192.png'})}catch{}
}
window.patiWake=p=>{
 if(!enabled())return
 localNotice(p.name+' uyandı!','wake-'+p.i)

}
function checkFood(){
 if(!enabled())return
 for(const p of data.pets){
  const hungry=p.v[0]-(Date.now()-p.time)/360000<=20
  const key=pref+'.food.'+p.i
  if(!hungry)localStorage.removeItem(key)
  else if(!localStorage[key]){
   localStorage[key]='1'
   localNotice(p.name+' acıktı. Mama zamanı!','food-'+p.i)
  }
 }
}
function notifications(){
 settingsPage('Bildirimler','<p id="notifyInfo"></p><button class="primary" id="toggleNotify"></button><p id="notifyResult" role="status"></p>',preferences)
 const info=$('notifyInfo'),btn=$('toggleNotify'),result=$('notifyResult')
 if(!registration||!('Notification' in window)||!registration.showNotification){
  info.textContent='Bildirimler için desteklenen bir tarayıcıda HTTPS veya yerel hesap sunucusunu kullan. iPhone’da oyunu ana ekrandan aç.'
  btn.remove();return
 }
 info.textContent='Oyun açıkken acıkma ve uyanma uyarıları alabilirsin.'
 btn.textContent=enabled()?'Bildirimleri kapat':'Bildirimleri aç'
 btn.onclick=async()=>{
  btn.disabled=true
  try{
   if(enabled()){
    localStorage.removeItem(pref)
   }else{
    if(await Notification.requestPermission()!=='granted'){result.textContent='Tarayıcı ayarlarında bildirim iznini aç.';return}
    localStorage[pref]='yes'
    localNotice('Acıkma ve uyanma uyarıları açık.','ready')
   }
   notifications()
  }catch{result.textContent='Bildirim ayarı değiştirilemedi. Bağlantıyı ve izinleri kontrol et.'}
  finally{btn.disabled=false}
 }
}
function updateGameFiles(){
 settingsPage('Güncellemeler','<p id="versionInfo">Yeni sürüm aranıyor…</p>',preferences)
 const msg=$('versionInfo')
 if(!registration){msg.textContent='Otomatik güncelleme HTTPS veya yerel hesap sunucusunda çalışır.';return}
 if(registration.waiting){
  msg.textContent='Yeni sürüm hazır. Tüm oyun pencereleri kapandığında otomatik uygulanır.'
  const btn=document.createElement('button')
  btn.className='primary';btn.textContent='Kaydet ve güncelle'
  btn.onclick=()=>{save();navigator.serviceWorker.addEventListener('controllerchange',()=>location.reload(),{once:true});registration.waiting?.postMessage('activate')}
  panel.append(btn)
 }else registration.update().then(()=>{
  msg.textContent=registration.installing?'Yeni sürüm indiriliyor.':'Oyun güncel. Güncellemeler otomatik denetlenir.'
 }).catch(()=>msg.textContent='Çevrimdışısın. Bağlanınca tekrar denenecek.')
}
function preferences(){showPreferences({account,transfer,notifications,updateGameFiles,enabled,registration,conflict,expired,status,portal:true})}
$('settings').onclick=preferences
if('serviceWorker' in navigator&&window.isSecureContext&&location.protocol!=='file:'){
 navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(reg=>{
  registration=reg
  reg.addEventListener('updatefound',()=>{
   const worker=reg.installing
   worker?.addEventListener('statechange',()=>{
    if(worker.state==='installed'&&navigator.serviceWorker.controller){
     tip('Yeni sürüm hazır. Ayarlar’dan güncelleyebilirsin.')
     if($('versionInfo'))setTimeout(updateGameFiles,100)
    }
   })
  })
  setInterval(()=>reg.update().catch(()=>{}),3600000)
 }).catch(()=>{})
}
window.addEventListener('online',()=>{sync();registration?.update().catch(()=>{})})
window.addEventListener('storage',e=>{
 if(e.key==='pati.player'&&localStorage.getItem(e.key)!==(playerId||null))location.reload()
})
document.addEventListener('visibilitychange',()=>{if(progressMeta.dirty||(!document.hidden&&(retry||remoteRev>progressMeta.rev)))sync()})
setInterval(()=>{if(!document.hidden&&(retry||inbox.length||remoteRev>progressMeta.rev||progressMeta.dirty))sync();checkFood()},30000)
sync()
})()

