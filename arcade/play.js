const canvas=$('screen'),c=canvas.getContext('2d'),racing=kind==='rally',TAU=Math.PI*2
const clamp=(a,l,h)=>Math.min(h,Math.max(l,a)),rand=(a,b)=>a+Math.random()*(b-a)
let W,H,wide,mode='home',level=0,t=0,last=0,run={},keys={},dragging,goal,fx=[],clock=0
function resize(){
 const w=innerWidth,h=innerHeight,d=Math.min(devicePixelRatio,2,1900/Math.max(w,h))
 canvas.width=w*d;canvas.height=h*d
 wide=w>h;H=wide?580:Math.min(970,420*h/w);W=H*w/h
 c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0)
}
resize();addEventListener('resize',resize)
function gradient(y,b,...colors){
 const g=c.createLinearGradient(0,y,0,b)
 colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));return g
}
function block(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
function poly(col,...a){
 c.fillStyle=col;c.beginPath();c.moveTo(a[0],a[1])
 for(let i=2;i<a.length;i+=2)c.lineTo(a[i],a[i+1])
 c.closePath();c.fill()
}
function disc(x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
function glow(x,y,r,col){
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00')
 block(x-r,y-r,2*r,2*r,g)
}
function burst(x,y,col,n=15){
 for(let i=0;i<n;i++)fx.push({x,y,col,vx:rand(-155,155),vy:rand(-130,150),life:rand(.15,.65)})
}
function stage(){
 $('track').textContent=meta.tracks[level]
 $('stage').textContent='0'+(level+1)+' / 03 · '+['KOLAY','ORTA','ZOR'][level]
}
$('prev').onclick=()=>{level=(level+2)%3;stage()}
$('next').onclick=()=>{level=(level+1)%3;stage()}
stage()
function view(m){
 keys={};goal=dragging=null;mode=m
 $('panel').close()
 $('home').hidden=$('nav').hidden=m!=='home'
 $('controls').hidden=$('hud').hidden=m!=='play'
}
function start(){
 if(!ready)return toast('Hesabın hazırlanıyor…')
 t=0;fx=[];run={score:0,power:1,active:0,progress:0,coins:0};setup();view('play')
}
$('start').onclick=start
function finish(win){
 if(mode!=='play')return
 const score=Math.floor(run.score+(win?500:0)),gold=run.coins+Math.floor(score/180)+(win?25:0)
 const record=score>profile.best
 commit({type:'run',score,gold,win});view('result')
 modal(win?(racing?'Damalı bayrak!':'Gezegene ulaştın!'):racing?'Süre doldu':'Gemi hasar aldı',true)
 add((record?'Yeni rekor!  ':'')+score+' puan · +'+gold+' altın')
 add(meta.tracks[level]+' · %'+Math.floor(clamp(run.progress,0,1)*100)+' tamamlandı')
 if(win&&level<2)add('Sonraki parkur',()=>{level++;stage();start()},'cta')
 add('Yeniden oyna',start,win&&level<2?'':'cta')
 add('Ana menü',()=>view('home'))
}
function pause(){
 if(mode!=='play')return
 view('paused');modal('Mola',true);add('Devam et',()=>view('play'),'cta');add('Yeniden başla',start);add('Ana menü',()=>view('home'))
}
$('pause').onclick=pause
$('panel').oncancel=e=>{if($('close').hidden){e.preventDefault();if(mode==='paused')view('play')}}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
window.addEventListener('blur',pause)
function activate(){if(mode==='play'&&run.power>=1){run.active=2.8;run.power=0}}
$('boost').onpointerdown=activate
for(const id of ['l','r']){
 $(id).onpointerdown=e=>{goal=null;keys[id]=true;e.target.setPointerCapture(e.pointerId)}
 $(id).onlostpointercapture=()=>keys[id]=false
}
window.onkeydown=e=>{
 if(mode==='home'&&e.code==='Space'&&!$('panel').open&&document.activeElement===document.body){e.preventDefault();start();return}
 if(mode!=='play')return
 if(e.key==='Escape'||e.code==='KeyP')pause()
 if(e.code==='Space'){e.preventDefault();activate()}
 if(['ArrowRight','ArrowLeft','KeyA','KeyD'].includes(e.code)){goal=null;keys[e.code]=true}
}
window.onkeyup=e=>keys[e.code]=false
canvas.onpointerdown=e=>{
 if(mode!=='play')return
 dragging=e.pointerId;canvas.setPointerCapture(dragging);canvas.onpointermove(e)
}
canvas.onpointermove=e=>{if(e.pointerId===dragging)goal=clamp((e.clientX/innerWidth-.5)*W/widthLimit(),-1,1)}
canvas.onlostpointercapture=()=>{dragging=null}
function steer(x,dt,speed){
 const dir=Number(!!(keys.ArrowRight||keys.KeyD||keys.r))-Number(!!(keys.ArrowLeft||keys.KeyA||keys.l))
 return clamp(x+clamp(goal==null?dir:((goal-x)*9),-1,1)*speed*dt,-1,1)
}
function frame(now){
 const dt=Math.min(.05,(now-last)/1000);last=now
 if(mode==='play'||mode==='home')clock+=dt
 if(mode==='play'){
  t+=dt;run.active=Math.max(0,run.active-dt);run.power=Math.min(1,run.power+dt/10)
  update(dt)
  $('bar').value=run.progress;$('left').textContent=run.label
  $('score').textContent=Math.floor(run.score)
  $('stat').textContent=racing?Math.floor(run.speed*3.6)+' km/sa':('♥'.repeat(run.hp)+'♡'.repeat(3-run.hp))
  $('boost').textContent=run.active>0?run.active.toFixed(1)+' s':run.power<1?Math.ceil((1-run.power)*10)+' s':racing?'NİTRO':'KALKAN'
  $('boost').style.opacity=run.power===1||run.active>0?1:.62
 }
 draw(mode==='home')
 for(const p of fx){
  if(mode==='play'){p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt}
  if(mode!=='home')disc(p.x,p.y,Math.max(0,p.life*6),p.col)
 }
 fx=fx.filter(p=>p.life>0)
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
