function contactHeight(c){
 if(c.bed)return .91
 if(c.on)return 1.072*seat.k
 if(home!==0)return 0
 const x=c.x/Math.min(1,half*.205),z=c.z-.95
 if((x/4)**2+(z/2.54)**2<1)return .091
 if((x/4.38)**2+(z/2.86)**2<1)return .093
 return 0
}
function sitControl(){
 const btn=document.createElement('button')
 btn.id='sit'
 btn.innerHTML=svg('<path fill="#ffb66b" d="M14 54C-1 47 7 32 11 39Q9 46 20 46L24 27Q10 25 17 6L28 13H38L49 6Q56 24 43 28L49 53Q46 60 14 54Z"/><path fill="#fff4da" d="M24 52Q31 22 40 52Z"/><path d="M26 19v2m14-2v2m-10 4q3 3 6 0"/>')+'Otur'
 footer.insertBefore(btn,footer.lastElementChild)
 btn.onclick=()=>{
 const list=commandCats()
 const stand=list.every(c=>state(c)==='sit')
 chase=null
 if(game?.team.some(c=>list.includes(c)))game=null
 for(const c of list){
 wake(c);c.goal=null;c.idleAt=clock+5
 if(!stand){c.action='sit';c.until=Infinity}
 }
 tip(stand?'Ayağa kalktım!':'Biraz dinlenelim…')
 }
}
function restTail(c,kind){
 const sitting=kind>=3,wrap=kind===0||kind===3
 const path=wrap?
 [[0,.39,-.49],[.49,.29,-.39],[.68,.17,.02],[.64,.14,.49],[.33,.13,.78],[-.17,.13,.84],[-.49,.14,.72]]:
 [[0,.39,-.51],[-.46,.23,-.62],[-.7,.14,-.37],[-.74,.13,.07],[-.67,.13,.46],[-.48,.14,.65]]
 const curve=new T.CatmullRomCurve3(path.map(([x,y,z])=>new T.Vector3(x,Math.max(y,c.radius*.9),z*(sitting?.91:1))))
 const geo=new T.TubeGeometry(curve,40,c.radius,12,false)
 const source=c.tail.children[0]
 geo.setAttribute('color',source.geometry.attributes.color)
 const g=group(c.body)
 g.add(new T.Mesh(geo,source.material))
 const tip=c.tail.children[1].clone()
 tip.position.copy(curve.getPoint(1));g.add(tip)
 return g
}
function poseCat(c,dt,a){
 const {rest,stride,phase,lift,tilt,scratching,paw,playing,doing,moving}=a
 const idle=!c.ride&&!c.groom&&!c.stretch&&!doing&&!moving&&!c.jump&&!scratching&&!playing&&!game?.team.includes(c)&&!c.goal
 if(!idle)c.idleAt=clock+1.6
 c.idleAt??=clock+2.6
 const sit=(c.ride&&['swing','spin','slide'].includes(c.ride.spot.action))||doing==='sit'&&!c.jump||idle&&data.motion&&clock>c.idleAt
 const requested=rest?'sleep':sit?'sit':''
 if(requested&&requested!==c.lastPose){
 const key=rest?'sleepCount':'sitCount'
 c[key]=(c[key]??c.p.i-1)+1
 c.kind=rest&&c.snuggle?(c.snuggle.side===1?1:2):(rest?0:3)+c[key]%3
 c.since=clock
 }
 c.lastPose=requested
 let t=data.motion?clock-(c.since||0):0
 if(requested&&!c.snuggle&&t>17){
 c.kind=(rest?0:3)+(c.kind+1)%3;c.since=clock;t=0
 }
 if(c.fold>.95&&requested&&c.prevKind!==c.kind&&data.motion){
 const parts=[c.trunk,c.chest,c.head,c.collar,...c.legs.flatMap(({leg})=>[leg,leg.children[0]])]
 c.transition={time:clock,parts:parts.map(m=>[m,m.position.clone(),m.quaternion.clone(),m.scale.clone()])}
 }
 c.prevKind=c.kind
 const kind=c.kind??0,curled=kind===0,loaf=kind===1||kind===5,upright=kind===3||kind===4
 const v=data.motion?dt*(requested?1.16:3.5):1
 c.progress=clamp((c.progress||0)+(requested?v:-v),0,1)
 const f=c.fold=c.progress**2*(3-2*c.progress)
 const mix=(a,b)=>a+(b-a)*f
 const breath=.016*Math.sin(t*2.35)
 const {body,head,trunk,chest,collar,tail}=c
 if(!c.ears)c.ears=head.children.filter(m=>m.isGroup&&Math.abs(m.position.x)===.424)
 c.ears.forEach((ear,i)=>ear.rotation.x=.13+Math.sin(phase*4+i)*.24*Math.pow(Math.max(0,Math.sin(phase*.64+i*3)),18))
 body.position.y=mix(.012+.031*stride*Math.cos(2*c.step)+.009*Math.sin(phase)+paw*.09+(scratching?.19:0),0)
 body.rotation.set(mix(tilt+(scratching?-.39:0),0),0,mix(.037*stride*Math.sin(c.step),0))
 body.position.x=.027*stride*Math.sin(c.step+.6)*(1-f)
 body.rotation.y=.048*stride*Math.sin(c.step)*(1-f)
 const belly=upright?.67:loaf?.49:.444
 trunk.position.set(mix(0,curled?.09:0),mix(.84,belly+breath),mix(-.1,upright?-.12:-.14))
 trunk.scale.set(mix(.46,curled?.655:loaf?.54:.48),mix(.52,(upright?.492:belly)+breath),mix(.92,curled?.61:upright?.789:.76))
 trunk.rotation.x=mix(0,upright?-.84:0)
 trunk.rotation.y=mix(0,curled?.59:0)
 const hx=curled?-.29:kind===2?.13:0,hz=upright?.32:curled?.34:loaf?.43:.55
 const hy=(upright?1.46:kind===5?1.08:loaf?.71:.573)+breath
 chest.position.set(hx*f*.6,mix(.87,upright?.86:belly),mix(.48,hz*.68))
 chest.scale.y=mix(.48,upright?.53:.38)
 collar.position.set(hx*f,mix(1.07,hy-.24),mix(.48,hz-.078))
 collar.scale.setScalar(mix(1,upright?.94:.73))
 head.position.set(hx*f,mix(1.42,hy),mix(.65,hz))
 const look=kind===4?.45*Math.sin(t*1.04):.14*Math.sin(t*.86)
 head.rotation.set(mix(-.22+(doing==='eat'?.56+.24*Math.sin(clock*10):playing?.48:.062*Math.sin(phase)),kind>=3?-.16+.06*Math.sin(t):curled?.27:.21),mix(.12*Math.sin(phase*.65)+.086*Math.sin(phase*.33),kind>=3?look:curled?1.02:kind===2?-.46:.05),mix(doing==='love'?.24:.046*Math.cos(phase),curled?-.36:kind===2?.3:.06*Math.sin(t)))
 if(data.motion&&!rest&&!c.groom){
  const scan=Math.sin(phase*.47+c.p.i)*Math.sin(phase*.23)
  head.rotation.y+=scan*(moving?.045:.22)
  head.rotation.z+=.045*scan
  if(doing==='love')head.rotation.z+=.14*Math.sin(clock*5)
  head.position.y+=.019*stride*Math.cos(c.step*2+.65)
  c.ears.forEach((ear,i)=>ear.rotation.y=(i?1:-1)*.24+scan*.26)
 }
 for(const eye of c.eyes){
 eye.pupil.scale.x+=(studio.pupilWidth-eye.pupil.scale.x)*Math.min(1,dt*4)
 if(!eye.lid){
 const arc=new T.CatmullRomCurve3([[-.134,.016,.05],[0,-.039,.067],[.134,.016,.05]].map(a=>new T.Vector3(...a)))
 eye.lid=new T.Mesh(new T.TubeGeometry(arc,16,.015,7,false),material('#392326'))
 eye.add(eye.lid)
 }
 const trusted=(c.p.bond||0)>=15
 const blink=trusted&&!moving&&!doing?clamp(Math.abs(phase%18-6)*1.45,.045,1):1
 const closed=rest||doing==='love'||blink<.12
 eye.scale.y=closed?.97:.95*blink*clamp(Math.abs(phase%9-1)*5,.06,1)
 for(const part of eye.children)part.visible=part===eye.lid?closed:!closed
 }
 c.legs.forEach(({leg,phase:s,side})=>{
 const front=side===1,sign=s*side
 const step=c.step+(s===1?0:Math.PI)+(front?.91-.67*clamp((c.speed-2.2)/2,0,1):0)
 const walk=scratching&&front?-1.1+.47*Math.sin(clock*15+s*1.59):front&&playing?-paw*(s===1?1.36:.22):-side*lift*.57
 const straight=upright&&front
 const length=straight?1:front?.55:.65
 leg.rotation.x=mix(walk,0)
 leg.scale.y=mix(1,length)
 leg.position.set(mix(sign*.267,sign*(front?loaf?.141:.214:upright?.325:.31)),mix(.79,length*.793),mix(side*.54,front?curled?.21:loaf?.23:upright?.39:.785:-.19))
 legMotion(c,leg,front,sign,step,playing||scratching?0:stride,f)
 const thigh=leg.children[0]
 thigh.scale.x=mix(.17,!front&&upright?.246:.17)
 thigh.scale.z=mix(front?.172:.226,!front?.365:.172)
 })
 if(c.transition){
 const u=clamp((clock-c.transition.time)/1.12,0,1)
 if(!requested||u>=1)c.transition=null
 else for(const [m,p,q,s] of c.transition.parts){
 const k=1-u*u*(3-2*u)
 m.position.lerp(p,k);m.quaternion.slerp(q,k);m.scale.lerp(s,k)
 }
 }
 tail.rotation.set(-.39+.18*Math.sin(phase*.7)-f,.16*Math.sin(phase),.49*Math.sin(phase*.84)+.24)
 tail.visible=f<.45
 tailWave(c,phase,stride)
 c.tails??={}
 if(!tail.visible&&!c.tails[kind])c.tails[kind]=restTail(c,kind)
 for(const [id,g] of Object.entries(c.tails)){
 g.visible=!tail.visible&&+id===kind
 g.rotation.y=.038*Math.sin(t*1.6)
 }
 const label=commandCats()
 if(c===activeCat())$('sit').lastChild.nodeValue=label.every(o=>state(o)==='sit')?'Kalk':'Otur'
}


