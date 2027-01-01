const $ = id => document.getElementById(id)
const kind = 'orbit'
const api = window.PatiFirebase

const meta = {
 names: ['Nova', 'Kutup Işığı', 'Güneş Tozu', 'Andromeda', 'Kızıl Dev', 'Süpernova'],
 colors: ['#48dbff', '#46ffd2', '#ffcf44', '#ad8fff', '#ff5575', '#f1f6ff'],
 tracks: ['Ay geçidi', 'Buz halkası', 'Kızıl bulutsu', 'Sonsuz uzay'],
 diffs: ['KOLAY', 'ORTA', 'ZOR', 'SONSUZ'],
 bossNames: ['Ay Muhafızı', 'Buzul Çekirdeği', 'Kızıl Hükümdar', 'Hiper Çekirdek']
}

const prices = [0, 120, 220, 350, 520, 750]

// 5 distinct spaceships with unique silhouettes and passive perks
const SHIPS = [
 {
  id: 0, name: 'Keşifçi Mk.1', price: 0,
  perk: 'Dengeli standart keşif roketi',
  fireMul: 1, speedMul: 1, bonusHp: 0, shieldMul: 1, twinBase: false, rewardMul: 1
 },
 {
  id: 1, name: 'Avcı X-2', price: 300,
  perk: '+%20 ateş hızı · +%15 çeviklik',
  fireMul: 0.82, speedMul: 1.15, bonusHp: 0, shieldMul: 1, twinBase: false, rewardMul: 1
 },
 {
  id: 2, name: 'Zırhlı Titan', price: 550,
  perk: '+1 ekstra can (♥) · +%35 kalkan süresi',
  fireMul: 1, speedMul: 0.96, bonusHp: 1, shieldMul: 1.35, twinBase: false, rewardMul: 1
 },
 {
  id: 3, name: 'Çift-Namlu Fırtına', price: 900,
  perk: 'Kalıcı Çift Lazer ile başlar!',
  fireMul: 0.96, speedMul: 1.05, bonusHp: 0, shieldMul: 1.1, twinBase: true, rewardMul: 1.05
 },
 {
  id: 4, name: 'Hiper Nova', price: 1500,
  perk: '+%20 ateş hızı · +1 can · +%25 altın & puan',
  fireMul: 0.82, speedMul: 1.14, bonusHp: 1, shieldMul: 1.25, twinBase: false, rewardMul: 1.25
 }
]

const UPGRADES = [
 { id: 'fire', name: 'Lazer Hızı', desc: 'Daha hızlı otomatik ateş', costs: [80, 180, 340, 580] },
 { id: 'shield', name: 'Kalkan Gücü', desc: 'Daha uzun kalkan ve hızlı dolum', costs: [90, 200, 380, 620] },
 { id: 'hull', name: 'Gövde Zırhı', desc: 'Ekstra can ve koruma süresi', costs: [120, 260, 480, 780] },
 { id: 'magnet', name: 'Ödül Mıknatısı', desc: 'Düşen silah ve ödül kapsüllerini çeker', costs: [75, 170, 320, 540] }
]

// Level-completion milestone rewards
const MILESTONES = [
 { id: 'm5',   need: 5,   gold: 75,   label: '5 Bölüm Tamamla' },
 { id: 'm10',  need: 10,  gold: 180,  label: '10 Bölüm · Sektör 1' },
 { id: 'm20',  need: 20,  gold: 350,  label: '20 Bölüm · Sektör 2' },
 { id: 'm30',  need: 30,  gold: 500,  label: '30 Bölüm · Sektör 3' },
 { id: 'm50',  need: 50,  gold: 900,  label: '50 Bölüm · Sektör 5' },
 { id: 'm75',  need: 75,  gold: 1400, label: '75 Bölüm · Usta Pilot' },
 { id: 'm100', need: 100, gold: 2500, label: '100 Bölüm · Efsane' }
]

const blank = () => ({
 money: 0,
 owned: [0],
 skin: 0,
 ships: [0],
 ship: 0,
 best: 0,
 endlessBest: 0,
 maxLevel: 1,
 cleared: 0,
 milestones: [],
 runs: 0,
 wins: 0,
 seen: [],
 nick: '',
 upgrades: { fire: 0, shield: 0, hull: 0, magnet: 0 }
})

