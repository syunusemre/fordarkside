const breeds=[
['Tekir','Tarçın','#ffb355','#d96a25','stripe','#a3c46c'],
['Siyam','Moka','#fff1d8','#624238','mask','#67c8ff'],
['British Shorthair','Duman','#a8b6c6','#66748b','solid','#ffbb47'],
['Van Kedisi','Pamuk','#fffdf5','#ee9245','van','#72cdff'],
['Bengal','Çakıl','#efab58','#7b432a','spot','#bbcf64'],
['Ankara Kedisi','Bulut','#fffdfc','#ddd5d3','fluff','#75d9ca'],
['Ragdoll','Maviş','#fff6ec','#98837a','split','#61bbff'],
['Maine Coon','Fındık','#bd8a63','#613d30','stripe','#a2cd7e'],
['Bombay','Gece','#50465c','#2f283b','solid','#ffbd42'],
['İran Kedisi','Lokum','#ffdab6','#df9f70','fluff','#79bfdd'],
['Rus Mavisi','Gölge','#8498b2','#596a87','solid','#92df75'],
['Scottish Fold','Badem','#dfb499','#946648','stripe','#eab655']
]
const svg=(body,box='0 0 64 64',stroke='#81442d',w=3)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true">${body}</svg>`
const symbols={
heart:'<path fill="#ff7888" stroke="#ab4147" d="M32 56Q2 39 5 22C7 8 24 5 32 17C40 5 57 8 59 22Q62 38 32 56Z"/><path stroke="white" stroke-width="5" d="M13 23q1-6 7-6"/>',
bolt:'<path fill="#ffca39" d="M35 4L9 36H27L24 60L55 24H37L42 4Z"/>',
fish:'<path fill="#61cdf1" d="M45 27Q24 4 4 32Q22 59 45 37L58 46V18Z"/><path d="M23 19Q32 32 23 45"/><circle cx="16" cy="30" r="1.5" fill="#683931"/>',
coin:'<circle cx="32" cy="32" r="28" fill="#ffb522" stroke="#bd661d"/><circle cx="32" cy="31" r="22" fill="#ffdf55" stroke="#fff196"/><g fill="#ef9921" stroke="none"><path d="M21 39Q32 18 43 39Q46 46 32 43Q18 46 21 39"/><ellipse cx="21" cy="27" rx="4" ry="5"/><ellipse cx="32" cy="22" rx="4" ry="6"/><ellipse cx="43" cy="27" rx="4" ry="5"/></g>',
gear:'<path fill="#ac99d8" d="M26 5H38L40 13L46 16L54 14L60 24L54 30V36L59 42L53 52L45 50L40 53L38 60H26L24 53L18 50L11 52L5 42L10 36V29L5 23L11 13L18 16L24 13Z"/><circle cx="32" cy="32" r="10" fill="#fff6e4"/>',
bowl:'<path fill="#ae6036" d="M10 32Q6 20 16 20Q18 12 26 15Q33 5 40 15Q51 13 50 23Q58 22 54 34Z"/><path stroke="#ffd487" d="M19 25l3-2m8-5l2 2m9 2l2-1"/><path fill="#ff7865" d="M11 29Q32 33 53 29L60 50Q59 58 6 54Q2 53 4 47Z"/><path stroke="#ffd3ac" d="M13 36l-3 11"/><path fill="#fff7cb" stroke="none" d="M32 49Q17 39 27 37L32 40Q36 34 40 39Q43 43 32 49"/>',
yarn:'<path d="M34 53C42 64 56 46 60 56" stroke="#993d58"/><circle fill="#ff8eb6" stroke="#993d58" cx="29" cy="31" r="24"/><path stroke="#bc466f" d="M12 46Q20 28 51 24M18 51Q26 33 52 31M26 54Q35 40 51 39M6 32Q14 21 33 9M7 39Q21 22 40 13M34 23L45 17M36 44L41 51"/><path stroke="#ffdded" d="M14 21l8-7"/>',
moon:'<path fill="#ffcd44" d="M36 5C-4 4-4 61 33 58Q54 57 59 35C37 51 16 24 36 5Z"/><path fill="#ffef8f" d="M48 6L51 15L60 18L51 21L48 30L44 21L36 18L44 15Z"/><path stroke="#fff3a5" d="M11 32Q11 22 19 16"/>',
shop:'<rect x="9" y="22" width="46" height="34" rx="5" fill="#ffcf7b"/><path fill="#91ddcf" d="M17 56V35H31V56M38 35H49V46H38Z"/><path fill="#ff807b" d="M5 22L13 8H51L59 22Q59 35 46 28Q39 34 32 28Q24 34 18 28Q5 35 5 22Z"/><path stroke="#fff3d9" stroke-width="9" d="M23 13L20 25M41 13L44 25"/>',
cats:'<path fill="#ffba68" d="M9 28Q6 1 13 6L27 15H37L51 6Q58 1 55 28C78 69-14 69 9 28Z"/><path fill="#fff3d7" stroke="none" d="M12 48Q32 20 52 48Q32 61 12 48"/><path d="M20 33v3m24-3v3m-17 6q5 4 5-2q0 6 5 2"/>'
}
const icon=k=>svg(symbols[k])
let serial=0
function kitty(i,small=false,acc=0){
const [,,fur,dark,type,iris]=breeds[i], id='k'+serial++, white='#fff9eb',line=i===8?'#322635':'#713b29', point=['mask','split'].includes(type), fluffy=type==='fluff'||i===7
const pair=f=>[1,-1].map(s=>`<g transform="translate(180 0) scale(${s} 1)">${f(s)}</g>`).join('')
const coat='url(#'+id+')'
return svg(`<defs><radialGradient id="${id}" cx=".42" cy=".28" r=".72"><stop stop-color="${fur}"/><stop offset=".72" stop-color="${fur}"/><stop offset="1" stop-color="${dark}" stop-opacity=".47"/></radialGradient></defs>
${small?'':`<ellipse cx="189" cy="345" rx="130" ry="15" stroke="none" fill="#a85829" opacity=".24"/>
<g class="tail"><path fill="${point?dark:fur}" d="M240 301Q293 308 301 257C308 213 360 224 344 271Q326 343 241 337Z"/><path stroke="${dark}" stroke-width="13" d="M308 252l30 9m-42 17l27 16m-48 3l14 25"/></g>
<path fill="${fur}" d="M126 192Q95 222 97 267C62 296 85 343 119 341H241C279 343 295 293 263 267Q265 218 234 192Z"/>
<path fill="${coat}" stroke="none" d="M125 205H235L248 295Q180 332 112 295Z"/>
<path fill="${i===8?fur:white}" stroke="none" d="M115 222Q180 190 245 222L231 260L222 253L215 318Q180 332 145 318L138 253L129 260Z"/>
${pair(()=>`<path fill="${fur}" d="M10 274Q5 293 9 330H62L67 280" /><path fill="${point?dark:i===8?fur:white}" d="M9 322C2 352 15 349 43 349Q73 349 61 320Q38 312 9 322"/><path stroke-width="3" d="M26 348v-9m16 9v-8"/>`)}
<path stroke="#aa4036" stroke-width="18" d="M119 224Q180 258 241 224"/><path stroke="#ff6857" stroke-width="11" d="M119 224Q180 258 241 224"/>
<circle fill="#ffce39" cx="180" cy="254" r="15"/><path d="M176 258h8m-4 1v9"/><path stroke="white" stroke-width="3" d="M172 251l3-4"/>`}
<g class="head">
${pair(()=>`<g transform="${i===11?'translate(136 12) rotate(55) translate(-130 -45)':''}"><path fill="${point||type==='van'?dark:fur}" d="M45 60Q103 -2 117 11Q130 19 130 109Z"/><path fill="#ffab9e" stroke="#cb705a" stroke-width="3" d="M70 59Q103 22 110 29L117 86Z"/></g>`)}
<path fill="${fur}" d="M53 126C62 67 114 39 180 39S298 67 307 126C334 203 275 236 180 236S26 203 53 126Z"/>
<path fill="${coat}" stroke="none" d="M55 126C64 69 114 41 180 41S296 69 305 126C332 201 275 234 180 234S28 201 55 126Z"/>
${fluffy?pair(()=>`<path fill="${fur}" d="M121 118l17 21-8 2 13 23-12-2 5 21-22 15"/>`):''}
<g stroke="none" fill="${dark}">
${type==='stripe'?pair(()=>'<path d="M0 42Q5 114 14 87L22 43M32 45Q23 108 40 81L55 51M126 127Q72 136 130 144M130 153Q80 158 128 169"/>'):point?'<ellipse cx="180" cy="147" rx="108" ry="78"/>':type==='van'?pair(()=>'<path d="M18 42Q33 104 107 82Q80 49 18 42"/>'):type==='spot'?pair(()=>'<path d="M9 44Q3 95 21 48M125 121Q86 124 128 136"/> <circle cx="43" cy="75" r="10"/><circle cx="70" cy="83" r="6"/><circle cx="19" cy="90" r="6"/>') :''}
${['stripe','split','spot','van'].includes(type)?`<path fill="${white}" d="M69 199Q80 171 129 172C170 171 159 ${type==='split'?40:120} 180 ${type==='split'?65:115}C201 ${type==='split'?40:120} 190 171 231 172Q280 171 291 199Q263 234 180 234Q97 234 69 199"/>`:''}
${pair(s=>`<ellipse fill="#ff8988" opacity=".68" cx="90" cy="173" rx="19" ry="10"/><path stroke="${line}" stroke-width="3.5" d="M109 169l39-8m-42 19l37 8"/>
<g class="eye"><ellipse cx="61" cy="139" rx="28" ry="32" fill="#321e22"/>
<ellipse cx="61" cy="142" rx="24" ry="26" fill="${i===3&&s===1?'#ffb438':iris}"/>
<ellipse cx="61" cy="135" rx="21" ry="26" fill="#321f22"/><circle fill="white" cx="${61-s*9}" cy="123" r="9"/><circle fill="white" cx="${61+s*10}" cy="144" r="4"/></g>
<path class="shut" stroke="#341e21" stroke-width="7" d="M36 145Q61 118 86 145"/>`)}
<path fill="#ff9094" stroke="${line}" stroke-width="4" d="M167 184Q180 220 193 184"/>
<path stroke="${line}" stroke-width="4" d="M157 179Q168 193 180 176Q192 193 203 179"/>
<path fill="#ee8173" stroke="${line}" stroke-width="3.5" d="M171 167Q180 163 189 167Q191 172 180 177Q169 172 171 167Z"/></g>
${acc>3?accessoryIcon(acc):acc===1?'<path fill="#ff7196" d="M258 66Q203 19 220 93L257 79Q312 119 292 51Z"/><circle cx="257" cy="73" r="13" fill="#ffacc4"/>':acc===2?'<path fill="#ffda49" d="M139 54L125 10L161 30L180 3L199 30L235 10L221 54Z"/><circle cx="180" cy="36" r="8" fill="#ff7886"/>':acc===3?'<path fill="#443852" d="M77 115H156Q164 179 112 166Q80 163 77 115M204 115H283Q280 163 248 166Q196 179 204 115"/><path d="M156 124Q180 110 204 124"/><path stroke="white" d="M98 142l15-16m111 16l15-16"/>':''}
</g>`,small?'20 0 320 252':'0 0 360 366',line,5)
}

