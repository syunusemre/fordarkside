const widthLimit=()=>Math.min(W*.39,H*.49)
const lane=z=>Math.sin(z/180)*.65+Math.sin(z/93)*.26
function setup(){
 Object.assign(run,{x:0,turn:0,speed:22,dist:0,span:2300+level*530,limit:[49,55,62][level],traffic:[],next:50,shake:0})
}
function update(dt){
 const a=run,prev=a.x,fast=a.active>0
 a.x=steer(a.x,dt,2.5)
 a.x=clamp(a.x-lane(a.dist)*dt*(.42+.1*level),-1.07,1.07)
 a.turn+=(clamp((a.x-prev)*10,-.34,.34)-a.turn)*dt*9
 const target=fast?89:Math.abs(a.x)>.93?30:56
 a.speed+=clamp(target-a.speed,-55*dt,17*dt)
 a.dist+=a.speed*dt;a.shake=Math.max(0,a.shake-dt)
 a.progress=clamp(a.dist/a.span,0,1);a.score+=a.speed*dt
 a.label=Math.max(0,Math.ceil(a.span-a.dist))+' m · '+Math.max(0,Math.ceil(a.limit-t))+' sn'
 if(a.dist>=a.next&&a.dist<a.span-180){
  a.next=a.dist+rand(72,111)-level*10
  let paths=[-.66,0,.66]
  const n=Math.random()<.2+level*.15?2:1
  for(let i=0;i<n;i++){
   const x=paths.splice(Math.floor(rand(0,paths.length)),1)[0]
   a.traffic.push({d:176,x,color:['#62d9ff','#ff8e49','#ceff69','#9980ff'][Math.floor(rand(0,4))]})
  }
  if(Math.random()<.78)a.traffic.push({d:176,x:paths[0],gold:true})
 }
 for(const car of a.traffic){
  car.d-=dt*(a.speed-15)
  if(Math.abs(car.d)<6.5&&!car.done&&Math.abs(car.x-a.x)<.325){
   car.done=true
   if(car.gold){a.coins+=5;a.score+=75;burst(W/2+a.x*widthLimit(),H*.72,'#ffdc56')}
   else if(fast){a.score+=100;burst(W/2+a.x*widthLimit(),H*.72,'#52f3ff')}
   else{a.speed=14;a.shake=.38;burst(W/2+a.x*widthLimit(),H*.72,'#ff6854',24)}
  }
  if(car.d< -7&&!car.done){car.done=true;if(!car.gold)a.score+=40}
 }
 a.traffic=a.traffic.filter(car=>car.d> -24&&!car.done)
 if(a.progress>=1)finish(true)
 else if(t>=a.limit)finish(false)
}
function carArt(x,y,k,color,angle=0,boost=false){
 c.save();c.translate(x,y);c.rotate(angle);c.scale(k,k)
 glow(0,1,86,color+'84')
 block(-51,-18,19,23,'#080519');block(32,-18,19,23,'#080519')
 if(boost)for(let i of [-1,1])poly('#51f4ff',i*34,-4,i*27,45+Math.sin(clock*30)*15,i*20,-4)
 poly('#120e2a',-55,0,-58,-26,-40,-33,-29,-52,29,-52,42,-33,58,-26,55,0)
 poly(color,-54,-6,-55,-25,-39,-30,-27,-49,27,-49,39,-30,55,-25,54,-6)
 poly('#140d32',-33,-30,-24,-46,24,-46,33,-30)
 poly('#65336b',-26,-43,-18,-43,-4,-31,-17,-31)
 block(-55,-24,110,14,'#281335');block(-56,-29,112,3,'#170f28')
 for(let i of [-48,15]){
  block(i,-22,33,9,'#ff215e');block(i+2,-20,29,4,'#ffbc8b')
  block(i+4,-19,20,2,'#fffed7')
 }
 block(-11,-16,22,10,'#12112c');block(-8,-14,16,6,'#ffe981')
 block(-49,-6,98,3,'#0c0624');c.restore()
}
function palm(x,y,k){
 c.save();c.translate(x,y);c.scale(k,Math.abs(k))
 const ink='#1a0b32'
 poly(ink,-6,0,5,0,15,-75,13,-131,7,-131,5,-74)
 c.translate(10,-130)
 for(let i=0;i<7;i++){
  c.rotate(TAU/7);poly(ink,-2,2,14,-13,38,-12,59,6,28,-1,29,5,9,-1)
 }
 c.restore()
}
function draw(home){
 const a=run,dist=home?clock*16:a.dist,mid=home&&wide?W*.71:W*.5
 const horizon=home?(wide?H*.48:Math.min(H*.435,($('launch').getBoundingClientRect().top/innerHeight)*H-120)):H*.33
 const floor=home?(wide?H*.75:($('launch').getBoundingClientRect().top/innerHeight)*H-26):H*.76
 const color=['#ff538c','#bd60ff','#148afa'][level],sun=['#ffe97a','#70ffff','#ffacd1'][level]
 const bend=home?0:lane(dist)*widthLimit()*.58
 const half=widthLimit(),X=p=>mid+bend*(1-p)**2,Y=p=>horizon+(floor-horizon)*p
 block(0,0,W,H,gradient(0,horizon,'#170d39','#6f247b',color,'#ffc495'))
 for(let i=0;i<65;i++)block(((i*317)%101)/101*W,((i*119)%79)/79*horizon,2,2,'#fff7')
 const radius=Math.min(horizon*.42,W*.21)
 glow(mid,horizon-radius*.83,radius*1.85,'#ffbc5080')
 disc(mid,horizon-radius*.83,radius,gradient(horizon-2*radius,horizon,sun,'#ff7f62'))
 for(let i=0;i<7;i++)block(mid-radius,horizon-radius*(.98-i*.13),radius*2,2+i*.48,color)
 for(let j=0;j<2;j++){
  let pts=[0,horizon]
  for(let i=0;i<=26;i++){
   const x=i/26*W
   pts.push(x,horizon-4-Math.min(1,Math.abs(x-mid)/radius)*(.22+Math.sin(i*79+j)*.08-j*.09)*horizon)
  }
  poly(j?'#261344':'#581659',...pts,W,horizon)
 }
 block(0,horizon,W,H-horizon,gradient(horizon,H,'#40194d','#180f38','#2b103e'))
 for(let i=-16;i<=16;i++)poly('#90296b',X(0),horizon,X(2)+i*half*.48,Y(2),X(2)+i*half*.48+3,Y(2))
 for(let i=0;i<20;i++){
  const p=2/((i+1)-(dist%12)/12)
  block(0,Y(p),W,1+p,'#bd327e')
 }
 if(!home&&a.shake>0){c.save();c.translate(Math.sin(clock*132)*5,0)}
 const end=(H-horizon)/(floor-horizon)+.12
 function strip(p,q,i,j,col){
  poly(col,X(p)+i*p*half,Y(p),X(p)+j*p*half,Y(p),X(q)+j*q*half,Y(q)+1,X(q)+i*q*half,Y(q)+1)
 }
 for(let i=0;i<70;i++){
  let p=i/70*end,q=p+end/70
  strip(p,q,-1.06,1.06,'#17142d')
  for(let d of [-1,1])strip(p,q,d,d*1.055,color)
 }
 for(let i=22;i>=0;i--){
  const z=i*15-dist%15
  const p=35/(35+z),q=35/(30+z)
  for(let d of [-1,1]){
   strip(p,q,d*.325,d*.345,'#f8def9')
   strip(p,q,d,d*1.055,sun)
   if((i+Math.floor(dist/15))%3===0)palm(X(p)+d*half*p*1.38,Y(p),p*d*half/210)
  }
 }
 if(home){
  carArt(mid,floor,Math.min(half/71,wide?3.15:1.66),meta.colors[profile.skin])
  return
 }
 const remain=a.span-dist
 if(remain<180){
  const p=35/(35+remain)
  for(let i=0;i<16;i++)strip(p,p+.04,-1+i/8,-1+(i+1)/8,i%2?'white':'black')
 }
 for(const car of [...a.traffic].reverse()){
  const p=35/(35+car.d),x=X(p)+p*half*car.x,y=Y(p),r=p*half*.092
  if(car.gold){glow(x,y-r,r*2,'#ffe453');disc(x,y-r,r,'#ffd144');disc(x,y-r,r*.68,'#ff9925');disc(x,y-r,r*.4,'#ffeb78')}
  else carArt(x,y,p*half/310,car.color)
 }
 carArt(mid+a.x*half,floor,half/310,meta.colors[profile.skin],a.turn,a.active>0)
 if(a.shake>0)c.restore()
}
