const liked=g=>g===catalog[0]?saved:localStorage['favorite.'+g.url.split('/')[1]]==='yes'
const catalog=[
 {name:'Pati Evi',type:'Simülasyon',image:'bahce.jpg',url:'./cat/'},
 {name:'Yıldız Rotası',type:'Uzay macerası',image:'orbit.svg',url:'./orbit/'},
 {name:'Neon Ralli',type:'Yarış',image:'rally.svg',url:'./rally/'}
]
const $=id=>document.getElementById(id),input=document.querySelector('input')
let favorites=false,saved=false
try{saved=localStorage.getItem('favorite.cat')==='yes'}catch{}
const icon=name=>'<svg aria-hidden="true"><use href="#'+name+'"/></svg>'
function render(){
 const q=input.value.trim().toLocaleLowerCase('tr')
 $('featured').hidden=favorites||!!q
 $('games').setAttribute('aria-pressed',!favorites)
 $('favs').setAttribute('aria-pressed',favorites)
 $('title').textContent=q?'Arama sonuçları':favorites?'Favorilerim':'Tüm oyunlar'
 const matches=catalog.filter(g=>(!favorites||liked(g))&&(g.name+' '+g.type).toLocaleLowerCase('tr').includes(q))
 $('cards').innerHTML=matches.map(g=>{
 const label=g.url?'a':'article'
 return '<div style="position:relative"><'+label+(g.url?' href="'+g.url+'"':'')+' class="tile"><div class="thumb"><img alt="" src="'+g.image+'">'+(g.url?'':'<span>'+icon('lock')+'Yakında</span>')+'</div><div class="detail"><div><h3>'+g.name+'</h3><small>'+g.type+'</small></div>'+(g.url?icon('play'):icon('lock'))+'</div></'+label+'><button class="like" aria-label="'+g.name+' favori" aria-pressed="'+liked(g)+'">'+icon('heart')+'</button></div>'
 }).join('')
 $('empty').hidden=!!matches.length
 $('empty').querySelector('p').textContent=q?'Bu aramayla eşleşen oyun yok.':'Henüz favorin yok. Oyun kartındaki kalbe dokunarak oyunu buraya ekleyebilirsin.'
 const like=document.querySelector('.like')
 like.setAttribute('aria-pressed',saved)
 like.title=saved?'Favorilerden kaldır':'Favorilere ekle'
 like.setAttribute('aria-label',like.title)
 document.querySelectorAll('#cards .like').forEach((b,i)=>b.onclick=()=>{
 const g=matches[i]
 if(g===catalog[0])return toggle()
 localStorage['favorite.'+g.url.split('/')[1]]=liked(g)?'no':'yes'
 render()
 })
}
function toggle(){
 saved=!saved
 try{localStorage.setItem('favorite.cat',saved?'yes':'no')}catch{}
 render()
}
document.querySelector('.like').onclick=toggle
function view(f){favorites=f;input.value='';render()}
$('games').onclick=$('empty').querySelector('button').onclick=()=>view(false)
$('favs').onclick=()=>view(true)
input.oninput=render
render()
