// Keep daily progress and each cat's bond inside the existing game save.
const journal=(()=>{
 const levels=['Yeni tanıştık','Arkadaş','Yakın arkadaş','Can dostu','Ayrılmaz ikili']
 const steps=[0,15,45,100,200]
 const titles=['Mama vakti','Oyun arkadaşı','Sevgi dolu','Tatlı rüyalar']
 const verbs=['Besle','Oyna','Sev','Uyut']
 const activeDay=()=>{
  const d=new Date()
  return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate()
 }
 function tasks(day){
  const a=day%4
  return [[a,a===0||a===3?1:2,10],[(a+1)%4,1,10],[(a+2)%4,[1,2,3,1][(a+2)%4],15]]
 }
 function safe(d){
  return d&&Number.isInteger(d.day)&&Array.isArray(d.count)&&Array.isArray(d.taken)&&d.count.length===3&&d.taken.length===3&&
   d.count.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=tasks(d.day)[i][1])&&d.taken.every(v=>typeof v==='boolean')
 }
 function today(){
  const day=activeDay()
  return safe(data.daily)&&day===data.daily.day?data.daily:{day,count:[0,0,0],taken:[false,false,false]}
 }
 const bond=p=>Number.isInteger(p.bond)&&p.bond>=0&&p.bond<=200?p.bond:0
 const rank=p=>steps.filter(n=>n<=bond(p)).length-1
 const btn=document.createElement('button')
 btn.id='daily';btn.title='Günlük görevler';btn.setAttribute('aria-label',btn.title)
 btn.innerHTML=svg('<path fill="#a6ddc1" d="M13 10H51Q56 10 56 16V53Q56 59 50 59H14Q8 59 8 53V16Q8 10 13 10Z"/><rect x="15" y="16" width="34" height="36" rx="3" fill="#fffbe5"/><rect x="22" y="5" width="20" height="13" rx="5" fill="#ffc665"/><path d="M21 32l3 3 6-8m-9 16 3 3 6-8m5-6h8m-8 11h8"/>')+'<span>Görevler</span><b></b>'
 $('coins').before(btn)
 function badge(){
  const d=today(),ready=tasks(d.day).filter(([,n],i)=>!d.taken[i]&&d.count[i]>=n).length
  btn.lastChild.textContent=ready||''
  btn.setAttribute('aria-label',btn.title+(ready?' · '+ready+' ödül hazır':''))
 }
 function record(action,pets){
  if(!pets.length)return ''
  const d=data.daily=today()
  let text='',points=0
  for(const p of pets){
   const old=rank(p),start=bond(p)
   p.bond=Math.min(200,start+[3,4,5,2][action])
   points+=p.bond-start
   if(rank(p)>old)text=' · '+levels[rank(p)]+'!'
  }
  tasks(d.day).forEach(([act,n],i)=>{
   if(act===action&&d.count[i]<n&&++d.count[i]===n)text+=' · Ödül hazır!'
  })
  badge()
  return (points?' · +'+points+' ♥':'')+text
 }
 function card(p){
  const r=rank(p),next=steps[r+1],box=document.createElement('section')
  box.className='bond'
  box.innerHTML='<div>'+icon('heart')+'<strong></strong><b>'+bond(p)+' / '+(next||200)+'</b></div><progress value="'+bond(p)+'" max="'+(next||200)+'"></progress><small></small>'
  box.querySelector('strong').textContent=levels[r]
  box.querySelector('small').textContent=next?levels[r+1]+' için '+(next-bond(p))+' puan kaldı.':'En yüksek dostluk seviyesine ulaştınız!'
  return box
 }
 function show(){
  const d=today(),p=pet();badge()
  settingsPage('Günlük görevler','<div id="journal"><div id="friend"></div><p id="dayNote"></p><div id="tasks"></div><p id="claimNote" role="status"></p></div>',()=>dialog.close())
  if(p){
   const name=document.createElement('strong');name.textContent=p.name+' ile dostluğun'
   $('friend').append(name,card(p))
  }
  $('dayNote').textContent=d.taken.filter(Boolean).length+' / 3 ödül alındı · Gece yarısı yenilenir'
  tasks(d.day).forEach(([a,n,gold],i)=>{
   const row=document.createElement('div'),ready=d.count[i]>=n
   row.className='task'
   row.innerHTML=icon(actions[a][0])+'<div><strong>'+titles[a]+'</strong><small>'+verbs[a]+' · '+d.count[i]+' / '+n+'</small><progress max="'+n+'" value="'+d.count[i]+'"></progress></div><button></button>'
   const claim=row.querySelector('button')
   claim.disabled=d.taken[i]||!ready
   claim.textContent=d.taken[i]?'✓ Alındı':(ready?'Al · ':'')+gold+' altın'
   claim.onclick=()=>{
    const now=today()
    if(now.day!==d.day||now.taken[i]||now.count[i]<n)return show()
    claim.disabled=true
    now.taken[i]=true;data.money+=gold;render();badge();show()
    $('claimNote').textContent='+'+gold+' altın kazandın!'
   }
   $('tasks').append(row)
  })
  $('claimNote').textContent='Besle, oyna, sev ve uyut. Her bakım kedinle dostluğunu güçlendirir.'
 }
 btn.onclick=show
 let day=activeDay()
 const refresh=()=>{
  badge()
  if(day!==activeDay()){
   day=activeDay()
   if(dialog.open&&$('journal'))show()
  }
 }
 document.addEventListener('visibilitychange',refresh);setInterval(refresh,15000);badge()
 return {record,card,rank,show,levels,safe}
})()
