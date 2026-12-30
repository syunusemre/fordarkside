const stars=Array.from({length:200},()=>[Math.random(),Math.random(),Math.random()]),widthLimit=()=>Math.min(W*.5-30,370)
const sx=x=>W/2+x*widthLimit(),shipY=()=>H-Math.max(138,H*.22)
function setup(){
 Object.assign(run,{x:0,bank:0,hp:3,safe:0,rocks:[],shots:[],next:1,fire:.25,span:40+level*10})
}
function update(dt){
 const a=run,y=shipY()
 const prev=a.x
 a.x=steer(a.x,dt,520/widthLimit());a.bank+=(clamp((a.x-prev)*20,-.35,.35)-a.bank)*dt*9
 a.progress=Math.min(1,t/a.span);a.label=meta.tracks[level]+' · '+Math.ceil(Math.max(0,a.span-t))+' sn'
 a.score+=dt*10;a.safe-=dt;a.fire-=dt;a.next-=dt
 if(a.fire<=0){
  a.fire=.23
  a.shots.push({x:a.x,y:y-36})
 }
 if(a.next<=0&&t<a.span-2){
  a.next=rand(.57,.84)-level*.1
  const count=1+Math.floor(rand(0,2.3+level*.3))
  const lanes=[-.89,-.45,0,.45,.89]
  for(let j=0;j<count;j++){
   const star=j===0&&Math.random()<.58
   const x=lanes.splice(Math.floor(rand(0,lanes.length)),1)[0]
   const hp=star?1:Math.random()<.25+level*.1?3:1
   a.rocks.push({x,y:-34,r:star?14:hp===3?30:21,star,hp,dx:star?0:rand(-.34,.34),spin:rand(-2,2),v:rand(.25,.33)+level*.042+t*.0018})
  }
 }
 for(const s of a.shots)s.y-=dt*800
 for(const b of a.rocks){
  b.y+=b.v*H*dt;b.x+=b.dx*dt;if(Math.abs(b.x)>1)b.dx=-Math.sign(b.x)*Math.abs(b.dx)
  if(!b.star)for(const s of a.shots){
   if(s.dead||Math.abs(sx(s.x)-sx(b.x))>b.r+2||Math.abs(b.y-s.y)>b.r+10)continue
   s.dead=true
   if(--b.hp===0){
    burst(sx(b.x),b.y,'#ffad69');a.score+=b.r===30?65:25;b.dead=true;break
   }
  }
  if(!b.dead&&Math.abs(sx(a.x)-sx(b.x))<b.r+15&&Math.abs(b.y-y)<b.r+19){
   if(b.star){a.coins+=3;a.score+=70;burst(sx(b.x),b.y,'#ffe674')}
   else if(a.active>0){a.score+=40;burst(sx(b.x),b.y,'#62ffe8')}
   else if(a.safe<=0){a.hp--;a.safe=1.7;burst(sx(a.x),y,'#ff536a',26)}
   b.dead=true
  }
 }
 a.shots=a.shots.filter(s=>s.y>0&&!s.dead)
 a.rocks=a.rocks.filter(b=>b.y<H+45&&!b.dead)
 if(!a.hp)finish(false)
 else if(t>=a.span)finish(true)
}
function planet(x,y,r,color){
 c.save();c.translate(x,y);c.rotate(-.3)
 glow(0,0,r*1.7,color+'72')
 c.lineWidth=r*.092;c.strokeStyle='#b7dcff'
 c.beginPath();c.ellipse(0,0,r*1.52,r*.28,0,0,TAU);c.stroke()
 disc(0,0,r,gradient(-r,r,'#e1fdff',color,'#2a1767','#161139'))
 c.save();c.clip()
 for(let i=-3;i<=3;i++)block(-r,i*r*.23,2*r,r*(i%2?.1:.045),'#ffffff24')
 c.restore()
 c.beginPath();c.ellipse(0,0,r*1.52,r*.28,0,0,Math.PI);c.stroke()
 c.restore()
}
function rocket(x,y,k,angle){
 const paint=meta.colors[profile.skin]
 c.save();c.translate(x,y);c.rotate(angle);c.scale(k,k)
 glow(0,24,68,paint+'66');glow(0,45,34,'#ff7746b0')
 poly('#ff7840',-10,24,0,66+Math.sin(clock*35)*7,10,24)
 poly('#ffe57d',-6,24,0,52,6,24)
 for(let d of [-1,1]){
  c.save();c.scale(d,1)
  poly('#130e41',8,-8,26,11,29,36,9,26)
  poly(paint,10,-5,24,12,26,31,10,21)
  c.restore()
 }
 block(-11,21,22,9,'#564591')
 c.beginPath();c.moveTo(0,-45);c.bezierCurveTo(20,-25,17,4,12,24);c.lineTo(-12,24);c.bezierCurveTo(-17,4,-20,-25,0,-45)
 c.fillStyle=gradient(-32,28,'#ffffff','#dfe8ff','#8d88ef');c.fill()
 c.strokeStyle='#190f48';c.lineWidth=2;c.stroke()
 poly(paint,-11,-24,0,-43,11,-24)
 disc(0,-6,11,'#31215b');disc(0,-6,8,paint);disc(-3,-9,3,'#fff')
 poly('#7668cd',0,6,-4,28,0,36,4,28)
 c.restore()
}
function draw(home){
 const a=run,color=['#57bfff','#57ffd9','#ff668f'][level]
 block(0,0,W,H,gradient(0,H,'#070a26','#221555','#6433a3'))
 glow(W*.86,H*.64,H*.72,['#9932eb88','#1684ae99','#ff35777a'][level]);glow(W*.1,H*.52,H*.51,'#356ffd70')
 for(const [x,y,k] of stars){
  const py=(y*H+clock*(home?6:70)*(k+.18))%H
  block(x*W,py,k*2+.35,k*(home?2:5)+.4,k>.6?'#fffcdf':'#b7acffa6')
  if(k>.954)block(x*W-3,py+1,8,1,'white')
 }
 planet(home?(wide?W*.84:W*.86):W*.78,home?H*.27:H*(.1+a.progress*.25),home?(wide?117:56):36+60*a.progress,color)
 if(home){
  const y=wide?H*.53:(($('title').getBoundingClientRect().bottom+$('launch').getBoundingClientRect().top)/2)*H/innerHeight
  rocket(W*(wide?.68:.48),y+Math.sin(clock*2)*6,wide?2.85:clamp((H-480)/175,.8,2.1),.48)
  return
 }
 for(const s of a.shots){block(sx(s.x)-3,s.y,6,20,'#56f6ff');block(sx(s.x)-1,s.y,2,17,'white')}
 for(const b of a.rocks){
  c.save();c.translate(sx(b.x),b.y);c.rotate(b.spin*t)
  if(b.star){
   glow(0,0,32,'#ffd144bb')
   let pts=[]
   for(let i=0;i<10;i++){
    const r=i%2?8:17;pts.push(Math.cos(i*Math.PI/5)*r,Math.sin(i*Math.PI/5)*r)
   }
   poly('#fff17c',...pts)
  }else{
   const r=b.r
   poly(gradient(-r,r,'#ffc199',b.hp>1?'#b54c64':'#805280','#362054'),-r,-5,-r*.5,-r,r*.42,-r,r,-6,r*.76,r*.6,1,r,-r*.77,r*.63)
   disc(-r*.29,-4,r*.33,'#49204091');disc(r*.34,6,r*.2,'#4521569a')
  }
  c.restore()
 }
 if(a.active>0){
  disc(sx(a.x),shipY(),49,'#3dffff33');c.strokeStyle='#7ffeff';c.lineWidth=2;c.stroke()
 }
 if(a.safe<=0||Math.floor(t*11)%2)rocket(sx(a.x),shipY(),.92,a.bank)
}
