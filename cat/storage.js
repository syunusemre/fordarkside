let playerId='',progressMeta={rev:0,dirty:false},progressKey='patiV1'
try{
 playerId=localStorage.getItem('pati.player')||''
 if(playerId){
  progressKey='pati.save.'+playerId
  progressMeta=JSON.parse(localStorage[progressKey])
 }
}catch{playerId='';progressKey='patiV1'}
function loadProgress(){
 return playerId?progressMeta.game:JSON.parse(localStorage[progressKey])
}
// Passive decay is calculated from wall time on every device. It is not a player edit.
function progressSignature(g){
 return JSON.stringify({...g,pets:g.pets.map(({v,time,outfit,...p})=>({...p,
  outfit:outfit||Array(6).fill(0),
  v:v.map((n,j)=>n===0?0:Math.round(time+n*3600000/[10,3,4][j]))
 }))})
}
let baseline=playerId?progressSignature(progressMeta.game):''
function writeProgress(g){
 if(!playerId){localStorage[progressKey]=JSON.stringify(g);return}
 if(localStorage['pati.player']!==playerId)return
 const signature=progressSignature(g)
 if(signature===baseline)return
 progressMeta.dirty=true
 progressMeta.game=JSON.parse(JSON.stringify(g))
 localStorage[progressKey]=JSON.stringify(progressMeta)
 baseline=signature
 window.queueCloud?.()
}