function normalize(g) {
 const d = blank()
 const out = Object.assign(d, g || {})
 out.owned = Array.isArray(out.owned) && out.owned.length ? out.owned : [0]
 out.ships = Array.isArray(out.ships) && out.ships.length ? out.ships : [0]
 out.ship = out.ships.includes(out.ship) ? out.ship : 0
 out.seen = Array.isArray(out.seen) ? out.seen : []
 out.milestones = Array.isArray(out.milestones) ? out.milestones : []
 out.upgrades = Object.assign({ fire: 0, shield: 0, hull: 0, magnet: 0 }, out.upgrades || {})
 out.endlessBest = Number(out.endlessBest || 0)
 out.maxLevel = Math.max(1, Math.min(500, Number(out.maxLevel || 1)))
 out.cleared = Math.max(Number(out.cleared || 0), out.maxLevel - 1)
 out.nick = typeof out.nick === 'string' ? out.nick.slice(0, 18) : ''
 return out
}

let uid, key, profile = blank(), pendingOps = [], busy = false, inbox = [], noticeTimer
let linked = false, ready = false, stop, admin = false, lastRev = 0

function toast(text) {
 ($('panel').open ? $('panel') : document.body).append($('toast'))
 $('toast').textContent = text
 $('toast').hidden = false
 clearTimeout(noticeTimer)
 noticeTimer = setTimeout(() => ($('toast').hidden = true), 2600)
}

function modal(title, locked = false) {
 $('heading').textContent = title
 $('content').replaceChildren()
 $('close').hidden = locked
 if (!$('panel').open) $('panel').showModal()
}

function add(text, handler, cls = '') {
 const n = document.createElement(handler ? 'button' : 'p')
 n.textContent = text
 n.className = cls
 if (handler) n.onclick = handler
 $('content').append(n)
 return n
}

$('close').onclick = () => $('panel').close()

function apply(g, o) {
 normalize(g)
 if (g.seen.includes(o.id)) return
 if (o.type === 'run') {
  g.runs++
  g.wins += Number(!!o.win)
  g.best = Math.max(g.best, o.score)
  if (o.endless) g.endlessBest = Math.max(g.endlessBest || 0, o.score)
  if (o.win && o.level && o.level >= 1) {
   g.maxLevel = Math.min(500, Math.max(g.maxLevel || 1, o.level + 1))
   g.cleared = Math.max(g.cleared || 0, g.maxLevel - 1)
  }
  g.money += o.gold
 } else if (o.type === 'skin') {
  if (!g.owned.includes(o.skin)) {
   if (g.money < prices[o.skin]) return
   g.money -= prices[o.skin]
   g.owned.push(o.skin)
  }
  g.skin = o.skin
 } else if (o.type === 'ship') {
  const def = SHIPS.find(s => s.id === o.ship)
  if (!def) return
  if (!g.ships.includes(o.ship)) {
   if (g.money < def.price) return
   g.money -= def.price
   g.ships.push(o.ship)
  }
  g.ship = o.ship
 } else if (o.type === 'upgrade') {
  const def = UPGRADES.find(u => u.id === o.stat)
  if (!def) return
  const lv = g.upgrades[o.stat] || 0
  if (lv >= def.costs.length) return
  const cost = def.costs[lv]
  if (g.money < cost) return
  g.money -= cost
  g.upgrades[o.stat] = lv + 1
 } else if (o.type === 'milestone') {
  const m = MILESTONES.find(x => x.id === o.mid)
  if (!m) return
  const cleared = Math.max(g.cleared || 0, (g.maxLevel || 1) - 1)
  if (cleared < m.need || g.milestones.includes(m.id)) return
  g.milestones.push(m.id)
  g.money += m.gold
 } else if (o.type === 'nick') {
  g.nick = String(o.nick || '').trim().slice(0, 18)
 } else if (o.item && !g.owned.includes(o.item)) {
  g.owned.push(o.item)
 } else {
  g.money += o.coins || prices[o.item] || 0
 }
 g.seen = [...g.seen.slice(-99), o.id]
}

function claimableMilestonesCount() {
 const cleared = Math.max(profile.cleared || 0, (profile.maxLevel || 1) - 1)
 return MILESTONES.filter(m => cleared >= m.need && !profile.milestones.includes(m.id)).length
}

