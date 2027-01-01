const portraitUI=matchMedia('(orientation:portrait) and (max-width:760px),(orientation:portrait) and (pointer:coarse)')
const decorButton=$('decorate')
decorButton.insertAdjacentHTML('afterbegin',svg('<path fill="#ee9477" d="M11 31V18Q11 10 19 10H45Q53 10 53 18V31L46 44H18Z"/><path fill="#ffb793" d="M5 28Q13 22 18 31V38H46V31Q51 22 59 28V49H5Z"/><path d="M11 50V56M53 50V56M32 14V35"/>'))
function mobileLayout(){
 if(portraitUI.matches)document.querySelector('nav').append(decorButton)
 else $('cameraTools').before(decorButton)
}
mobileLayout()
portraitUI.addEventListener('change',mobileLayout)
let installPrompt
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e})
const settingsArt={
 motion:'<path fill="#ff8e73" d="M19 18 Q19 11 26 15 L50 29 Q55 32 50 36 L26 51 Q19 55 19 47Z"/><path d="M6 23h6M2 32h10M6 41h6"/>',
 screen:'<rect x="7" y="10" width="50" height="41" rx="9" fill="#a8ddf7"/><path d="M17 26v-7h8m14 0h8v7m0 9v7h-8m-14 0h-8v-7"/>',
 bell:'<circle cx="32" cy="49" r="8" fill="#ff996c"/><circle cx="32" cy="11" r="5" fill="#ffba56"/><path fill="#ffce59" d="M10 45q7-6 7-17a15 15 0 0130 0q0 11 7 17v2H10Z"/><path d="M25 22l-2 6" stroke="#fff7cf"/>',
 save:'<path fill="#89d8bc" d="M15 46a12 12 0 01-1-24A18 18 0 0149 21a13 13 0 010 25Z"/><path d="M24 54V30l-6 6m22-6v24l6-6"/>',
 update:'<path fill="#bca6ee" d="M9 32A23 23 0 0149 16l5-5v18H36l6-6a13 13 0 00-23 9Zm46 2a23 23 0 01-40 16l-5 5V37h18l-6 6a13 13 0 0023-9Z"/>',
 book:'<path fill="#ffacbd" d="M6 13Q19 8 32 17Q45 8 58 13V51Q45 46 32 55Q19 46 6 51Z"/><path d="M32 18v35M14 24l10 2m-10 8 10 2m16-10 10-2m-10 12 10-2"/>',
 games:'<path fill="#a4dbfa" d="M21 14H43Q55 14 59 46Q58 56 49 51L41 43H23L15 51Q6 56 5 46Q9 14 21 14Z"/><path d="M14 29h13m-6-7v14"/><circle cx="40" cy="32" r="3" fill="#ff907f"/><circle cx="47" cy="25" r="3" fill="#ffcf55"/>',
 install:'<rect x="15" y="4" width="34" height="56" rx="6" fill="#b1e8b3"/><path d="M32 15v23l-9-9m9 9 9-9M29 51h6"/>'
}
function settingsPage(title,body,back){
 openPanel(title,body)
 panel.classList.add('prefs')
 const heading=panel.querySelector('h2')
 const btn=document.createElement('button')
 btn.type='button';btn.id='prefsBack';btn.setAttribute('aria-label','Geri')
 btn.textContent='‹';btn.onclick=back
 heading.prepend(btn)
}
function showGuide(){
 const entries=[
 ['Lazeri nasıl kullanırım?', 'Lazer düğmesine dokun. Parmağını zeminde basılı tutarak ışığı gezdir. Bıraktığında ışık söner. Kamerayı ve normal kontrolleri geri getirmek için Bitir’e dokun. İlk yakalama Oyna görevini ilerletir.'],
 ['Bakım ve veteriner nerede?', 'Bakım menüsünde tarama, banyo veya pati bakımını seç. Küvette sünger, duş ve havluyu sırayla gövdesinde gezdir. Mekânlar menüsünden Pati Kliniği’ne git ve muayenede işaretli yerlere dokun.'],
 ['Görevler ve dostluk nasıl ilerler?', 'Üstteki görev panosundan her gün üç görev alırsın. Görevi tamamlayınca altınına dokun. Gün değişince alınmayan ödüller silinir. Toplu bakım görevi bir kez ilerletir. Her kedi beslenince 3, oynayınca 4, sevilince 5, uyutulunca 2 dostluk puanı kazanır. Dostluk arttıkça yavaş göz kırpma ve özel selamlar açılır.'],
 ['Kedimi nasıl yönlendiririm?', 'Tekli modda bir kedi seç ve gideceği yere dokun. Toplu modda bütün kediler komutu uygular. Bir kediyi ayrı hareket ettirmek için sürükle. Tek Kedi modunda yalnızca seçtiğin kediyi görürsün.'],
 ['Kamerayı nasıl kullanırım?', 'Boş bir yerde sürükleyerek etrafına bak. İki parmakla veya fare tekerleğiyle yakınlaş. Yuvarlak ok kamerayı başlangıç açısına döndürür.'],
 ['Birlikte nasıl oynarlar?', 'Toplu modda Oyna ile kedileri topun peşine gönder. Bir kediyi diğerinin üzerine sürüklediğinde birbirlerini temizlerler. Toplu modda Uyut ile yan yana uyurlar.'],
 ['Bakım ve büyüme nasıl çalışır?', 'Besle, Oyna ve Uyut ile ihtiyaçlarını karşıla. Her 100 XP bir seviye ve 30 altın kazandırır. Profilde büyüme aşamasını görebilir ve karakteri değiştirebilirsin.'],
 ['Evi nasıl düzenlerim?', 'Dekor menüsünden bir mobilya seç ve planda yerleştireceğin noktaya dokun. Kat değiştirmek için merdivene, dışarı çıkmak için kapıya dokun. Keşfet haritasından da hedef seçebilirsin.'],
 ['Aksesuarları nasıl takarım?', 'Mağazada baş, göz, gövde, boyun ve patiler için ayrı eşya seçebilirsin. Aldığın mama kabı beslerken görünür.'],
 ['Başka cihazda nasıl oynarım?', 'Önce ilerlemenin olduğu cihazda Hesabım bölümünden giriş yap. Eşitlendi yazısını görünce diğer cihazda aynı hesabı aç. Misafir kaydını taşımak için Kayıt aktar bölümünü kullan.']
 ]
 settingsPage('Oyun rehberi','<section id="guide">'+entries.map(([q,a])=>'<details><summary>'+q+'</summary><p>'+a+'</p></details>').join('')+'</section>',()=>$('settings').click())
}
function showPreferences({account,transfer,notifications,updateGameFiles,enabled,registration,conflict,expired,status,portal}){
 openPanel('Ayarlar','<div id="prefsMain"></div>')
 panel.classList.add('prefs')
 const root=$('prefsMain')
 const profile=document.createElement('button')
 profile.id='prefsProfile'
 profile.innerHTML='<span class="portrait">'+kitty(pet()?.i??0,true,pet()?.acc??0)+'</span><span class="profileText"><strong>Hesabım</strong><small id="prefsStatus"></small></span><span class="forward" aria-hidden="true">›</span>'
 profile.onclick=account
 root.append(profile)
 $('prefsStatus').textContent=conflict?'İki kayıt var · Kayıt seç':expired?'Tekrar giriş yap':!playerId?'Misafir · Kayıt bu cihazda':progressMeta.dirty?'Eşitleme bekleniyor':status
 let box
 function group(label){
  box=document.createElement('section')
  box.className='prefGroup'
  box.innerHTML='<h3>'+label+'</h3><div></div>'
  root.append(box);box=box.lastElementChild
 }
 function row(key,name,run,note=''){
  const b=document.createElement('button')
  b.className='prefRow';b.id='pref-'+key
  b.innerHTML=svg(settingsArt[key])+'<span>'+name+'</span>'+(note?'<small>'+note+'</small>':'')+'<b aria-hidden="true">›</b>'
  b.onclick=run;box.append(b)
  return b
 }
 group('Oyun')
 settingsArt.audio='<path fill="#8ad2c6" d="M6 23H17L33 10V54L17 41H6Z"/><path d="M41 22q11 10 0 20m8-28q19 18 0 36"/>'
 row('audio','Kedi sesleri',catSound.settings,catSound.volume?'%'+Math.round(catSound.volume*100):'Kapalı')
 if(renderer){
  settingsArt.visual='<circle cx="32" cy="32" r="15" fill="#ffcf58"/><path d="M32 3v8m0 42v8M3 32h8m42 0h8M12 12l5 5m30 30 5 5M12 52l5-5m30-30 5-5"/>'
  settingsArt.photo='<path fill="#94d5bd" d="M5 21Q5 16 12 16H21L25 10H39L43 16H52Q59 16 59 22V48Q59 54 52 54H12Q5 54 5 48Z"/><circle cx="32" cy="34" r="13" fill="#fff8ce"/><circle cx="32" cy="34" r="7" fill="#90c9ee"/>'
  row('games','Oynanış',()=>studio.settings(true)).id='pref-gameplay'
  row('visual','Görüntü ve kamera',()=>studio.settings(),studio.quality[studio.prefs.quality])
  if(pet())row('photo','Fotoğraf modu',studio.enter)
 }
 const toggle=row('motion','Animasyonlar',()=>{
  data.motion=!data.motion
  toggle.setAttribute('aria-checked',data.motion)
  render()
 })
 toggle.setAttribute('role','switch');toggle.setAttribute('aria-checked',data.motion)
 toggle.lastElementChild.className='prefSwitch';toggle.lastElementChild.textContent=''
 row('bell','Bildirimler',notifications,enabled()&&window.Notification?.permission==='granted'?'Açık':'Kapalı')
 if(document.fullscreenEnabled)row('screen',document.fullscreenElement?'Tam ekrandan çık':'Tam ekran',async()=>{
  dialog.close()
  try{if(document.fullscreenElement)await document.exitFullscreen()
  else await document.documentElement.requestFullscreen()}catch{tip('Tam ekran açılamadı.')}
 })
 if(installPrompt)row('install','Uygulamayı yükle',async()=>{
  const prompt=installPrompt;installPrompt=null;dialog.close();await prompt.prompt()
 })
 group('Kayıt ve yardım')
 row('save','Kayıt aktar',transfer)
 row('update','Güncellemeler',updateGameFiles,registration?.waiting?'Yeni sürüm':'')
 row('book','Oyun rehberi',showGuide)
 if(portal){
  const games=row('games','Tüm oyunlar',()=>{save();location.href='../'})
  root.append(games)
 }
}
world.addEventListener('contextmenu',e=>e.preventDefault())
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden){render();greet();last=performance.now()}
})
