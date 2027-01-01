const traits=['Oyuncu','Kıskanç','Uykucu','Ürkek']
const personality=['Hızlı koşar, oyuncaklara sık gider.','Başka kediyi sevdiğinde yanına gelir.','Daha sık kestirir ve yavaş yürür.','Kalabalıktan uzak, sessiz köşeler seçer.']
function decay(p){
 const now=Date.now()
 p.born??=now;p.trait??=p.i%4
 const hours=Math.max(0,(now-p.time)/3600000)
 p.v=p.v.map((v,j)=>Math.max(0,v-hours*[10,3,4][j]))
 p.time=now
}
const maturity=p=>Math.min(1,Math.max(0,(Date.now()-(p.born??Date.now()))/604800000)+p.xp/600)
const stage=p=>maturity(p)<.35?'Yavru':maturity(p)<1?'Genç':'Yetişkin'
function lifePanel(p){
 const box=document.createElement('section')
 box.innerHTML='<p>'+stage(p)+' · Büyüme %'+Math.floor(maturity(p)*100)+'</p><progress max="1" value="'+maturity(p)+'"></progress><p>7 günde yetişkin olur. XP kazandıkça daha hızlı büyür.</p><label>Karakter <select>'+traits.map((name,i)=>'<option '+(i===p.trait?'selected':'')+'>'+name+'</option>').join('')+'</select></label><p id="nature"></p><p>Tam öğünden 8 saat sonra açlık uyarısı başlar. Tokluk 10 saatte biter.</p>'
 panel.querySelector('h3').after(box)
 const sel=box.querySelector('select')
 $('nature').textContent=personality[p.trait]
 sel.onchange=()=>{p.trait=sel.selectedIndex;$('nature').textContent=personality[p.trait];render()}
}
function jealous(favorite){
 const c=visibleCats().find(o=>o!==favorite&&o.p.trait===1&&!o.ride&&!state(o)&&!o.jump)
 if(!c)return
 travel(c,ground(favorite.x+1.46*scale,favorite.z),8)
 tip(c.p.name+' da sevilmek istiyor!')
}
function lifeFrame(c){
 const growth=maturity(c.p),size=Math.min(scale*(.78+.26*growth),c.ride?({slide:.91,swing:.9,run:.96,spin:.95,special:1}[c.ride.spot.action]||1.2):Infinity)
 c.root.scale.setScalar(size)
 c.head.scale.setScalar(([2,9,11].includes(c.p.i)?1:.91)*(1.03-.18*growth))
 c.ring.scale.setScalar(size)
 if(!c.warning){
 c.warning=document.createElement('div')
 c.warning.className='hungerTag'
 document.querySelector('main').append(c.warning)
 }
 const hidden=c.p.v[0]>20||!c.root.visible
 if(c.warning.hidden!==hidden)c.warning.hidden=hidden
 if(!c.warning.hidden){
 const v=new T.Vector3(c.x,c.root.position.y+size*(2.51-.86*c.fold),c.z).project(camera)
 c.warning.textContent='🍽 '+c.p.name+' acıktı'
 c.warning.style.left=(1+v.x)*W/2+'px'
 c.warning.style.top=(1-v.y)*H/2+'px'
 }
}