function paint() {
 if ($('best')) $('best').textContent = 'Rekor · ' + profile.best
 $('wallet').textContent = '● ' + profile.money
 $('account').textContent = uid ? (linked ? 'Hesabım' : 'Eşitle') : 'Giriş yap'
 const claimable = claimableMilestonesCount()
 if ($('levels-btn')) {
  $('levels-btn').textContent = claimable > 0 ? `Bölümler (${claimable}🎁)` : 'Bölümler'
 }
 window.onProfileReady?.()
 try {
  localStorage[key] = JSON.stringify({ profile, pendingOps })
 } catch {
  toast('Cihazda kayıt için alan yok')
 }
}

function commit(o) {
 o.id = crypto.randomUUID()
 apply(profile, o)
 if (uid) pendingOps.push(o)
 paint()
 syncProfile()
}

async function syncProfile() {
 if (!uid || busy || !navigator.onLine) return
 busy = true
 const batch = pendingOps.slice(), gift = inbox[0]
 try {
  const rec = await api.call('load', {}, uid, rev => { if (rev > lastRev && !busy) syncProfile() })
  const g = normalize(rec.game)
  for (const op of batch) apply(g, op)
  if (gift) apply(g, { ...gift, id: 'gift-' + gift.id })
  lastRev = rec.rev
  if (batch.length || gift || !rec.game) {
   const out = await api.call('save', { rev: rec.rev, game: g, reward: gift?.id }, uid)
   lastRev = out.rev
  }
  pendingOps.splice(0, batch.length)
  if (gift) {
   inbox = inbox.filter(v => v.id !== gift.id)
   toast('Hediye geldi! ' + (gift.item ? meta.names[gift.item] : gift.coins + ' altın'))
  }
  profile = g
  pendingOps.forEach(o => apply(profile, o))
  linked = true
  if (!stop) stop = api.observe(uid, l => { inbox = l; if (l.length) syncProfile() }, () => { stop = null; linked = false })
 } catch (e) {
  linked = false
  if (e.status === 409) setTimeout(syncProfile, 650)
 } finally {
  busy = false
  paint()
  if (linked && (pendingOps.length || inbox.length)) setTimeout(syncProfile, 100)
 }
}

// --- Global Leaderboard (Firestore REST + local fallback) ---
const OrbitBoard = (() => {
 const PROJECT = 'fordarkside-45d0b'
 const BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`
 const LOCAL_KEY = 'orbit.localBoard'

 function guestId() {
  let id = localStorage['orbit.guestId']
  if (!id) {
   id = 'g' + Math.random().toString(36).slice(2, 10)
   try { localStorage['orbit.guestId'] = id } catch {}
  }
  return id
 }

 function playerDocId() { return uid || ('guest_' + guestId()) }
 function pilotName() { return (profile.nick || '').trim() || (uid ? 'Pilot-' + uid.slice(0, 4).toUpperCase() : 'Misafir') }

 function loadLocal() {
  try {
   const arr = JSON.parse(localStorage[LOCAL_KEY] || '[]')
   return Array.isArray(arr) ? arr : []
  } catch { return [] }
 }

 function saveLocal(entry) {
  const list = loadLocal().filter(r => !(r.id === entry.id && r.score <= entry.score))
  const existing = list.find(r => r.id === entry.id)
  if (existing) { if (entry.score >= existing.score) Object.assign(existing, entry) }
  else list.push(entry)
  list.sort((a, b) => b.score - a.score)
  try { localStorage[LOCAL_KEY] = JSON.stringify(list.slice(0, 10)) } catch {}
 }

 async function submit(score, trackName) {
  if (!score || score <= 0) return
  const entry = {
   id: playerDocId(), name: pilotName(), score: Math.floor(score),
   track: trackName || 'Bölüm 1', skin: Number(profile.skin || 0), updated: Date.now()
  }
  saveLocal(entry)
  if (!navigator.onLine) return
  try {
   await fetch(`${BASE}/orbitLeaderboard/${encodeURIComponent(entry.id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
     fields: {
      name: { stringValue: entry.name.slice(0, 18) },
      score: { integerValue: String(entry.score) },
      track: { stringValue: entry.track.slice(0, 24) },
      skin: { integerValue: String(entry.skin) },
      updated: { integerValue: String(entry.updated) }
     }
    })
   })
  } catch {}
 }

 async function fetchTop() {
  if (!navigator.onLine) return { source: 'local', rows: loadLocal() }
  try {
   const res = await fetch(`${BASE}:runQuery`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
     structuredQuery: {
      from: [{ collectionId: 'orbitLeaderboard' }],
      orderBy: [{ field: { fieldPath: 'score' }, direction: 'DESCENDING' }],
      limit: 10
     }
    })
   })
   if (!res.ok) throw new Error('status ' + res.status)
   const data = await res.json()
   const rows = data
    .filter(x => x.document && x.document.fields)
    .map(x => {
     const f = x.document.fields
     return {
      id: x.document.name.split('/').pop(),
      name: f.name?.stringValue || 'Pilot',
      score: Number(f.score?.integerValue || 0),
      track: f.track?.stringValue || '',
      skin: Number(f.skin?.integerValue || 0)
     }
    })
    .filter(r => r.score > 0)
   return { source: 'cloud', rows }
  } catch {
   return { source: 'local', rows: loadLocal() }
  }
 }

 return { submit, fetchTop, playerDocId, pilotName }
})()

