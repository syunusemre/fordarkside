const files = [
 'index.html','style.css','mobile.css','roam.css','treatment.css','app.webmanifest','build/three.min.js','build/firebase.js',
 'pati-180.png','pati-192.png','pati-512.png',
 'meow.mp3','purr.mp3',
 ...'care-room treatment care laser friends anatomy storage cloud art collection companions controls decor explore fallback game habitat house landscapes life mobile park studio roam drawing play poses wardrobe world'.split(' ').map(n=>n+'.js'),
 ...'room garden beach lake-view snow-view city-view sakura-view holiday-view home-view clinic-view'.split(' ').map(n=>n+'.png')
]
if(typeof module!=='undefined') module.exports=files
else {
 const prefix='pati-evi-'+self.registration.scope+'-'
 const version=prefix+(self.release||'batch1')
 self.addEventListener('install',event=>event.waitUntil(
   caches.open(version).then(cache=>cache.addAll(files.map(file=>new Request(file,{cache:'reload'}))))
 ))
 self.addEventListener('activate',event=>event.waitUntil((async()=>{
   for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==version)await caches.delete(key)
   await self.clients.claim()
 })()))
 self.addEventListener('fetch',event=>{
   const req=event.request
   if(req.method!=='GET'||!req.url.startsWith(self.registration.scope))return
   const name=req.url.slice(self.registration.scope.length).split('?')[0]||'index.html'
   if(!files.includes(name))return
   event.respondWith((async()=>{
     const cache=await caches.open(version)
     const cached=await cache.match(name)
     if(cached&&self.release)return cached
     try{
       const res=await fetch(req)
       if(res.ok)await cache.put(name,res.clone()).catch(()=>{})
       return res
     }catch(err){
       const saved=await cache.match(name)
       if(saved)return saved
       throw err
     }
   })())
 })
}

if(typeof module==='undefined'){
 self.addEventListener('push',event=>{
  const {body,tag}=event.data.json()
  event.waitUntil(self.registration.showNotification('Pati Evi',{body,tag,icon:'pati-192.png'}))
 })
 self.addEventListener('notificationclick',event=>{
  event.notification.close()
  event.waitUntil(self.clients.matchAll({type:'window'}).then(tabs=>tabs.length?tabs[0].focus():self.clients.openWindow('./index.html')))
 })
 self.addEventListener('message',e=>{if(e.data==='activate')self.skipWaiting()})
}
