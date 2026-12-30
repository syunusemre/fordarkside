const items=['Aksesuarsız','Pembe Fiyonk','Altın Taç','Güneş Gözlüğü','Papatya','Denizci Şapkası','Yuvarlak Gözlük','Kış Beresi','Kiraz Toka','Silindir Şapka','Tavşan Kulakları','Çiçek Tacı','Sihirbaz Şapkası','Yıldız Toka','Hasır Şapka','Kulaklık'],prices=[0,60,180,90,35,85,55,65,45,95,105,120,145,40,75,115]
const slots=['Baş','Göz','Gövde','Boyun','Pati','Mama kabı']
const extras=[
 ['Noel Şapkası',0,60,'#e62e42'],['Geyik Boynuzu',0,85,'#95552e'],
 ['Yılbaşı Gözlüğü',1,45,'#df263c'],['Deniz Gözlüğü',1,40,'#1fbacb'],['Menekşe Gözlük',1,55,'#a26ade'],
 ['Yılbaşı Kazağı',2,65,'#c42b38'],['Denizci Yeleği',2,45,'#3363aa'],['Lavanta Hırka',2,50,'#9a75c4'],['Arı Kostümü',2,80,'#ffbf28'],['Çam Yeşili Mont',2,65,'#228361'],
 ['Yılbaşı Atkısı',3,35,'#cf2638'],['İnci Kolye',3,45,'#fff1dc'],['Zümrüt Kolye',3,65,'#00b285'],['Yakut Kolye',3,75,'#f83656'],['Mavi Papyon',3,40,'#429aea'],
 ['Kar Botları',4,40,'#cc2542'],['Pembe Patikler',4,25,'#ff83a0'],['Mor Çoraplar',4,30,'#a982d7'],['Yağmur Botu',4,45,'#f4bc25'],
 ['Yılbaşı Kasesi',5,35,'#b32637'],['Turkuaz Seramik',5,25,'#2eb8bb'],['Altın Kase',5,90,'#ffc539'],['Porselen Kase',5,30,'#faf5e9'],['Mor Pati Kasesi',5,35,'#9070c6']
]
const slotOf=i=>i<16?([3,6].includes(i)?1:0):extras[i-16][1]
function outfit(p){
 if(!p.outfit){p.outfit=Array(6).fill(0);if(p.acc)p.outfit[slotOf(p.acc)]=p.acc}
 return p.outfit
}
function productIcon(i){
 if(i<16)return kitty(pet().i,true,i)
 const [,slot,,color]=extras[i-16]
 let shape=[
 i===16?'<path d="M7 48Q22 -19 56 23Q36 13 49 48Z"/><path fill="white" d="M6 43H53V55H6Z"/><circle fill="white" cx="55" cy="23" r="7"/>':'<path stroke-width="7" fill="none" d="M17 52V11M47 52V11M17 30L6 20M47 30L58 20M17 24L26 13M47 24L38 13"/>',
 '<circle cx="17" cy="32" r="13"/><circle cx="47" cy="32" r="13"/><path d="M29 30H35M9 31L16 24M39 31L46 24" stroke="white"/>',
 '<path d="M22 9Q32 21 42 9L60 23L52 35L45 31V56H19V31L12 35L4 23Z"/><path stroke="white" d="M21 45H43M21 50H43"/>',
 i===30?'<path d="M31 27L7 15V49L31 37L57 49V15Z"/><circle cx="32" cy="32" r="8"/>':'<ellipse fill="none" stroke="'+color+'" stroke-width="9" cx="32" cy="24" rx="23" ry="16"/><path d="M32 33L43 44L32 58L21 44Z"/>',
 '<path d="M13 12H41V35Q60 34 56 53H13Z"/><path stroke="white" stroke-width="6" d="M17 19H37"/>',
 '<path d="M12 23H52L60 47Q34 56 4 47Z"/><ellipse cx="32" cy="23" rx="21" ry="7" fill="#935032"/><path stroke="white" d="M12 36Q32 42 52 36"/>'
 ][slot]
 return svg('<g fill="'+color+'">'+shape+'</g>')
}
function shop(tab=0){
 if(typeof tab!=='number')tab=0
 const p=pet(),gear=outfit(p)
 const ids=Array.from({length:15+extras.length},(_,j)=>j+1)
 const filters=[ids,[16,17,18,21,25,26,31,35],...slots.map((_,j)=>ids.filter(i=>slotOf(i)===j)),data.owned.filter(Boolean)]
 const names=['Tümü','Yılbaşı',...slots,'Dolabım']
 openPanel('Mağaza','<p><strong id="client"></strong> · '+data.money+' altın</p><div id="tabs">'+names.map((t,j)=>'<button aria-pressed="'+(tab===j)+'">'+t+'</button>').join('')+'</div><div class="grid store">'+filters[tab].map(i=>{
 const [name,,price]=extras[i-16]||[items[i],0,prices[i]]
 const owned=data.owned.includes(i),on=gear[slotOf(i)]===i
 return '<button data-product="'+i+'" '+(!owned&&price>data.money?'disabled':'')+'>'+productIcon(i)+'<small>'+slots[slotOf(i)]+'</small>'+name+'<b>'+(on?'Çıkar':owned?'Kullan':price+' altın')+'</b></button>'
 }).join('')+'</div>'+(filters[tab].length?'':'<p>Henüz ürün satın almadın.</p>')+'<button class="primary" id="undress">Tümünü çıkar</button>')
 $('client').textContent=p.name
 panel.querySelectorAll('#tabs button').forEach((b,j)=>b.onclick=()=>shop(j))
 function update(){
 const scroll=panel.scrollTop
 p.acc=gear[0]||gear[1]||0
 render();shop(tab);panel.scrollTop=scroll
 }
 $('undress').onclick=()=>{gear.fill(0);update()}
 panel.querySelectorAll('[data-product]').forEach(b=>b.onclick=()=>{
 const i=+b.dataset.product,slot=slotOf(i)
 if(!data.owned.includes(i)){
 const cost=prices[i]??extras[i-16][2]
 if(data.money<cost)return
 data.money-=cost;data.owned.push(i)
 }
 gear[slot]=gear[slot]===i?0:i;update()
 })
}
function extraWear(c,i){
 const [,slot,,color]=extras[i-16],white='#fff6dc'
 const g=group([c.head,c.head,c.trunk,c.collar,c.body,c.bowl][slot])
 if(i===16){
 oval(g,color,0,.864,0,.419,.73,.419,shape('santa',()=>new T.ConeGeometry(1,1,36)))
 disc(g,white,0,.571,0,.439,.128)
 oval(g,white,0,1.22,0,.12)
 }else if(i===17){
 for(const s of [-1,1]){
 oval(g,color,s*.325,.788,0,.044,.374,.044).rotation.z=-s*.23
 for(const j of [-1,1])oval(g,color,s*.34+j*.087,.89,.01,.036,.166,.036).rotation.z=-j*.65
 }
 }else if(slot===1){
 for(const s of [-1,1])hoop(g,color,s*.28,.05,.643,.207,.167).rotation.x=0
 oval(g,color,0,.078,.643,.11,.024,.027)
 }else if(slot===2){
 oval(g,color,0,0,0,1.099,1.104,1.077)
 for(let j=-2;j<=2;j++){
 const ring=hoop(g,i===24?'#422a23':white,0,0,j*.263,1.12*Math.sqrt(1-(j*.244)**2),i===24?.074:.026)
 ring.rotation.x=0
 }
 }else if(slot===3){
 oval(g,color,0,-.044,0,.486,.158,.479)
 if(i===30)for(const s of [-1,1])oval(g,color,s*.149,-.142,.503,.154,.115,.066).rotation.z=s*.32
 else if(i===26)oval(g,color,.166,-.226,.417,.089,.245,.052).rotation.z=.29
 else for(let j=-6;j<=6;j++)oval(g,i===27?white:'#ffd372',.473*Math.sin(j*.238),-.151,.472*Math.cos(j*.238),.055)
 oval(g,gloss(color),0,-.215,.507,.106,.132,.071)
 }else if(slot===4){
 g.parts=c.legs.map(({leg})=>{
 const sock=group(leg)
 leg.socks??=[];leg.socks.push(sock)
 oval(sock,color,0,-.677,.048,.164,.128,.203)
 disc(sock,color,0,-.551,0,.146,.236)
 disc(sock,white,0,-.439,0,.159,.065)
 return sock
 })
 }else{
 disc(g,gloss(color),0,.084,0,.337,.163)
 hoop(g,i===38?'#365eae':white,0,.17,0,.324,.082)
 for(let j=0;j<12;j++)oval(g,white,.336*Math.cos(j*.524),.084,.336*Math.sin(j*.524),.022)
 }
 return g
}
function dress(c){
 const gear=outfit(c.p)
 for(const i of gear)if(i&&!c.acc[i])c.acc[i]=i<16?wear(c.head,i):extraWear(c,i)
 c.acc.forEach((g,i)=>{
 if(!g)return
 g.visible=gear.includes(i)
 if(g.parts)for(const m of g.parts)m.visible=g.visible
 })
}