async function initProfile() {
 try { uid = await api?.current() } catch {}
 key = 'arcade.' + kind + '.' + (uid || 'guest')
 try {
  const cached = JSON.parse(localStorage[key])
  if (cached) {
   profile = normalize(cached.profile)
   pendingOps = cached.pendingOps || []
  }
 } catch {}
 ready = true
 paint()
 syncProfile()
 if (uid) api.authorized().then(() => (admin = true)).catch(() => {})
}

window.addEventListener('offline', () => { linked = false; if (ready) paint() })
window.addEventListener('online', syncProfile)
window.addEventListener('storage', e => { if (e.key === 'pati.player' && uid && e.newValue !== uid) location.reload() })
setInterval(() => { if (!document.hidden && (!linked || inbox.length || pendingOps.length)) syncProfile() }, 25000)

$('account').onclick = () => {
 modal('Hesabım')
 if (uid) {
  add('Oyuncu ID · ' + uid).style.cssText = 'user-select:text;overflow-wrap:anywhere'
  add(linked && !pendingOps.length ? 'Bulut kaydı eşitlendi.' : 'Cihazdaki kayıt eşitleme bekliyor.')
  add(`Tamamlanan: ${profile.cleared} bölüm · ${profile.runs} uçuş · Rekor: ${profile.best}`)
  add('Şimdi eşitle', async () => { await syncProfile(); toast(linked ? 'Eşitlendi' : 'Bağlantıyı kontrol et') })
  if (admin) add('Yönetim paneli', () => window.open('../cat/admin.html', '_blank', 'noopener'))
  add('Tüm oyunlardan çık', async () => {
   if (busy || pendingOps.length) return toast('Önce eşitlemenin bitmesini bekle.')
   stop?.()
   await api.leave()
   localStorage.removeItem('pati.player')
   location.reload()
  })
 } else {
  add('Misafir ilerlemen bu cihazda kalır. Google ile giriş yaptığında hesabının bulut kaydı açılır.')
  add('Google ile giriş yap', async e => {
   e.currentTarget.disabled = true
   try { await api.call('google'); location.reload() }
   catch { toast('Giriş tamamlanamadı. Bağlantını kontrol et.'); e.target.disabled = false }
  }, 'cta')
 }
}

