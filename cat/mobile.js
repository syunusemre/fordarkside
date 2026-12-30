const portraitUI=matchMedia('(orientation:portrait) and (max-width:760px),(orientation:portrait) and (pointer:coarse)')
const decorButton=$('decorate')
decorButton.insertAdjacentHTML('afterbegin',svg('<path fill="#ee9477" d="M11 31V18Q11 10 19 10H45Q53 10 53 18V31L46 44H18Z"/><path fill="#ffb793" d="M5 28Q13 22 18 31V38H46V31Q51 22 59 28V49H5Z"/><path d="M11 50V56M53 50V56M32 14V35"/>'))
function mobileLayout(){
 if(portraitUI.matches)document.querySelector('nav').append(decorButton)
 else $('cameraTools').before(decorButton)
}
mobileLayout()
portraitUI.addEventListener('change',mobileLayout)
const settingsPanel=$('settings').onclick
let installPrompt
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e})
$('settings').onclick=()=>{
 settingsPanel()
 const wrap=document.createElement('section')
 wrap.id='phoneActions'
 panel.querySelector('h2').after(wrap)
 function control(label,run){
 const btn=document.createElement('button')
 btn.textContent=label;btn.onclick=run;wrap.append(btn)
 }
 if(document.fullscreenEnabled)control(document.fullscreenElement?'Tam ekrandan çık':'Tam ekran',async()=>{
 dialog.close()
 try{if(document.fullscreenElement)await document.exitFullscreen()
 else await document.documentElement.requestFullscreen()}catch{tip('Bu tarayıcı tam ekranı desteklemiyor.')}
 })
 if(installPrompt)control('Telefonuma yükle',async()=>{await installPrompt.prompt();installPrompt=null;dialog.close()})
 if(mobileDevice.matches){
 const p=document.createElement('p')
 p.textContent='Boş alanda parmağını kaydırarak kamerayı döndür. İki parmakla yakınlaştır veya uzaklaştır. Kediyi sürükleyerek yürütebilirsin.'
 wrap.after(p)
 }
}
world.addEventListener('contextmenu',e=>e.preventDefault())
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden){render();greet();last=performance.now()}
})
