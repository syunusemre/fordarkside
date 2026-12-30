const $=id=>document.getElementById(id),kind=document.body.dataset.game,meta=arcadeCatalog[kind],api=window.PatiFirebase
const prices=[0,50,90,140,200,350],blank=()=>({money:0,owned:[0],skin:0,best:0,runs:0,wins:0,seen:[]})
let uid,key,profile=blank(),pendingOps=[],busy=false,inbox=[],noticeTimer,linked=false,ready=false,stop,admin=false
function toast(text){
 ($('panel').open?$('panel'):document.body).append($('toast'))
 $('toast').textContent=text;$('toast').hidden=false;clearTimeout(noticeTimer)
 noticeTimer=setTimeout(()=>$('toast').hidden=true,2600)
}
function modal(title,locked=false){
 $('heading').textContent=title;$('content').replaceChildren();$('close').hidden=locked
 if(!$('panel').open)$('panel').showModal()
}
function add(text,handler,cls=''){
 const n=document.createElement(handler?'button':'p')
 n.textContent=text;n.className=cls
 if(handler)n.onclick=handler
 $('content').append(n);return n
}
$('close').onclick=()=>$('panel').close()
function apply(g,o){
 if(g.seen.includes(o.id))return
 if(o.type==='run'){
  g.runs++;g.wins+=Number(o.win);g.best=Math.max(g.best,o.score);g.money+=o.gold
 }else if(o.type==='skin'){
  if(!g.owned.includes(o.skin)){
   if(g.money<prices[o.skin])return
   g.money-=prices[o.skin];g.owned.push(o.skin)
  }
  g.skin=o.skin
 }else if(o.item&&!g.owned.includes(o.item))g.owned.push(o.item)
 else g.money+=o.coins||prices[o.item]
 g.seen=[...g.seen.slice(-99),o.id]
}
function paint(){
 $('best').textContent='Rekor · '+profile.best
 $('wallet').textContent='● '+profile.money
 $('account').textContent=uid?(linked?'Hesabım':'Eşitle'):'Giriş yap'
 try{localStorage[key]=JSON.stringify({profile,pendingOps})}catch{toast('Cihazda kayıt için alan yok')}
}
function commit(o){
 o.id=crypto.randomUUID();apply(profile,o)
 if(uid)pendingOps.push(o)
 paint();syncProfile()
}
async function syncProfile(){
 if(!uid||busy||!navigator.onLine)return
 busy=true
 const batch=pendingOps.slice(),gift=inbox[0]
 try{
  const rec=await api.call('load',{},uid,rev=>{if(rev>lastRev&&!busy)syncProfile()})
  const g=rec.game||blank()
  for(const op of batch)apply(g,op)
  if(gift)apply(g,{...gift,id:'gift-'+gift.id})
  lastRev=rec.rev
  if(batch.length||gift||!rec.game){
   const out=await api.call('save',{rev:rec.rev,game:g,reward:gift?.id},uid)
   lastRev=out.rev
  }
  pendingOps.splice(0,batch.length)
  if(gift){
   inbox=inbox.filter(v=>v.id!==gift.id)
   toast('Hediye geldi! '+(gift.item?meta.names[gift.item]:gift.coins+' altın'))
  }
  profile=g;pendingOps.forEach(o=>apply(profile,o));linked=true
  if(!stop)stop=api.observe(uid,l=>{inbox=l;if(l.length)syncProfile()},()=>{stop=null;linked=false})
 }catch(e){
  linked=false
  if(e.status===409)setTimeout(syncProfile,650)
 }finally{busy=false;paint();if(linked&&(pendingOps.length||inbox.length))setTimeout(syncProfile,100)}
}
let lastRev=0
async function initProfile(){
 try{uid=await api?.current()}catch{}
 key='arcade.'+kind+'.'+(uid||'guest')
 try{const cached=JSON.parse(localStorage[key]);if(cached){profile=cached.profile;pendingOps=cached.pendingOps}}catch{}
 ready=true;paint();syncProfile()
 if(uid)api.authorized().then(()=>admin=true).catch(()=>{})
}
window.addEventListener('offline',()=>{linked=false;if(ready)paint()})
window.addEventListener('online',syncProfile)
window.addEventListener('storage',e=>{if(e.key==='pati.player'&&uid&&e.newValue!==uid)location.reload()})
setInterval(()=>{if(!document.hidden&&(!linked||inbox.length||pendingOps.length))syncProfile()},25000)
$('account').onclick=()=>{
 modal('Hesabım')
 if(uid){
  add('Oyuncu ID · '+uid).style.cssText='user-select:text;overflow-wrap:anywhere'
  add(linked&&!pendingOps.length?'Bulut kaydı eşitlendi.':'Cihazdaki kayıt eşitleme bekliyor.')
  add(profile.runs+' oyun · '+profile.wins+' zafer')
  add('Şimdi eşitle',async()=>{await syncProfile();toast(linked?'Eşitlendi':'Bağlantıyı kontrol et')})
  if(admin)add('Yönetim paneli',()=>window.open('../cat/admin.html','_blank','noopener'))
  add('Tüm oyunlardan çık',async()=>{
   if(busy||pendingOps.length)return toast('Önce eşitlemenin bitmesini bekle.')
   stop?.();await api.leave();localStorage.removeItem('pati.player');location.reload()
  })
 }else{
  add('Misafir ilerlemen bu cihazda kalır. Google ile giriş yaptığında hesabının ayrı kaydı açılır.')
  add('Google ile giriş yap',async e=>{
   e.currentTarget.disabled=true
   try{await api.call('google');location.reload()}catch{toast('Giriş tamamlanamadı. Bağlantını kontrol et.');e.target.disabled=false}
  },'cta')
 }
}
$('shop').onclick=$('wallet').onclick=()=>{
 if(!ready)return
 modal(kind==='orbit'?'Hangar':'Garaj')
 add(profile.money+' altın · Kaplama seç')
 meta.names.forEach((name,i)=>{
  const owned=profile.owned.includes(i)
  const b=add(name+'  ·  '+(profile.skin===i?'Seçili':owned?'Kullan':prices[i]+' altın'),()=>{
   if(!owned&&!confirm(name+' için '+prices[i]+' altın harcansın mı?'))return
   commit({type:'skin',skin:i});$('panel').close()
  },'skin')
  b.style.setProperty('--paint',meta.colors[i]);b.disabled=profile.skin===i||(!owned&&profile.money<prices[i])
 })
}
initProfile()
