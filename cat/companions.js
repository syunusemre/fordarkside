let grooming=null,nextGroom=4,nextCuddle=26
function removeDeparted(){
 for(const c of [...cats3]){
 if(data.pets.includes(c.p))continue
 if(c.groom)endGroom()
 stopRide(c)
 releaseMeshes(c.root);releaseMeshes(c.ring);c.pin?.remove();c.warning?.remove();scene3.remove(c.root,c.shade,c.ring,c.bowl)
 cats3.splice(cats3.indexOf(c),1)
 }
 drag=null;game=null;chase=null
}
function endGroom(){
 if(!grooming)return
 for(const c of grooming.pair){
 c.groom=null;c.goal=null;c.wait=clock+3
 }
 grooming=null
}
function startGroom(a,b){
 endGroom();chase=null;game=null
 const pair=[a,b].sort((u,v)=>u.x-v.x)
 const x=clamp((a.x+b.x)/2,-edge+2,edge-2)
 const z=clamp((a.z+b.z)/2,.25,front-1)
 grooming={pair,begin:0}
 pair.forEach((c,j)=>{
 wake(c);c.manual=clock+14
 const side=j?-1:1
 c.groom={side};travel(c,{x:x-side*.856*scale,z},12)
 })
 nextGroom=clock+32
}
function snuggle(list,manual){
 if(list.length<2)return
 const team=[...list].sort((a,b)=>a.x-b.x)
 const cols=Math.min(team.length,Math.max(2,Math.floor(half*1.33/(scale*1.12))))
 const rows=Math.ceil(team.length/cols)
 const couch=team.every(c=>c.on)&&team.length*1.15*scale<3.6*seat.k
 team.forEach((c,j)=>{
 const row=Math.floor(j/cols),count=Math.min(cols,team.length-row*cols)
 const offset=j%cols-(count-1)/2
 wake(c)
 const side=(j%cols)%2?-1:1
 c.snuggle={side,manual};c.manual=clock+14
 const goal={x:(couch?seat.x:clamp(team[0].x,-edge+cols,edge-cols))+(offset*1.22+side*.038)*scale,z:couch?seat.z+.2*seat.k:clamp(team[0].z,1,front-2)+side*.113*scale+(row-(rows-1)/2)*Math.min(1.78*scale,2.68/Math.max(1,rows-1))}
 if(couch)c.goal=goal
 else travel(c,goal,12)
 })
 nextCuddle=clock+53
}
function updateRest(c){
 if(c.snuggle&&!c.goal&&!c.jump&&!c.snuggle.ready){
 c.snuggle.ready=true;c.action='sleep';c.until=c.snuggle.manual?Infinity:clock+20
 }
 const asleep=state(c)==='sleep'
 if(c.wasSleeping&&!asleep){
 window.patiWake?.(c.p)
 c.snuggle=null
 if(data.motion&&!c.goal&&!c.jump&&!state(c)){
 c.stretch=clock+3.25+(c.p.i%4)*.14;c.wait=clock+5;c.idleAt=clock+5
 }
 }
 if(clock>=c.stretch)c.stretch=0
 c.wasSleeping=asleep
}
function companions(list){
 if(grooming){
 if(!grooming.begin&&grooming.pair.every(c=>!c.jump&&!c.goal))grooming.begin=clock
 if(grooming.begin&&clock-grooming.begin>7.6)endGroom()
 return
 }
 if(studio.prefs.freedom!==2||solo||!data.motion||dialog.open||game||chase)return
 const free=list.filter(c=>!c.ride&&!c.stair&&!c.goal?.destination&&!c.jump&&!c.on&&!c.goal?.seat&&!c.snuggle&&!c.stretch&&!state(c)&&(c.manual||0)<clock)
 if(free.length<2)return
 if(clock>nextCuddle)snuggle(free.slice(-2),false)
 else if(clock>nextGroom)startGroom(free[0],free[1])
}
function companionPose(c){
 const {mouth,tongue,head,eyes}=c
 mouth.visible=tongue.visible=false
 if(c.groom&&grooming?.begin){
 const elapsed=clock-grooming.begin
 const turn=(elapsed%3.8),side=c.groom.side
 const lick=Math.sin(turn*7.5)
 const strength=clamp(Math.min(turn,3.8-turn)*2.9,0,1)
 const giver=(elapsed<3.8)===(side===1)
 head.position.y+=strength*(giver?.42+.052*lick:-.17)
 head.position.x+=side*strength*(giver?.025:.045)
 head.position.z+=strength*(giver?.13:-.06)
 head.rotation.y=side*(giver?1.05:-.37)*strength
 head.rotation.z=side*(giver?-.08:.25)*strength
 head.rotation.x+=strength*(giver?.39+.16*lick:-.12)
 if(giver){
 tongue.visible=strength>.42
 tongue.position.set(0,-.231-.075*lick,.675+.06*lick)
 tongue.scale.set(.067,.046,.134+.043*lick)
 tongue.rotation.x=.28
 }else for(const eye of eyes)for(const part of eye.children)part.visible=part===eye.lid
 }
 if(!c.stretch)return
 const u=clamp(1-(c.stretch-clock)/3.25,0,1)
 const yawn=Math.sin(Math.PI*clamp((u-.1)/.5,0,1))**2
 const bow=Math.sin(Math.PI*clamp((u-.34)/.66,0,1))**2
 head.rotation.x-=.59*yawn
 head.position.y+=.1*yawn-.52*bow
 head.position.z+=.28*bow
 c.trunk.rotation.x+=.41*bow
 c.trunk.position.y-=.06*bow
 c.chest.position.y-=.34*bow;c.chest.position.z+=.2*bow
 c.collar.position.y-=.41*bow;c.collar.position.z+=.25*bow
 c.tail.rotation.x+=.6*bow
 for(const {leg,side} of c.legs){
 if(side===1){
 leg.rotation.x=-1.09*bow
 leg.position.y=.8-.37*bow
 leg.position.z+=.17*bow
 }
 }
 mouth.visible=tongue.visible=yawn>.035
 mouth.scale.set(.129*yawn,.132*yawn,.054)
 tongue.position.set(0,-.235-.066*yawn,.676)
 tongue.scale.set(.093*yawn,.049*yawn,.053*yawn)
 tongue.rotation.x=0
 if(yawn>.18)for(const eye of eyes)for(const part of eye.children)part.visible=part===eye.lid
}

