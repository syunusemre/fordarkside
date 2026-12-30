(()=>{
const el=id=>document.getElementById(id),api=window.PatiFirebase
const catsCatalog=items.concat(extras.map(x=>x[0]))
const num=n=>n.toLocaleString('tr-TR')
const stamp=t=>new Date(t).toLocaleString('tr-TR',{dateStyle:'short',timeStyle:'short'})
const pets=p=>Array.isArray(p.game?.pets)?p.game.pets.filter(c=>Number.isInteger(c?.i)&&breeds[c.i]&&typeof c.name==='string').slice(0,breeds.length):[]
let names=catsCatalog,arc
el('pool').onchange=()=>{
 arc=arcadeCatalog[el('pool').value]
 names=arc?.names||catsCatalog
 el('search').value=''
 el('search').placeholder=arc?'Oyuncu ID ara':'Oyuncu ID veya kedi adı ara'
 all=[];choose(null);load()
}
let all=[],selected,busy=false,seq=0
window.addEventListener('pagehide',()=>{el('desk').hidden=true})
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
el('mascot').innerHTML=kitty(0,true)
el('login').onclick=async()=>{
 el('login').disabled=true
 try{
  await api.enter()
  el('gate').hidden=true
  el('desk').hidden=el('exit').hidden=false
  await load()
 }catch(e){
  el('notice').textContent=e.code==='permission-denied'?'Bu Google hesabının yönetici yetkisi yok.':'Giriş tamamlanamadı. Bağlantıyı ve açılır pencere iznini kontrol et.'
  await api?.leave().catch(()=>{})
 }finally{el('login').disabled=false}
}
el('exit').onclick=()=>{el('desk').hidden=true;api.leave().finally(()=>location.reload())}
function row(tag,cat,title,sub){
 const node=document.createElement(tag),text=document.createElement('div'),line=document.createElement('span')
 node.className='row'
 if(cat)node.innerHTML=kitty(cat.i,true)
 text.textContent=title
 line.textContent=sub
 text.append(line);node.append(text)
 return node
}
async function load(id=selected?.id){
 el('pool').disabled=el('refresh').disabled=true
 el('totals').textContent='Bulut kayıtları yükleniyor…'
 try{
  all=await api.players()
  el('totals').textContent=all.length+' oyuncu · '+(arc?'':all.reduce((s,p)=>s+pets(p).length,0)+' kedi · ')+num(all.reduce((s,p)=>s+(Number.isFinite(p.game?.money)?p.game.money:0),0))+' altın'
  choose(all.find(p=>p.id===id))
 }catch{el('totals').textContent='Kayıtlar alınamadı. Bağlantıyı kontrol edip yenile.'}
 finally{el('pool').disabled=el('refresh').disabled=false}
}
function list(){
 const term=el('search').value.trim().toLocaleLowerCase('tr')
 el('list').replaceChildren()
 for(const p of all){
  const cats=pets(p)
  if(![p.id,...cats.map(c=>c.name)].some(s=>s.toLocaleLowerCase('tr').includes(term)))continue
  const btn=row('button',cats[0],arc?'Rekor · '+(Number(p.game?.best)||0):cats.map(c=>c.name).join(', ')||'Kedisiz kayıt',p.id.slice(0,9)+'… · '+(Number.isFinite(p.game?.money)?num(p.game.money)+' altın':'Geçersiz kayıt'))
  btn.classList.toggle('active',p===selected)
  btn.disabled=busy
  btn.onclick=()=>{choose(p);if(innerWidth<=700)el('detail').scrollIntoView({block:'start'})}
  el('list').append(btn)
 }
 if(!el('list').childElementCount)el('list').textContent='Oyuncu bulunamadı.'
}
async function choose(p){
 const token=++seq
 selected=p
 list()
 el('detail').hidden=!p
 if(!p)return
 el('uid').textContent=p.id
 el('result').textContent=''
 const valid=Number.isFinite(p.game?.money)&&Array.isArray(p.game.owned)
 el('updated').textContent=valid?num(p.game.money)+' altın · Son kayıt '+stamp(p.updated):'Kayıt okunamadı'
 el('pets').replaceChildren(...pets(p).map(c=>row('div',c,c.name,breeds[c.i][0]+' · Sv. '+(1+Math.floor((Number.isFinite(c.xp)?c.xp:0)/100)))))
 if(arc&&valid)el('pets').replaceChildren(row('div',null,'Rekor · '+(Number(p.game.best)||0),(Number(p.game.runs)||0)+' oyun · '+(Number(p.game.wins)||0)+' zafer · '+(p.game.owned.length-1)+' kaplama'))
 el('gift').hidden=!valid
 el('send').disabled=true
 el('kind').length=1
 el('kind').value='0'
 el('kind').onchange()
 el('log').textContent='Yükleniyor…'
 try{
  const log=await api.historyFor(p.id)
  if(token!==seq)return
  el('log').textContent=log.length?'':'Henüz hediye gönderilmedi.'
  for(const r of log){
   const line=document.createElement('div')
   line.textContent=stamp(r.sent.toMillis())+' · '+(names[r.item]&&r.item?names[r.item]:num(r.coins)+' altın')+' · '+(r.received?'Teslim edildi':'Bekliyor')
   el('log').append(line)
  }
  if(valid)names.forEach((name,i)=>{
   if(!i)return
   const opt=new Option(arc?'Kaplama · '+name:slots[slotOf(i)]+' · '+name,String(i))
   opt.disabled=p.game.owned.includes(i)||log.some(r=>r.item===i)
   if(opt.disabled)opt.text+=' ✓'
   el('kind').add(opt)
  })
  el('send').disabled=false
 }catch{if(token===seq)el('log').textContent='Geçmiş alınamadı. Yenile ve tekrar dene.'}
}
el('refresh').onclick=()=>load()
el('search').oninput=()=>choose(null)
el('kind').onchange=()=>{el('quantity').hidden=el('amount').disabled=el('kind').value!=='0'}
el('gift').onsubmit=async e=>{
 e.preventDefault()
 const p=selected,item=Number(el('kind').value),coins=item?0:Number(el('amount').value)
 const label=item?names[item]:num(coins)+' altın'
 if(!p||busy||el('send').disabled||!confirm('Oyuncu '+p.id+'\n'+label+' gönderilsin mi?'))return
 busy=true
 el('send').disabled=el('pool').disabled=el('search').disabled=el('refresh').disabled=true
 list()
 el('result').textContent='Gönderiliyor…'
 try{
  await api.send(p.id,coins,item)
  await choose(p)
  el('result').textContent=label+' gönderildi. Oyun eşitlendiğinde teslim edilecek.'
 }catch(e){
  el('result').textContent=e.message==='duplicate'?'Ürün zaten alınmış veya gönderilmiş.':'Gönderim doğrulanamadı. Tekrar denemeden önce geçmişi yenile.'
 }finally{
  busy=false
  el('pool').disabled=el('search').disabled=el('refresh').disabled=false
  list()
 }
}
})()
