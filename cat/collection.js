function accessoryIcon(i){
 const flower=(x,y,r=1)=>`<g transform="translate(${x} ${y}) scale(${r})" stroke-width="3">${Array.from({length:7},(_,j)=>'<ellipse fill="#fff9ec" cy="-22" rx="11" ry="18" transform="rotate('+j*51.43+')"/>').join('')}<circle r="15" fill="#ffb82d"/></g>`
 return ({
 4:flower(260,61),
 5:'<path fill="white" d="M109 56Q68 -3 180 6Q292 -3 251 56Z"/><path fill="#385486" d="M108 44H252L241 65H115Z"/><circle cx="180" cy="30" r="14" fill="#ffcc48"/>',
 6:'<g stroke="#70451b" stroke-width="8"><circle cx="119" cy="139" r="43"/><circle cx="241" cy="139" r="43"/><path d="M162 137Q180 120 198 137"/></g>',
 7:'<path fill="#eb4651" d="M87 60Q113 -23 221 12Q284 19 277 75Z"/><rect fill="#fff7da" x="81" y="47" width="198" height="29" rx="13"/><circle fill="white" cx="199" cy="12" r="18"/>',
 8:'<path stroke="#538843" stroke-width="8" d="M230 68L241 22L274 64"/><g fill="#d9304d"><circle cx="228" cy="69" r="20"/><circle cx="273" cy="64" r="20"/></g>',
 9:'<path fill="#40354f" d="M123 56L115 0H245L237 56Z"/><path stroke="#e75261" stroke-width="14" d="M128 42H232"/><ellipse fill="#3b3345" cx="180" cy="59" rx="93" ry="12"/>',
 10:'<g fill="#fff1de"><ellipse cx="117" cy="29" rx="26" ry="53"/><ellipse cx="243" cy="29" rx="26" ry="53"/></g><path stroke="#ffa5b4" stroke-width="21" d="M117 5V49M243 5V49"/>',
 11:[0,1,2,3,4].map(j=>flower(92+44*j,49+4*(j-2)**2,.64)).join(''),
 12:'<path fill="#7552bd" d="M102 63L165 -10L246 60Z"/><ellipse fill="#583990" cx="180" cy="63" rx="111" ry="15"/><path fill="#ffdb61" d="M172 12l5 11 12 3-12 5-5 12-5-12-12-5 12-3Z"/>',
 13:'<path fill="#ffcc32" d="M255 19L268 46L297 50L276 72L281 100L255 87L228 100L234 72L213 50L242 46Z"/>',
 14:'<path fill="#ecb761" d="M110 53Q105 -12 180 5Q255 -12 250 53Z"/><path stroke="#53a98f" stroke-width="14" d="M115 42H245"/><ellipse fill="#ffda86" cx="180" cy="59" rx="115" ry="13"/>',
 15:'<path stroke="#503871" stroke-width="16" d="M44 131Q27 -5 180 19Q333 -5 316 131"/><g fill="#b490ef"><rect x="20" y="100" width="47" height="83" rx="19"/><rect x="293" y="100" width="47" height="83" rx="19"/></g>'
 })[i]||''
}
function wear(head,i){
 const g=group(head)
 const flower=(x,y,z,r)=>{
 const f=group(g,x,y,z);f.scale.setScalar(r)
 for(let j=0;j<7;j++){
 const a=j*Math.PI*2/7
 oval(f,'#fffaef',Math.sin(a)*.1,Math.cos(a)*.1,0,.056,.09,.047).rotation.z=-a
 }
 oval(f,'#ffb524',0,0,.048,.074)
 }
 if(i===4)flower(.39,.43,.32,1)
 if(i===11)for(let j=-2;j<=2;j++)flower(.2*j,.53-.027*j*j,.31,.65)
 if([5,7,9,14].includes(i)){
 const c=({5:'#fff9ef',7:'#d9324c',9:'#292439',14:'#edbd70'})[i]
 if(i===9)disc(g,c,0,.79,0,.315,.47)
 else oval(g,c,0,.597,0,.43,i===7?.319:.21,.37)
 disc(g,({5:'#294572',7:'#fff9dd',9:'#cc364a',14:'#3f9e84'})[i],0,.609,0,i===9?.321:.439,.101)
 if(i===7)oval(g,'#fff4e9',.08,.927,0,.12)
 else disc(g,c,0,.55,i===5?.151:0,i===14?.68:.51,.049)
 if(i===5)oval(g,'#ffc741',0,.694,.376,.074)
 }
 if(i===6){
 for(const s of [-1,1])hoop(g,'#704826',s*.277,.047,.624,.201,.091).rotation.x=0
 oval(g,'#704826',0,.062,.627,.103,.017,.017)
 }
 if(i===8)for(const s of [-1,1]){
 oval(g,'#568446',.354+s*.066,.529,.304,.014,.128,.014).rotation.z=s*.54
 oval(g,gloss('#cc173b'),.354+s*.105,.407,.367,.11)
 }
 if(i===10)for(const s of [-1,1]){
 const ear=group(g,s*.238,.79,0);ear.rotation.z=-s*.22
 oval(ear,'#fff1ec',0,0,0,.142,.399,.106)
 oval(ear,'#f796a6',0,0,.055,.091,.315,.068)
 }
 if(i===12){
 oval(g,'#8254c6',0,.882,0,.419,.784,.419,shape('witch',()=>new T.ConeGeometry(1,1,36)))
 disc(g,'#5c3f94',0,.54,0,.635,.062)
 }
 if(i===13||i===12){
 const star=group(g,i===13?.36:0,i===13?.43:.81,i===13?.391:.314)
 for(let j=0;j<5;j++){
 const a=j*Math.PI*.4
 oval(star,'#ffbf22',.081*Math.sin(a),.081*Math.cos(a),0,.083,.14,.053,shape('star',()=>new T.ConeGeometry(1,2,6))).rotation.z=-a
 }
 }
 if(i===15){
 const arc=new T.CatmullRomCurve3(Array.from({length:21},(_,j)=>new T.Vector3(.708*Math.cos(j*Math.PI/20),.708*Math.sin(j*Math.PI/20),0)))
 g.add(new T.Mesh(new T.TubeGeometry(arc,36,.046,10,false),material('#473663')))
 for(const s of [-1,1]){
 oval(g,'#463658',s*.648,0,0,.11,.236,.207)
 oval(g,'#b48bfa',s*.746,0,0,.096,.213,.178)
 }
 }
 return g
}