// --- Hangar (Gemiler + Yükseltmeler + Kaplamalar) ---
let hangarTab = 'ships'
function openHangar(tab = hangarTab) {
 if (!ready) return
 hangarTab = tab
 modal('Hangar')
 const tabs = document.createElement('div')
 tabs.className = 'tabs'
 for (const [id, label] of [['ships', 'Gemiler'], ['upgrades', 'Güçlendir'], ['skins', 'Renkler']]) {
  const b = document.createElement('button')
  b.textContent = label
  b.className = tab === id ? 'active' : ''
  b.onclick = () => openHangar(id)
  tabs.append(b)
 }
 $('content').append(tabs)

 add('Bakiye · ' + profile.money + ' ●')

 if (tab === 'ships') {
  SHIPS.forEach(s => {
   const owned = profile.ships.includes(s.id)
   const active = profile.ship === s.id
   const card = document.createElement('div')
   card.className = 'upg-card' + (active ? ' active-card' : '')
   const info = document.createElement('div')
   info.className = 'upg-info'
   info.innerHTML = `<strong>${s.name}</strong><span>${s.perk}</span>`
   const btn = document.createElement('button')
   btn.className = 'upg-buy'
   btn.textContent = active ? 'SEÇİLİ' : owned ? 'SEÇ' : s.price + ' ●'
   btn.disabled = active || (!owned && profile.money < s.price)
   btn.onclick = () => {
    if (!owned && !confirm(`${s.name} için ${s.price} altın harcansın mı?`)) return
    commit({ type: 'ship', ship: s.id })
    window.OrbitAudio?.buy()
    toast(owned ? s.name + ' seçildi!' : s.name + ' alındı!')
    openHangar('ships')
   }
   card.append(info, btn)
   $('content').append(card)
  })
 } else if (tab === 'upgrades') {
  UPGRADES.forEach(u => {
   const lv = profile.upgrades[u.id] || 0
   const max = u.costs.length
   const cost = u.costs[lv]
   const card = document.createElement('div')
   card.className = 'upg-card'
   const info = document.createElement('div')
   info.className = 'upg-info'
   const pips = Array.from({ length: max }, (_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')
   info.innerHTML = `<strong>${u.name}</strong><span>${u.desc}</span><div class="upg-pips">${pips}</div>`
   const btn = document.createElement('button')
   btn.className = 'upg-buy'
   btn.textContent = lv >= max ? 'MAKS' : cost + ' ●'
   btn.disabled = lv >= max || profile.money < cost
   btn.onclick = () => {
    commit({ type: 'upgrade', stat: u.id })
    window.OrbitAudio?.buy()
    toast(u.name + ' Sv.' + (lv + 1) + ' oldu!')
    openHangar('upgrades')
   }
   card.append(info, btn)
   $('content').append(card)
  })
 } else {
  meta.names.forEach((name, i) => {
   const owned = profile.owned.includes(i)
   const b = add(name + '  ·  ' + (profile.skin === i ? 'Seçili' : owned ? 'Kullan' : prices[i] + ' ●'), () => {
    if (!owned && !confirm(name + ' için ' + prices[i] + ' altın harcansın mı?')) return
    commit({ type: 'skin', skin: i })
    window.OrbitAudio?.buy()
    openHangar('skins')
   }, 'skin')
   b.style.setProperty('--paint', meta.colors[i])
   b.disabled = profile.skin === i || (!owned && profile.money < prices[i])
  })
 }
}

$('shop').onclick = () => openHangar('ships')
$('wallet').onclick = () => openHangar('upgrades')

// --- Leaderboard Modal ---
async function openLeaderboard() {
 if (!ready) return
 modal('Skor Tablosu')

 const nickBar = document.createElement('div')
 nickBar.className = 'lb-nick'
 const inp = document.createElement('input')
 inp.maxLength = 18
 inp.placeholder = 'Pilot adın (ör. Nova)'
 inp.value = profile.nick || ''
 const saveBtn = document.createElement('button')
 saveBtn.textContent = 'Kaydet'
 saveBtn.onclick = () => {
  const val = inp.value.trim().slice(0, 18)
  if (!val) return toast('Bir pilot adı yaz.')
  commit({ type: 'nick', nick: val })
  if (profile.best > 0) OrbitBoard.submit(profile.best, 'En İyi')
  toast('Pilot adı güncellendi: ' + val)
 }
 nickBar.append(inp, saveBtn)
 $('content').append(nickBar)

 const status = add('Yükleniyor…')
 const res = await OrbitBoard.fetchTop()
 status.remove()

 const list = document.createElement('div')
 list.className = 'lb-list'
 const myId = OrbitBoard.playerDocId()
 if (!res.rows.length) {
  add('Henüz kayıtlı skor yok. İlk rekoru sen kır!')
 } else {
  res.rows.forEach((r, idx) => {
   const row = document.createElement('div')
   row.className = 'lb-row' + (r.id === myId ? ' me' : '')
   const dotColor = meta.colors[r.skin] || meta.colors[0]
   row.innerHTML = `<span class="lb-rank">${idx + 1}</span><span class="lb-dot" style="background:${dotColor}"></span><div class="lb-name">${escapeHtml(r.name)}<span class="lb-meta">${escapeHtml(r.track || '')}</span></div><span class="lb-score">${r.score}</span>`
   list.append(row)
  })
  $('content').append(list)
 }

 const note = document.createElement('p')
 note.className = 'lb-note'
 note.textContent = res.source === 'cloud'
  ? 'Global ilk 10 pilot (Firebase)'
  : 'Yerel skor listesi gösteriliyor (çevrimdışı veya global tablo kuralı bekleniyor).'
 $('content').append(note)
}

function escapeHtml(s) {
 return String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]))
}

$('board').onclick = openLeaderboard

initProfile()
