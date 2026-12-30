(()=>{const cats3=[],scene3=renderer&&new T.Scene(),camera=renderer&&new T.OrthographicCamera(0,1,1,0,1,10000)
if(renderer){
 world.append(renderer.domElement)
 camera.position.z=5000
 scene3.add(new T.HemisphereLight(0xfff7ed,0xffd7c4,1.87))
 const sun=new T.DirectionalLight(0xfff3df,2.12)
 sun.position.set(-4,7,5);scene3.add(sun)
 const rim=new T.DirectionalLight(0xffeddc,2.4)
 rim.position.set(1,4,-4);scene3.add(rim)
}
function createCat(p){
 const el=document.createElement('button')
 el.className='walker'
 el.onclick=()=>data.active===p.i?act(2):select(p.i)
 world.append(el)
 const root=renderer&&group(scene3)
 cats3.push({el,p,root,angle:0,wait:2,step:0,...(renderer?model(root,p.i):{})})
}
let W,H,S,cols,rows,topY,lowY,margin,clock=0,last=0,nextPlay=5,duo=null,oldAction
const toy=document.createElement('div')
toy.id='toy';toy.innerHTML=icon('yarn');world.append(toy)
function layout(){
 W=world.clientWidth;H=world.clientHeight
 const n=cats3.length;document.body.classList.toggle("crowd",n>2)
 cols=Math.min(n,Math.ceil(Math.sqrt(n*W/H*1.26)),W<600?3:6)
 rows=Math.ceil(n/cols)
 S=Math.min(H*(n===1?.47:n===2?.388:.345),W/(cols*1.14),n===1?W*.74:Infinity,H*.51/(1+(rows-1)*.86))
 lowY=Math.min(H*.797,footer.getBoundingClientRect().top-S*.11-8)
 topY=Math.max(H*(n>4?.51:.62),lowY-(rows-1)*S*.82-S*.29)
 if(rows>1)topY=lowY-(rows-1)*S*.82
 margin=Math.min(W*.46,S*.53+Math.min(W*.06,62))
 if(renderer){
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.setSize(W,H)
 camera.right=W;camera.top=H;camera.updateProjectionMatrix()
 }
 cats3.forEach((c,j)=>{
 const count=Math.min(cols,n-Math.floor(j/cols)*cols)
 c.x=c.tx=W/2+(j%cols-(count-1)/2)*Math.min(S*1.21,(W-2*margin)/Math.max(1,count-1))
 c.y=c.ty=lowY-(rows===1?S*.06:Math.floor(j/cols)*S*.82)
 c.angle=(W/2-c.x)*.0009+.19
 c.wait=2+j*.39
 })
 duo=null
}
function invite(a){
 const b=cats3.filter(c=>c!==a).sort((x,y)=>Math.hypot(x.x-a.x,x.y-a.y)-Math.hypot(y.x-a.x,y.y-a.y))[0]
 if(!b)return
 const x=Math.max(S*.93,Math.min(W-S*.93,(a.x+b.x)/2)),y=(a.y+b.y)/2
 const left=a.x<=b.x?a:b,right=left===a?b:a
 left.tx=x-S*.53;right.tx=x+S*.53
 left.ty=right.ty=y
 duo={left,right,x,y,start:clock+Math.max(Math.hypot(left.x-left.tx,left.y-y),Math.hypot(right.x-right.tx,right.y-y))/S/.85,end:0}
 duo.end=duo.start+3.8
 nextPlay=duo.end+4
}
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x))
function tick(now){
 requestAnimationFrame(tick)
 if(now-last<30)return
 const dt=data.motion?Math.min(.1,(now-last)/1000):0
 last=now;clock+=dt
 if(cats3.length!==data.pets.length){
 for(const c of cats3)c.el.remove()
 cats3.length=0;duo=null
 data.pets.forEach(createCat);if(cats3.length)layout()
 }
 if(!cats3.length)return
 if(W!==world.clientWidth||H!==world.clientHeight)layout()
 for(const c of cats3)c.el.hidden=data.place>=8&&c.p.i!==data.active
 const active=cats3.find(c=>c.p.i===data.active),action=$('cat').className
 if(action!==oldAction){
 if(action==='play'&&cats3.length>1&&dt)invite(active)
 else if(action)duo=null
 oldAction=action
 }
 if(duo&&clock>duo.end){duo.left.wait=duo.right.wait=1.2;duo=null}
 if(!duo&&clock>nextPlay&&cats3.length>1&&!action)invite(cats3[Math.floor(Math.random()*cats3.length)])
 const beat=duo?Math.sin((clock-duo.start)*3.7):0
 toy.hidden=!duo||clock<duo.start
 if(!toy.hidden){
 toy.style.cssText='width:'+S*.178+'px;left:'+(duo.x+beat*S*.155)+'px;top:'+(duo.y-S*(.08+.119*(1-beat*beat)))+'px;transform:translate(-50%,-50%) rotate('+beat*180+'deg)'
 }
 for(const c of cats3){
 const selected=c===active,doing=selected?action:'',side=c===duo?.left?1:c===duo?.right?-1:0
 const playing=side&&clock>=duo.start
 const phase=clock*2+c.p.i
 if(!side&&!doing&&(c.wait-=dt)<0&&(Math.hypot(c.x-c.tx,c.y-c.ty)<3||c.wait< -4)){
 c.tx=margin+Math.random()*(W-2*margin);c.ty=topY+Math.random()*(lowY-topY)
 c.wait=2+Math.random()*3
 }
 let dx=c.tx-c.x,dy=c.ty-c.y,d=Math.hypot(dx,dy)
 const walk=d>3&&(!doing||side)&&!playing
 if(walk){
 const f=Math.min(1,dt*S*(side?.85:.41)/d)
 c.x+=dx*f;c.y+=dy*f;c.step+=dt*(side?13:9)
 }
 if(!side&&dt)for(const other of cats3){
 if(other===c)continue
 const x=c.x-other.x,y=(c.y-other.y)*1.18,r=Math.hypot(x,y)||.01
 if(r<S*.83){
 const k=(S*.83-r)/r*Math.min(.5,dt*6)
 c.x=clamp(c.x+x*k,margin,W-margin);c.y=clamp(c.y+y*k,topY,lowY)
 }
 }
 const facing=playing?side*.97:walk?Math.atan2(dx,Math.max(.28*d,dy)):(W/2-c.x)/W*.85+.18*Math.sin(phase*.29)
 c.angle+=(facing-c.angle)*Math.min(1,dt*6)
 const size=S*(1-.27*(lowY-c.y)/H),t=size/2.4
 const hit=c.el
 hit.style.cssText='left:'+c.x+'px;top:'+c.y+'px;width:'+size*.74+'px;height:'+size+'px;z-index:'+Math.round(c.y)
 hit.setAttribute('aria-label',c.p.name)
 hit.classList.toggle('chosen',selected&&cats3.length>1)
 if(selected){
 $('pet').style.cssText='--size:'+size+'px;width:'+size+'px;height:'+size+'px;left:'+c.x+'px;top:'+(c.y-size)+'px'
 $('bubble').style.left=clamp(W/2-c.x,-size*.12,size*.12)+size*.5+'px'
 }
 if(!renderer){
 if(c.lastAcc!==c.p.acc)hit.innerHTML=kitty(c.p.i,false,c.p.acc)
 c.lastAcc=c.p.acc;hit.classList.toggle('play',!!playing);continue
 }
 const hop=playing?Math.max(0,-beat*side)**3:doing==='play'&&!duo?Math.abs(Math.sin(clock*7)):0
 c.root.position.set(c.x,H-c.y,3*c.y)
 c.root.scale.setScalar(t);c.root.rotation.x=.18
 c.pivot.rotation.y=c.angle
 c.body.position.y=.08+hop*.27+(walk?.033*Math.sin(c.step*2):.014*Math.sin(phase))
 c.body.rotation.x=doing==='sleep'?.22:0
 c.head.rotation.set(-.15+(doing==='eat'?.5+.27*Math.sin(clock*11):doing==='sleep'?.48:playing?.32:.055*Math.sin(phase)), -c.angle*(playing?.08:.36),doing==='love'?.27:.048*Math.cos(phase))
 c.tail.rotation.z=.39*Math.sin(phase)+.26
 c.eyes.forEach(e=>e.scale.y=doing==='sleep'||doing==='love'||phase%8<.21?.065:1)
 c.legs.forEach(({leg,phase,side:s})=>leg.rotation.x=playing&&s===1&&phase===side?-hop*1.35:walk?.54*phase*Math.sin(c.step):0)
 c.acc.forEach((a,j)=>{if(a)a.visible=c.p.acc===j})
 }
 if(renderer)renderer.render(scene3,camera)
}
requestAnimationFrame(tick)




})();
