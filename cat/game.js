const $=id=>document.getElementById(id)
const fresh=(i,name)=>({i,name,xp:0,v:[100,90,85],acc:0,time:Date.now(),born:Date.now(),trait:i%4})
let data
try{data=loadProgress()}catch{}
data??={pets:[fresh(0,'Tarçın')],active:0,money:120,owned:[0],motion:true}
const pet=()=>data.pets.find(p=>p.i===data.active)
const save=()=>{try{writeProgress(data)}catch{$('bubble').textContent='Kayıt yapılamadı'}}
const dialog=document.querySelector('dialog'),panel=$('panel'),footer=document.querySelector('footer')
const actions=[['bowl','Besle'],['yarn','Oyna'],['heart','Sev'],['moon','Uyut']]
const needs=['Tokluk','Mutluluk','Enerji']

function render(){
 if(!pet()){save();return}
 const p=pet()
 data.pets.forEach(decay)
 document.body.classList.toggle('still',!data.motion)
 $('cat').innerHTML=kitty(p.i,false,p.acc)
 $('profile').innerHTML=kitty(p.i,true,p.acc)+'<div><strong></strong><small>Sv. '+(1+Math.floor(p.xp/100))+'<meter min="0" max="100" value="'+p.xp%100+'"></meter></small></div>'
 $('profile').querySelector('strong').textContent=p.name
 $('coins').title=data.money+' altın'
 $('coins').innerHTML=icon('coin')+(data.money>=10000&&innerWidth<=760?new Intl.NumberFormat('tr-TR',{notation:'compact',maximumFractionDigits:1}).format(data.money):data.money)+'<b>+</b>'
 $('stats').innerHTML=p.v.map((v,i)=>`<div title="${needs[i]} %${Math.round(v)}">${icon(['fish','heart','bolt'][i])}<span><i style="width:${v}%"></i></span></div>`).join('')
 $('profile').querySelector('div').insertAdjacentHTML('beforeend','<small>'+stage(p)+' · '+traits[p.trait]+'</small>')
 $('stats').classList.toggle('hungry',p.v[0]<=20)
 save()
}
$('settings').innerHTML=icon('gear')
$('cats').innerHTML=icon('cats')+'Kedilerim'
$('shop').innerHTML=icon('shop')+'Mağaza'
footer.innerHTML=actions.map(([k,n])=>'<button>'+icon(k)+n+'</button>').join('')
let timer, busy=false
function greet(){
 if(!pet())return
 const p=pet(),min=Math.min(...p.v)
 $('bubble').innerHTML=p.v[0]<=20?'Acıktım!':min<25&&p.v.indexOf(min)!==0?['Acıktım!','Oynayalım mı?','Uykum geldi…'][p.v.indexOf(min)]:((p.bond||0)>=200?'En iyi dostum! ':(p.bond||0)>=100?'Seni özledim! ':'Miyav! ')+icon('heart')
}
function speak(msg){
 clearTimeout(timer)
 $('bubble').textContent=msg
 timer=setTimeout(greet,2800)
}
function legacyAct(a){
 if(busy)return
 const p=pet()
 decay(p)
 if(a===1&&p.v[2]<10)return speak('Önce biraz uyuyayım…')
 const j=[0,1,1,2][a]
 const full=p.v[j]===100
 p.v[j]=a===0?100:Math.min(100,p.v[j]+[30,28,12,45][a])
 if(a===1){p.v[2]-=10}
 const xp=full&&a!==1?2:10
 const level=p.xp%100+xp>=100
 p.xp+=xp
 data.money+=xp/2+(level?30:0)
 if(a!==3)catSound.play(a===2?'purr':'meow',p)
 journal.record(a,[p])
 render()
 busy=true
 $('cat').className=['eat','play','love','sleep'][a]
 speak(level?'Seviye atladım! +30 🪙':['Nefis!','Yuppi!','Mırrr…','Zzz…'][a])
 const f=document.createElement('div')
 const prop=document.createElement('div')
 if(a===0||a===1){
 prop.className=a===0?'food':'ball'
 prop.innerHTML=icon(actions[a][0])
 $('pet').append(prop)
 }
 f.className='reward'
 f.innerHTML=icon(actions[a][0])+'+'+xp+' XP'
 $('pet').append(f)
 setTimeout(()=>{busy=false;$('cat').className='';f.remove();prop.remove()},a===3?2400:1400)
}
Array.from(footer.children).forEach((el,i)=>el.onclick=()=>act(i))
$('cat').onclick=()=>act(2)
function openPanel(title,body){
 panel.classList.remove('prefs')
 $('close').hidden=!pet();panel.innerHTML='<h2>'+title+'</h2>'+body
 if(!dialog.open)dialog.showModal()
 panel.scrollTop=0
}
$('close').onclick=()=>dialog.close()
dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
function select(i){
 if(i!==data.active&&data.place>=8)changePlace(data.returnPlace??1)
 const changed=i!==data.active
 busy=false;$("cat").className="";data.active=i;dialog.close();render();clearTimeout(timer);greet()
 if(changed)catSound.play('meow',pet())
}
function list(){
 openPanel('Kedilerim','<p>'+data.pets.length+' / '+breeds.length+' kedi sahiplendin</p><div class="grid">'+breeds.map(([breed],i)=>{
 const p=data.pets.find(p=>p.i===i)
 return `<button>${kitty(i,true,p?.acc)}<strong>${breed}</strong><small></small><b>${p?i===data.active?'Seçili':'Seç':'Sahiplen'}</b></button>`
 }).join('')+'</div>')
 panel.querySelectorAll('button').forEach((b,i)=>{
 const p=data.pets.find(p=>p.i===i)
 b.querySelector('small').textContent=p?p.name+' · ♥ '+(journal.rank(p)+1)+(p.v[0]<=20?' · Acıktım!':''):breeds[i][1]
 b.onclick=()=>p?select(i):namePet(i)
 if(p){
 const card=document.createElement('div'),remove=document.createElement('button')
 card.className='ownedCat'
 b.replaceWith(card);card.append(b,remove)
 remove.className='removeCat';remove.textContent='Kaldır'
 remove.setAttribute('aria-label',p.name+' adlı kediyi kaldır')
 remove.onclick=()=>confirmRemove(p)
 }
 })
}
function confirmRemove(p){
 openPanel('Kediyi kaldır?', '<div class="details">'+kitty(p.i,true,p.acc)+'<p></p><button class="primary" id="cancelRemove">Vazgeç</button><button class="primary" id="removePet">Kaldır</button></div>')
 panel.querySelector('p').textContent=p.name+' evden ayrılacak. Bu kedinin seviyesi ve ilerlemesi silinecek. Aynı ırkı daha sonra yeniden sahiplenebilirsin.'
 $('cancelRemove').onclick=list
 $('removePet').onclick=()=>{
 data.pets=data.pets.filter(q=>q!==p)
 if(p.i===data.active&&data.place>=8)changePlace(data.returnPlace??1)
 if(p.i===data.active)data.active=data.pets[0]?.i??null
 clearTimeout(timer);busy=false;render();greet();list()
 }
}
dialog.addEventListener('close',()=>{if(!pet())list()})
function namePet(i,p){
 openPanel(breeds[i][0],`<form>${kitty(i,false,p?.acc)}<label>Kedinin adı<input maxlength="14" required></label><button class="primary">${p?'Kaydet':'Sahiplen'}</button><button type="button" id="back">Geri</button></form>`)
 const input=panel.querySelector('input')
 input.value=p?.name||breeds[i][1]
 $('back').onclick=p?profile:list
 panel.querySelector('form').onsubmit=e=>{
 e.preventDefault()
 if(!input.value.trim()){input.value='';input.reportValidity();return}
 if(data.pets.some(q=>q.i===i&&q!==p))return select(i)
 if(p)p.name=input.value.trim()
 else data.pets.push(fresh(i,input.value.trim()))
 select(i);if(!p)speak('Yeni evimi sevdim!')
 }
}
function profile(){
 const p=pet()
 openPanel(breeds[p.i][0],`<div class="details">${kitty(p.i,true,p.acc)}<h3></h3>Seviye ${1+Math.floor(p.xp/100)} · ${p.xp%100}/100 XP<p>${needs.map((n,j)=>n+' %'+Math.round(p.v[j])).join(' · ')}</p><button class="primary">Adını değiştir</button></div>`)
 panel.querySelector('h3').textContent=p.name;lifePanel(p)
 panel.querySelector('h3').after(journal.card(p))
 panel.querySelector('button').onclick=()=>namePet(p.i,p)
}
$('profile').onclick=profile
$('cats').onclick=list
$('shop').onclick=$('coins').onclick=shop
render();greet();if(!pet())list()
setInterval(()=>{if(!busy&&!dialog.open){render();greet()}},60000)



