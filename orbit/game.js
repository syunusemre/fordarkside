const canvas = $('screen'), c = canvas.getContext('2d'), TAU = Math.PI * 2
const clamp = (a, l, h) => Math.min(h, Math.max(l, a))
const rand = (a, b) => a + Math.random() * (b - a)

let W, H, wide, mode = 'home', t = 0, last = 0, run = {}, keys = {}, dragging, goal
let fx = [], floats = [], rings = [], trails = [], clock = 0, shake = 0, lastMult = 1

// Selected campaign level (1..500) or Endless mode
let selectedMode = 'campaign'
let selectedLevel = 1
let syncedInitialLevel = false

const stars = Array.from({ length: 210 }, () => [Math.random(), Math.random(), Math.random()])
const widthLimit = () => Math.min(W * 0.5 - 30, 380)
const sx = x => W / 2 + x * widthLimit()
const shipY = () => H - Math.max(138, H * 0.22)

const POWER_META = {
 beam:    { icon: '🔆', short: 'Işın',   label: 'IŞIN SİLAHI!',     col: '#4dfcff', dur: 5 },
 flame:   { icon: '☄️', short: 'Alev',   label: 'ALEV SİLAHI!',     col: '#ff6a2b', dur: 6 },
 spread:  { icon: '⚡', short: 'Lazer',  label: 'ÇİFT LAZER!',      label3: 'ÜÇLÜ LAZER!', col: '#56f6ff', dur: 7.5 },
 rapid:   { icon: '🔥', short: 'Hızlı',  label: 'HIZLI ATEŞ!',      col: '#ffaa33', dur: 6.5 },
 missile: { icon: '🚀', short: 'Füze',   label: 'GÜDÜMLÜ FÜZE!',    col: '#d57bff', dur: 6 },
 slow:    { icon: '❄️', short: 'Yavaş',  label: 'ZAMAN YAVAŞLADI!', col: '#7dd3ff', dur: 5 },
 shield:  { icon: '🛡️', short: 'Kalkan', label: 'SÜPER KALKAN!',    col: '#62ffe8', dur: 4.5 },
 heal:    { icon: '♥',  short: 'Tamir',  label: 'TAMİR +1 ♥',       col: '#5dff9e', dur: 0 }
}

const TIMED_BUFFS = ['beam', 'flame', 'spread', 'rapid', 'missile', 'slow']

function resize() {
 const w = innerWidth, h = innerHeight
 const d = Math.min(devicePixelRatio || 1, 2, 1900 / Math.max(w, h))
 canvas.width = w * d
 canvas.height = h * d
 wide = w > h
 H = wide ? 580 : Math.min(970, 420 * h / w)
 W = H * w / h
 c.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0)
}
resize()
addEventListener('resize', resize)

// --- Drawing helpers ---
function gradient(y, b, ...colors) {
 const g = c.createLinearGradient(0, y, 0, b)
 colors.forEach((s, i) => g.addColorStop(i / (colors.length - 1), s))
 return g
}
function block(x, y, w, h, col) { c.fillStyle = col; c.fillRect(x, y, w, h) }
function poly(col, ...a) {
 c.fillStyle = col
 c.beginPath()
 c.moveTo(a[0], a[1])
 for (let i = 2; i < a.length; i += 2) c.lineTo(a[i], a[i + 1])
 c.closePath()
 c.fill()
}
function disc(x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill() }
function glow(x, y, r, col) {
 const g = c.createRadialGradient(x, y, 0, x, y, r)
 g.addColorStop(0, col)
 g.addColorStop(1, col.slice(0, 7) + '00')
 block(x - r, y - r, 2 * r, 2 * r, g)
}
function burst(x, y, col, n = 15, spd = 160, debris = false) {
 for (let i = 0; i < n; i++) {
  const ang = Math.random() * TAU
  const v = rand(spd * 0.25, spd)
  const roll = Math.random()
  const type = debris && roll < 0.36 ? 'shard' : roll < 0.72 ? 'spark' : 'dust'
  fx.push({
   x, y, col, type,
   vx: Math.cos(ang) * v,
   vy: Math.sin(ang) * v,
   life: type === 'dust' ? rand(0.32, 0.72) : rand(0.18, 0.58),
   maxLife: 0.65,
   size: type === 'shard' ? rand(3.5, 7) : type === 'dust' ? rand(5, 11) : rand(2, 4.5),
   rot: rand(0, TAU),
   vrot: rand(-9, 9)
  })
 }
}
function withBloom(fn) {
 c.save()
 c.globalCompositeOperation = 'lighter'
 fn()
 c.restore()
}
function addRing(x, y, col, maxR = 65) {
 rings.push({ x, y, col, r: 8, maxR, life: 0.36, maxLife: 0.36 })
}
function addFloat(x, y, text, col = '#fff', size = 14) {
 floats.push({ x, y, text, col, size, life: 0.95, maxLife: 0.95 })
}
function addShake(amount) {
 shake = Math.max(shake, amount)
}

// --- Sound button ---
function syncSoundBtn() {
 const muted = window.OrbitAudio?.muted
 $('sound').textContent = muted ? '🔇' : '🔊'
 $('sound').setAttribute('aria-pressed', String(!muted))
}
$('sound').onclick = () => {
 window.OrbitAudio?.toggle()
 syncSoundBtn()
}
syncSoundBtn()

// --- Procedural Level Selector & Level Picker Modal ---
function currentHomeCfg() {
 return selectedMode === 'endless' ? OrbitLevels.getEndless(1) : OrbitLevels.get(selectedLevel)
}

function stage() {
 const maxLv = Math.max(1, profile?.maxLevel || 1)
 if (selectedLevel > maxLv) selectedLevel = maxLv
 if (selectedMode === 'endless') {
  $('stage').textContent = 'SONSUZ MOD · REKOR ' + (profile?.endlessBest || 0)
  $('track').textContent = '∞ Sonsuz Uzay'
 } else {
  const cfg = OrbitLevels.get(selectedLevel)
  $('stage').textContent = `BÖLÜM ${String(cfg.level).padStart(2, '0')} · ${cfg.tag}`
  $('track').textContent = cfg.isAnomaly ? `⚡ ${cfg.anomaly.name}` : cfg.sectorName
 }
}

window.onProfileReady = () => {
 if (!syncedInitialLevel && profile) {
  syncedInitialLevel = true
  selectedLevel = Math.max(1, profile.maxLevel || 1)
 }
 stage()
}

$('prev').onclick = () => {
 const maxLv = Math.max(1, profile?.maxLevel || 1)
 if (selectedMode === 'endless') {
  selectedMode = 'campaign'
  selectedLevel = maxLv
 } else if (selectedLevel > 1) {
  selectedLevel--
 } else {
  selectedMode = 'endless'
 }
 stage()
}

$('next').onclick = () => {
 const maxLv = Math.max(1, profile?.maxLevel || 1)
 if (selectedMode === 'endless') {
  selectedMode = 'campaign'
  selectedLevel = 1
 } else if (selectedLevel < maxLv) {
  selectedLevel++
 } else {
  selectedMode = 'endless'
 }
 stage()
}

let levelsTab = 'levels'
function openLevelPicker(tab = levelsTab) {
 if (!ready) return
 levelsTab = tab
 const maxLv = Math.max(1, profile.maxLevel || 1)
 const cleared = Math.max(profile.cleared || 0, maxLv - 1)
 const claimable = claimableMilestonesCount()
 modal('Bölümler & Ödüller')

 const tabs = document.createElement('div')
 tabs.className = 'tabs'
 const bLvl = document.createElement('button')
 bLvl.textContent = 'Bölümler (' + cleared + '/500)'
 bLvl.className = tab === 'levels' ? 'active' : ''
 bLvl.onclick = () => openLevelPicker('levels')
 const bMs = document.createElement('button')
 bMs.textContent = claimable > 0 ? `Ödüller (${claimable}🎁)` : 'Ödüller'
 bMs.className = tab === 'milestones' ? 'active' : ''
 bMs.onclick = () => openLevelPicker('milestones')
 tabs.append(bLvl, bMs)
 $('content').append(tabs)

 if (tab === 'milestones') {
  add(`Tamamlanan bölüm: ${cleared} · Bölümleri bitirerek büyük altın ödülleri kazan!`)
  MILESTONES.forEach(m => {
   const claimed = profile.milestones.includes(m.id)
   const canClaim = cleared >= m.need && !claimed
   const card = document.createElement('div')
   card.className = 'ms-card' + (canClaim ? ' ready' : claimed ? ' done' : '')
   const info = document.createElement('div')
   info.className = 'ms-info'
   info.innerHTML = `<strong>${m.label}</strong><span>İlerleme: ${Math.min(cleared, m.need)} / ${m.need} · Ödül: +${m.gold} ●</span>`
   const btn = document.createElement('button')
   btn.className = 'ms-claim' + (canClaim ? ' ready' : '')
   btn.textContent = claimed ? 'ALINDI ✓' : canClaim ? '+' + m.gold + ' ● AL' : m.gold + ' ●'
   btn.disabled = !canClaim
   btn.onclick = () => {
    commit({ type: 'milestone', mid: m.id })
    window.OrbitAudio?.buy()
    toast(`+${m.gold} altın ödülü alındı!`)
    openLevelPicker('milestones')
   }
   card.append(info, btn)
   $('content').append(card)
  })
  return
 }

 const endBtn = add('∞  Sonsuz Uzay Modu  ·  Rekor: ' + (profile.endlessBest || 0), () => {
  selectedMode = 'endless'
  stage()
  $('panel').close()
 }, selectedMode === 'endless' ? 'cta' : '')
 endBtn.style.marginBottom = '10px'

 const maxSectorShown = Math.min(Math.ceil(OrbitLevels.MAX_LEVEL / 10), Math.ceil(maxLv / 10) + 1)
 for (let s = 0; s < maxSectorShown; s++) {
  const firstLv = s * 10 + 1
  const sample = OrbitLevels.get(firstLv)
  const head = document.createElement('div')
  head.className = 'lvl-sector-head'
  head.innerHTML = `<span>SEKTÖR ${s + 1} · ${sample.sectorName}</span><span>${sample.mechanic}</span>`
  $('content').append(head)

  const grid = document.createElement('div')
  grid.className = 'lvl-grid'
  for (let i = 0; i < 10; i++) {
   const lv = firstLv + i
   if (lv > OrbitLevels.MAX_LEVEL) break
   const locked = lv > maxLv
   const isCleared = lv < maxLv
   const isBoss = (i === 9)
   const b = document.createElement('button')
   b.className = 'lvl-btn' + (isBoss ? ' boss' : '') + (isCleared ? ' cleared' : '') + (locked ? ' locked' : '') + (selectedMode === 'campaign' && selectedLevel === lv ? ' cur' : '')
   b.textContent = isBoss ? '⚡' + lv : String(lv)
   b.disabled = locked
   b.onclick = () => {
    selectedMode = 'campaign'
    selectedLevel = lv
    stage()
    $('panel').close()
   }
   grid.append(b)
  }
  $('content').append(grid)
 }
}

$('route-pick').onclick = () => openLevelPicker('levels')
$('route-pick').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLevelPicker('levels') } }
$('levels-btn').onclick = () => openLevelPicker(claimableMilestonesCount() > 0 ? 'milestones' : 'levels')
stage()

// --- Views & Lifecycle ---
function view(m) {
 keys = {}
 goal = dragging = null
 mode = m
 $('panel').close()
 $('home').hidden = $('nav').hidden = m !== 'home'
 $('controls').hidden = $('hud').hidden = $('buffs').hidden = m !== 'play'
 if (m !== 'play') {
  $('distance').classList.remove('boss-mode')
  $('anomaly-banner').hidden = true
 }
}

function getStats() {
 const u = profile.upgrades || { fire: 0, shield: 0, hull: 0, magnet: 0 }
 const ship = SHIPS.find(s => s.id === profile.ship) || SHIPS[0]
 return {
  ship,
  fireRate: Math.max(0.11, (0.23 - (u.fire || 0) * 0.024) * ship.fireMul),
  moveSpeed: 550 * ship.speedMul,
  shieldDur: (3.0 + (u.shield || 0) * 0.5) * ship.shieldMul,
  shieldCd: Math.max(5.8, (10 - (u.shield || 0) * 0.8) / Math.max(1, ship.shieldMul * 0.92)),
  maxHp: ([3, 4, 4, 5, 6][u.hull || 0] || 3) + (ship.bonusHp || 0),
  safeDur: 1.8 + ((u.hull || 0) >= 2 ? 0.35 : 0) + ((u.hull || 0) >= 4 ? 0.25 : 0),
  magnetR: [45, 110, 165, 220, 280][u.magnet || 0] || 45,
  twinBase: !!ship.twinBase,
  rewardMul: ship.rewardMul || 1
 }
}

function applyAnomalyBanner(cfg) {
 const el = $('anomaly-banner')
 if (cfg.anomaly) {
  el.textContent = `⚡ ${cfg.anomaly.name} · ${cfg.anomaly.desc}`
  el.hidden = false
 } else {
  el.hidden = true
 }
}

function start() {
 if (!ready) return toast('Hesabın hazırlanıyor…')
 window.OrbitAudio?.unlock()
 const st = getStats()
 const endless = selectedMode === 'endless'
 const cfg = endless ? OrbitLevels.getEndless(1) : OrbitLevels.get(selectedLevel)
 t = 0
 fx = []
 floats = []
 rings = []
 trails = []
 shake = 0
 lastMult = 1
 run = {
  cfg,
  score: 0,
  power: 1,
  active: 0,
  progress: 0,
  coins: 0,
  endless,
  wave: 1,
  waveStart: 0,
  x: 0,
  bank: 0,
  hp: st.maxHp,
  maxHp: st.maxHp,
  safe: 0,
  leakGrace: 0,
  dropCd: 0,
  bottomFlash: 0,
  stats: st,
  rocks: [],
  shots: [],
  flames: [],
  missiles: [],
  eShots: [],
  pickups: [],
  boss: null,
  bossDone: false,
  next: 0.85,
  nextPickup: rand(8.5, 13.5) / cfg.pickupMul,
  fire: 0.2,
  flameTick: 0,
  beamTick: 0,
  missileTick: 0,
  span: cfg.span,
  combo: 0,
  maxCombo: 0,
  comboTimer: 0,
  buffs: {
   beam: { t: 0, max: POWER_META.beam.dur },
   flame: { t: 0, max: POWER_META.flame.dur },
   spread: { t: 0, max: POWER_META.spread.dur, lv: 0 },
   rapid: { t: 0, max: POWER_META.rapid.dur },
   missile: { t: 0, max: POWER_META.missile.dur },
   slow: { t: 0, max: POWER_META.slow.dur }
  },
  label: endless ? 'Dalga 1' : `Bölüm ${cfg.level}`
 }
 $('combo').hidden = true
 $('buffs').replaceChildren()
 lastBuffDom = ''
 view('play')
 applyAnomalyBanner(cfg)
 addFloat(W / 2, H * 0.34, cfg.banner, cfg.isAnomaly ? '#ff8aa4' : '#72efff', 18)
}
$('start').onclick = start

function finish(win) {
 if (mode !== 'play') return
 const cfg = run.cfg
 const st = run.stats
 const lvBonus = cfg.isAnomaly ? 650 : 320 + cfg.sector * 60
 const score = Math.floor((run.score + (win ? lvBonus : 0)) * st.rewardMul)
 const firstClear = win && !run.endless && cfg.level >= (profile.maxLevel || 1)
 const clearGold = win
  ? (firstClear
   ? (cfg.isAnomaly ? 40 + Math.min(30, cfg.sector * 4) : 16 + Math.min(20, cfg.sector * 2))
   : (cfg.isAnomaly ? 15 : 6))
  : 0
 const scoreGold = Math.min(25, Math.floor(score / 900))
 const gold = Math.round((run.coins + scoreGold + clearGold) * st.rewardMul)
 const record = score > profile.best
 const trackLabel = run.endless ? 'Sonsuz · Dalga ' + run.wave : `Bölüm ${cfg.level} · ${cfg.sectorName}`
 commit({ type: 'run', score, gold, win, endless: run.endless, level: run.endless ? 0 : cfg.level })
 OrbitBoard.submit(score, trackLabel)
 if (win) window.OrbitAudio?.win()
 else window.OrbitAudio?.lose()
 view('result')

 modal(win ? (cfg.isAnomaly ? 'Anomali Aşıldı!' : `Bölüm ${cfg.level} Tamam!`) : (run.endless ? 'Uçuş tamamlandı' : 'Gemi hasar aldı'), true)
 if (record) add('🏆 Yeni kişisel rekor!').style.color = '#ffdc57'
 if (claimableMilestonesCount() > 0) {
  const bGift = add('🎁 Yeni bölüm ödülün hazır! Almak için tıkla', () => { view('home'); openLevelPicker('milestones') })
  bGift.style.borderColor = '#ffcf44'
  bGift.style.color = '#ffcf44'
 }

 const grid = document.createElement('div')
 grid.className = 'result-grid'
 grid.innerHTML =
  `<div class="result-stat"><small>PUAN</small><strong>${score}</strong></div>` +
  `<div class="result-stat"><small>ALTIN</small><strong>+${gold}</strong></div>` +
  `<div class="result-stat"><small>MAKS KOMBO</small><strong>x${1 + Math.min(4, Math.floor(run.maxCombo / 5))}</strong></div>`
 $('content').append(grid)

 add(trackLabel + (run.endless ? '' : ' · %' + Math.floor(clamp(run.progress, 0, 1) * 100) + ' tamamlandı'))
 const hasNext = win && !run.endless && cfg.level < OrbitLevels.MAX_LEVEL
 if (hasNext) {
  add(`Sonraki bölüm (Bölüm ${cfg.level + 1})`, () => {
   selectedLevel = cfg.level + 1
   stage()
   start()
  }, 'cta')
 }
 add('Yeniden oyna', start, hasNext ? '' : 'cta')
 add('Hangar', () => { view('home'); openHangar('upgrades') })
 add('Bölüm Seç', () => { view('home'); openLevelPicker() })
 add('Ana menü', () => view('home'))
}

function pause() {
 if (mode !== 'play') return
 view('paused')
 modal('Mola', true)
 add('Devam et', () => { view('play'); applyAnomalyBanner(run.cfg) }, 'cta')
 add('Yeniden başla', start)
 add('Ana menü', () => view('home'))
}
$('pause').onclick = pause
$('panel').oncancel = e => {
 if ($('close').hidden) {
  e.preventDefault()
  if (mode === 'paused') { view('play'); applyAnomalyBanner(run.cfg) }
 }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) pause() })
window.addEventListener('blur', pause)

function activate() {
 if (mode === 'play' && run.power >= 1) {
  run.active = Math.max(run.active, run.stats.shieldDur)
  run.power = 0
  window.OrbitAudio?.shield()
  addRing(sx(run.x), shipY(), '#62ffe8', 90)
  addFloat(sx(run.x), shipY() - 48, 'KALKAN!', '#7ffeff', 15)
 }
}
$('boost').onpointerdown = e => { e.preventDefault(); window.OrbitAudio?.unlock(); activate() }
for (const id of ['l', 'r']) {
 $(id).onpointerdown = e => { goal = null; keys[id] = true; e.target.setPointerCapture(e.pointerId) }
 $(id).onlostpointercapture = () => (keys[id] = false)
}

window.onkeydown = e => {
 if (e.code === 'KeyM' && document.activeElement?.tagName !== 'INPUT') {
  window.OrbitAudio?.toggle()
  syncSoundBtn()
  return
 }
 if (mode === 'home' && e.code === 'Space' && !$('panel').open && document.activeElement === document.body) {
  e.preventDefault()
  start()
  return
 }
 if (mode !== 'play') return
 if (e.key === 'Escape' || e.code === 'KeyP') pause()
 if (e.code === 'Space') { e.preventDefault(); activate() }
 if (['ArrowRight', 'ArrowLeft', 'KeyA', 'KeyD'].includes(e.code)) { goal = null; keys[e.code] = true }
}
window.onkeyup = e => (keys[e.code] = false)

canvas.onpointerdown = e => {
 if (mode !== 'play') return
 window.OrbitAudio?.unlock()
 dragging = e.pointerId
 canvas.setPointerCapture(dragging)
 canvas.onpointermove(e)
}
canvas.onpointermove = e => {
 if (e.pointerId === dragging) goal = clamp((e.clientX / innerWidth - 0.5) * W / widthLimit(), -1, 1)
}
canvas.onlostpointercapture = () => (dragging = null)

function steer(x, dt, speed) {
 const dir = Number(!!(keys.ArrowRight || keys.KeyD || keys.r)) - Number(!!(keys.ArrowLeft || keys.KeyA || keys.l))
 return clamp(x + clamp(goal == null ? dir : ((goal - x) * 9), -1, 1) * speed * dt, -1, 1)
}

// --- Combo, Damage & Rewards ---
function comboMult() {
 return 1 + Math.min(4, Math.floor(run.combo / 5))
}
function bumpCombo(x, y, baseScore, labelCol = '#fff') {
 run.combo++
 run.maxCombo = Math.max(run.maxCombo, run.combo)
 run.comboTimer = 3.6
 const m = comboMult()
 const pts = Math.round(baseScore * m)
 run.score += pts
 if (m > lastMult) {
  lastMult = m
  addFloat(x, y - 18, 'KOMBO x' + m + '!', '#ffcf44', 16)
  const el = $('combo')
  el.classList.remove('pop')
  void el.offsetWidth
  el.classList.add('pop')
 } else if (baseScore >= 50) {
  addFloat(x, y - 6, '+' + pts, labelCol, 13)
 }
 return pts
}
function hurtShip(a, y) {
 if (a.safe > 0 || a.active > 0) return
 a.hp--
 a.safe = a.stats.safeDur
 a.combo = 0
 a.comboTimer = 0
 lastMult = 1
 addShake(10)
 window.OrbitAudio?.hurt()
 burst(sx(a.x), y, '#ff536a', 24, 190)
 addRing(sx(a.x), y, '#ff536a', 72)
 addFloat(sx(a.x), y - 34, '-1 ♥', '#ff536a', 17)
}
function meteorLeaked(a, bx) {
 if (a.leakGrace > 0) return
 a.hp--
 a.leakGrace = 0.45
 a.bottomFlash = 0.65
 a.combo = 0
 a.comboTimer = 0
 lastMult = 1
 addShake(8)
 window.OrbitAudio?.leak()
 addFloat(clamp(bx, 60, W - 60), H - 34, '-1 ♥ KAÇTI!', '#ff536a', 16)
}

// --- Spawning ---
function pickRandomPowerKind() {
 const pool = ['spread', 'spread', 'rapid', 'rapid', 'beam', 'flame', 'flame', 'missile', 'slow', 'shield']
 if (run.hp < run.maxHp) pool.push('heal', 'heal')
 else pool.push('heal')
 return pool[Math.floor(Math.random() * pool.length)]
}

function spawnPickupAt(x, y) {
 const kind = pickRandomPowerKind()
 run.pickups.push({ x: clamp(x, -0.86, 0.86), y, kind, vy: 84, spin: 0 })
}

function maybeDropPickup(x, y, chance) {
 if (run.dropCd > 0) return
 const mul = run.cfg?.pickupMul || 1
 if (Math.random() <= chance * mul) {
  run.dropCd = 2.6
  spawnPickupAt(x, y)
 }
}

function spawnBoss() {
 const a = run
 const Bdef = a.cfg.boss
 if (!Bdef) return
 a.boss = {
  name: Bdef.name,
  x: 0,
  y: -70,
  targetY: Math.max(105, H * 0.2),
  r: 44,
  hp: Bdef.hp,
  maxHp: Bdef.hp,
  dx: 0.34 + Math.min(0.4, Bdef.tier * 0.045),
  fire: 1.5,
  pattern: 0,
  flash: 0,
  col: Bdef.col,
  tier: Bdef.tier
 }
 window.OrbitAudio?.bossWarn()
 addShake(7)
 addFloat(W / 2, H * 0.34, '⚠ ' + a.boss.name.toUpperCase(), '#ff6b8b', 20)
}

function activeOffenseCount(a) {
 return Number(a.buffs.beam.t > 0) + Number(a.buffs.flame.t > 0) + Number(a.buffs.spread.t > 0) + Number(a.buffs.rapid.t > 0) + Number(a.buffs.missile.t > 0)
}

function pickWeightedKind(w) {
 const total = (w.rock || 0) + (w.heavy || 0) + (w.split || 0) + (w.drone || 0)
 let r = Math.random() * total
 if ((r -= (w.drone || 0)) < 0) return 'drone'
 if ((r -= (w.split || 0)) < 0) return 'split'
 if ((r -= (w.heavy || 0)) < 0) return 'heavy'
 return 'rock'
}

function spawnWave() {
 const a = run, cfg = a.cfg
 const off = activeOffenseCount(a)
 const localT = t - a.waveStart
 const ramp = Math.min(0.08, localT * 0.0016)
 const anomBoost = cfg.anomaly?.id === 'overdrive' ? 1.2 : 1
 const speedBoost = cfg.speedMul * anomBoost * (1 + Math.min(0.28, off * 0.08))

 a.next = Math.max(0.38, (cfg.spawnInterval * rand(0.84, 1.16) - Math.min(0.14, localT * 0.002)) / (1 + off * 0.16))
 const count = 1 + Math.floor(rand(0, cfg.countFactor + Math.min(0.55, localT / 40) + off * 0.22))
 const lanes = [-0.85, -0.43, 0, 0.43, 0.85]

 for (let j = 0; j < count; j++) {
  if (!lanes.length) break
  const x = lanes.splice(Math.floor(rand(0, lanes.length)), 1)[0]
  const kind = pickWeightedKind(cfg.weights)
  const phase = rand(0, TAU)
  if (kind === 'drone') {
   a.rocks.push({
    x, y: -36, r: 22, kind: 'drone', hp: cfg.droneHp, maxHp: cfg.droneHp,
    dx: rand(-0.3, 0.3), spin: 0, v: (rand(0.13, 0.17) + ramp * 0.7) * speedBoost,
    fire: rand(1.1, 1.9), flash: 0, phase
   })
  } else if (kind === 'split') {
   a.rocks.push({
    x, y: -36, r: 25, kind: 'split', hp: 2, maxHp: 2,
    dx: rand(-0.24, 0.24), spin: rand(-1.9, 1.9), v: (rand(0.15, 0.2) + ramp * 0.85) * speedBoost,
    flash: 0, phase
   })
  } else if (kind === 'heavy') {
   a.rocks.push({
    x, y: -36, r: 30, kind: 'heavy', hp: cfg.heavyHp, maxHp: cfg.heavyHp,
    dx: rand(-0.24, 0.24), spin: rand(-1.8, 1.8), v: (rand(0.135, 0.175) + ramp * 0.75) * speedBoost,
    flash: 0, phase
   })
  } else {
   a.rocks.push({
    x, y: -36, r: 20, kind: 'rock', hp: 1, maxHp: 1,
    dx: rand(-0.26, 0.26), spin: rand(-2.1, 2.1), v: (rand(0.165, 0.22) + ramp) * speedBoost,
    flash: 0, phase
   })
  }
 }
}

function damageRock(a, b, dmg, hitX, hitY) {
 if (b.dead) return
 b.hp -= dmg
 b.flash = 1
 if (b.hp <= 0) {
  const bx = sx(b.x)
  const big = b.kind === 'heavy' || b.kind === 'drone'
  window.OrbitAudio?.explode(big)
  if (big) addShake(4.5)
  burst(bx, b.y, b.kind === 'drone' ? '#ff668f' : (b.kind === 'split' ? '#c77dff' : '#ffad69'), big ? 22 : 14, big ? 190 : 155, true)
  if (big) addRing(bx, b.y, b.kind === 'drone' ? '#ff668f' : '#ffad69', 50)
  const base = b.kind === 'drone' ? 95 : b.kind === 'heavy' ? 70 : b.kind === 'split' ? 50 : 25
  const coinDrop = b.kind === 'drone' ? 2 : b.kind === 'heavy' ? 1 : 0
  a.coins += coinDrop
  bumpCombo(bx, b.y, base, '#ffd485')
  if (b.kind === 'drone') maybeDropPickup(b.x, b.y, 0.22)
  else if (b.kind === 'heavy') maybeDropPickup(b.x, b.y, 0.16)
  else if (b.kind === 'split') {
   for (const dir of [-1, 1]) {
    a.rocks.push({
     x: clamp(b.x + dir * 0.08, -0.9, 0.9), y: b.y, r: 14, kind: 'rock', hp: 1, maxHp: 1,
     dx: dir * rand(0.26, 0.42), spin: dir * 3.5, v: b.v * 1.15, flash: 0, phase: rand(0, TAU)
    })
   }
   maybeDropPickup(b.x, b.y, 0.11)
  } else {
   maybeDropPickup(b.x, b.y, 0.045)
  }
  b.dead = true
 } else {
  window.OrbitAudio?.hit()
  burst(hitX, hitY, '#ffe5b4', 4, 85)
 }
}

function damageBoss(a, dmg, hitX, hitY) {
 const B = a.boss
 if (!B) return
 B.hp -= dmg
 B.flash = 1
 window.OrbitAudio?.hit()
 burst(hitX, hitY, B.col, 5, 100)
 if (B.hp <= 0) {
  const bx = sx(B.x)
  const bonus = 450 + B.tier * 160
  const bonusGold = 18 + Math.min(28, B.tier * 4)
  a.score += bonus
  a.coins += bonusGold
  window.OrbitAudio?.bossDown()
  addShake(15)
  burst(bx, B.y, B.col, 44, 270, true)
  burst(bx, B.y, '#ffe674', 26, 210, false)
  addRing(bx, B.y, B.col, 130)
  addRing(bx, B.y, '#ffe674', 90)
  addFloat(bx, B.y, '+' + bonus + ' PUAN!', '#ffe674', 20)
  addFloat(bx, B.y + 24, '+' + bonusGold + ' ●', '#5dff9e', 16)
  a.eShots = []
  a.boss = null
  if (a.endless) {
   a.wave++
   a.waveStart = t
   a.cfg = OrbitLevels.getEndless(a.wave)
   a.span = a.cfg.span
   applyAnomalyBanner(a.cfg)
   addFloat(W / 2, H * 0.34, a.cfg.banner, a.cfg.isAnomaly ? '#ff8aa4' : '#72efff', 18)
   if (a.hp < a.maxHp) { a.hp++; addFloat(sx(a.x), shipY() - 40, 'DALGA TAMİRİ +1 ♥', '#5dff9e', 15) }
  } else {
   a.bossDone = true
   setTimeout(() => { if (mode === 'play') finish(true) }, 750)
  }
 }
}

// --- Anomaly Helpers ---
function getGravityWells() {
 return [
  { x: W * (0.3 + Math.sin(clock * 0.7) * 0.08), y: H * (0.34 + Math.cos(clock * 0.9) * 0.06), r: 22 },
  { x: W * (0.7 - Math.sin(clock * 0.7) * 0.08), y: H * (0.44 - Math.cos(clock * 0.9) * 0.06), r: 22 }
 ]
}
function getMovingPlanet() {
 return { x: W * (0.5 + Math.sin(clock * 0.55) * 0.32), y: H * (0.38 + Math.sin(clock * 1.1) * 0.04), r: 40 }
}

// --- Update ---
function update(dt) {
 const a = run, cfg = a.cfg, y = shipY(), st = a.stats
 const prev = a.x
 a.x = steer(a.x, dt, st.moveSpeed / widthLimit())
 a.bank += (clamp((a.x - prev) * 20, -0.36, 0.36) - a.bank) * dt * 9

 const shipPx = sx(a.x)
 const timeScale = a.buffs.slow.t > 0 ? 0.42 : 1
 const anomId = cfg.anomaly?.id || null

 // Engine exhaust trail
 if (Math.random() < 0.7) {
  const tCol = a.buffs.flame.t > 0 ? '#ff6a2b' : a.buffs.beam.t > 0 ? '#4dfcff' : a.buffs.rapid.t > 0 ? '#ffaa33' : '#56f6ff'
  trails.push({ x: shipPx + rand(-4, 4), y: y + 26, r: rand(3, 6), life: 0.28, col: tCol })
 }

 // Timers
 a.score += dt * 10
 a.safe = Math.max(0, a.safe - dt)
 a.leakGrace = Math.max(0, a.leakGrace - dt)
 a.dropCd = Math.max(0, a.dropCd - dt)
 a.bottomFlash = Math.max(0, a.bottomFlash - dt * 1.4)
 a.fire -= dt
 a.flameTick -= dt
 a.beamTick -= dt
 a.missileTick -= dt
 a.next -= dt * timeScale
 a.nextPickup -= dt
 a.active = Math.max(0, a.active - dt)
 a.power = Math.min(1, a.power + dt / st.shieldCd)
 shake = Math.max(0, shake - dt * 28)

 if (a.comboTimer > 0) {
  a.comboTimer -= dt
  if (a.comboTimer <= 0) { a.combo = 0; lastMult = 1 }
 }

 for (const k of TIMED_BUFFS) {
  if (a.buffs[k].t > 0) {
   a.buffs[k].t = Math.max(0, a.buffs[k].t - dt)
   if (k === 'spread' && a.buffs.spread.t <= 0) a.buffs.spread.lv = 0
  }
 }

 // Random falling power-ups from the top
 if (a.nextPickup <= 0) {
  const overMul = anomId === 'overdrive' ? 0.75 : 1
  a.nextPickup = (rand(10.5, 16.5) / cfg.pickupMul) * overMul
  spawnPickupAt(rand(-0.82, 0.82), -26)
 }

 // Progress, Boss, or Stage Completion
 const elapsed = t - a.waveStart
 if (a.endless) {
  if (!a.boss) {
   a.progress = clamp(elapsed / a.span, 0, 1)
   a.label = `Dalga ${a.wave} · ${Math.ceil(Math.max(0, a.span - elapsed))} sn`
   if (elapsed >= a.span) spawnBoss()
  } else {
   a.progress = clamp(a.boss.hp / a.boss.maxHp, 0, 1)
   a.label = '⚠ ' + a.boss.name
  }
 } else {
  if (!a.boss && !a.bossDone) {
   a.progress = clamp(elapsed / a.span, 0, 1)
   a.label = `Bölüm ${cfg.level} · ${Math.ceil(Math.max(0, a.span - elapsed))} sn`
   if (elapsed >= a.span) {
    if (cfg.boss) spawnBoss()
    else {
     a.bossDone = true
     finish(true)
     return
    }
   }
  } else if (a.boss) {
   a.progress = clamp(a.boss.hp / a.boss.maxHp, 0, 1)
   a.label = '⚠ ' + a.boss.name
  }
 }

 // --- WEAPONS ---
 if (a.buffs.beam.t > 0 && a.beamTick <= 0) {
  a.beamTick = 0.085
  window.OrbitAudio?.beam()
  const beamHalfW = 20
  for (const b of a.rocks) {
   if (b.dead || b.y > y - 10) continue
   if (Math.abs(sx(b.x) - shipPx) < b.r + beamHalfW) damageRock(a, b, 1, sx(b.x), b.y)
  }
  if (a.boss && Math.abs(sx(a.boss.x) - shipPx) < a.boss.r + beamHalfW) {
   damageBoss(a, 1, shipPx, a.boss.y + a.boss.r * 0.6)
  }
 }

 if (a.buffs.flame.t > 0 && a.flameTick <= 0) {
  a.flameTick = a.buffs.rapid.t > 0 ? 0.065 : 0.095
  window.OrbitAudio?.flame()
  for (let i = 0; i < 2; i++) {
   a.flames.push({ x: shipPx + rand(-10, 10), y: y - 34, vx: rand(-95, 95), vy: rand(-520, -400), r: rand(12, 19), life: 0.46, maxLife: 0.46 })
  }
 }

 if (a.buffs.missile.t > 0 && a.missileTick <= 0) {
  a.missileTick = a.buffs.rapid.t > 0 ? 0.42 : 0.6
  window.OrbitAudio?.missile()
  a.missiles.push({ x: shipPx - 14, y: y - 24, vx: -70, vy: -260, life: 3.2 })
  a.missiles.push({ x: shipPx + 14, y: y - 24, vx: 70, vy: -260, life: 3.2 })
 }

 if (a.fire <= 0) {
  const overFire = anomId === 'overdrive' ? 0.78 : 1
  const rate = (a.buffs.rapid.t > 0 ? st.fireRate * 0.54 : st.fireRate) * overFire
  a.fire = rate
  const sp = Math.min(2, (st.twinBase ? 1 : 0) + (a.buffs.spread.t > 0 ? a.buffs.spread.lv : 0))
  if (a.buffs.beam.t <= 0 && a.buffs.flame.t <= 0) window.OrbitAudio?.laser(sp > 0)
  if (sp >= 2) {
   a.shots.push({ x: a.x, y: y - 38, vx: 0, vy: -840 })
   a.shots.push({ x: a.x - 0.04, y: y - 32, vx: -0.25, vy: -810 })
   a.shots.push({ x: a.x + 0.04, y: y - 32, vx: 0.25, vy: -810 })
  } else if (sp === 1) {
   a.shots.push({ x: a.x - 0.045, y: y - 34, vx: -0.04, vy: -820 })
   a.shots.push({ x: a.x + 0.045, y: y - 34, vx: 0.04, vy: -820 })
  } else {
   a.shots.push({ x: a.x, y: y - 36, vx: 0, vy: -820 })
  }
 }

 if (!a.boss && !a.bossDone && a.next <= 0 && (a.endless || elapsed < a.span - 2)) {
  spawnWave()
 }

 // Update player shots
 for (const s of a.shots) {
  s.y += s.vy * dt
  s.x += s.vx * dt
 }

 // Update flames
 for (const fl of a.flames) {
  fl.x += fl.vx * dt
  fl.y += fl.vy * dt
  fl.r += dt * 26
  fl.life -= dt
  if (fl.life <= 0) { fl.dead = true; continue }
  for (const b of a.rocks) {
   if (b.dead) continue
   if (Math.hypot(sx(b.x) - fl.x, b.y - fl.y) < b.r + fl.r * 0.85) {
    fl.dead = true
    damageRock(a, b, 1, fl.x, fl.y)
    break
   }
  }
  if (!fl.dead && a.boss && Math.hypot(sx(a.boss.x) - fl.x, a.boss.y - fl.y) < a.boss.r + fl.r * 0.7) {
   fl.dead = true
   damageBoss(a, 1, fl.x, fl.y)
  }
 }

 // Update homing missiles
 for (const m of a.missiles) {
  m.life -= dt
  if (m.life <= 0) { m.dead = true; continue }
  let tx = null, ty = null, bestD = 99999
  if (a.boss) { tx = sx(a.boss.x); ty = a.boss.y; bestD = Math.hypot(tx - m.x, ty - m.y) }
  for (const b of a.rocks) {
   if (b.dead || b.y < 0) continue
   const bx = sx(b.x), d = Math.hypot(bx - m.x, b.y - m.y)
   if (d < bestD) { bestD = d; tx = bx; ty = b.y }
  }
  if (tx != null) {
   const dx = tx - m.x, dy = ty - m.y, len = Math.hypot(dx, dy) || 1
   m.vx += ((dx / len) * 620 - m.vx) * Math.min(1, dt * 6.5)
   m.vy += ((dy / len) * 620 - m.vy) * Math.min(1, dt * 6.5)
  }
  m.x += m.vx * dt
  m.y += m.vy * dt
  if (Math.random() < 0.65) trails.push({ x: m.x, y: m.y + 4, r: 3.2, life: 0.2, col: '#d57bff' })
  for (const b of a.rocks) {
   if (b.dead) continue
   if (Math.hypot(sx(b.x) - m.x, b.y - m.y) < b.r + 14) {
    m.dead = true
    burst(m.x, m.y, '#d57bff', 12, 150)
    addRing(m.x, m.y, '#d57bff', 45)
    damageRock(a, b, 2, m.x, m.y)
    break
   }
  }
  if (!m.dead && a.boss && Math.hypot(sx(a.boss.x) - m.x, a.boss.y - m.y) < a.boss.r + 12) {
   m.dead = true
   burst(m.x, m.y, '#d57bff', 12, 150)
   damageBoss(a, 2, m.x, m.y)
  }
 }

 // Update Boss
 if (a.boss) {
  const B = a.boss
  B.flash = Math.max(0, B.flash - dt * 8)
  if (B.y < B.targetY) {
   B.y += (B.targetY - B.y) * Math.min(1, dt * 4)
  } else {
   B.x += B.dx * dt * timeScale
   if (Math.abs(B.x) > 0.72) B.dx = -Math.sign(B.x) * Math.abs(B.dx)
   B.fire -= dt * timeScale
   if (B.fire <= 0) {
    B.pattern = (B.pattern + 1) % 3
    B.fire = Math.max(0.85, 1.6 - Math.min(0.65, B.tier * 0.1))
    const bx = sx(B.x), spd = 210 + Math.min(110, B.tier * 14)
    if (B.pattern === 0) {
     const dx = shipPx - bx, dy = y - B.y, len = Math.hypot(dx, dy) || 1
     a.eShots.push({ x: bx, y: B.y + 24, vx: (dx / len) * spd, vy: (dy / len) * spd, r: 7 })
    } else if (B.pattern === 1) {
     for (const ang of [-0.32, 0, 0.32]) a.eShots.push({ x: bx, y: B.y + 24, vx: Math.sin(ang) * spd, vy: Math.cos(ang) * spd, r: 7 })
    } else {
     a.eShots.push({ x: bx - 28, y: B.y + 18, vx: 0, vy: spd + 15, r: 7 })
     a.eShots.push({ x: bx + 28, y: B.y + 18, vx: 0, vy: spd + 15, r: 7 })
    }
   }
  }
  const bx = sx(B.x)
  for (const s of a.shots) {
   if (s.dead) continue
   if (Math.hypot(sx(s.x) - bx, s.y - B.y) < B.r + 8) {
    s.dead = true
    damageBoss(a, 1, sx(s.x), s.y)
    if (!a.boss) break
   }
  }
 }

 // Update enemy plasma shots
 for (const es of a.eShots) {
  es.x += es.vx * dt * timeScale
  es.y += es.vy * dt * timeScale
  if (Math.hypot(es.x - shipPx, es.y - y) < es.r + 16) {
   es.dead = true
   if (a.active > 0) { a.score += 20; burst(es.x, es.y, '#62ffe8', 8, 120) }
   else hurtShip(a, y)
  }
 }

 // Anomaly field references for this frame
 const wells = anomId === 'gravity_well' ? getGravityWells() : null
 const mPlanet = anomId === 'moving_planet' ? getMovingPlanet() : null
 const wind = anomId === 'solar_wind' ? Math.sin(clock * 1.15) * 0.44 : 0

 // Update rocks & drones
 for (const b of a.rocks) {
  if (b.dead) continue
  b.flash = Math.max(0, (b.flash || 0) - dt * 8)

  // Low-gravity wave oscillation vs standard descent
  const vyMul = anomId === 'low_gravity' ? (0.65 + Math.sin(clock * 3.1 + (b.phase || 0)) * 0.48) : 1
  b.y += b.v * H * dt * timeScale * vyMul
  b.x += (b.dx + wind) * dt * timeScale

  // Gravity wells pull meteors laterally
  if (wells) {
   const bx = sx(b.x)
   for (const wl of wells) {
    const dx = wl.x - bx, dy = wl.y - b.y, d = Math.hypot(dx, dy)
    if (d < 170 && d > 18) {
     b.dx += Math.sign(dx) * (1 - d / 170) * 0.9 * dt
     b.dx = clamp(b.dx, -0.75, 0.75)
    }
   }
  }

  // Moving planetoid deflects meteors around it
  if (mPlanet) {
   const bx = sx(b.x)
   const dx = bx - mPlanet.x, dy = b.y - mPlanet.y, d = Math.hypot(dx, dy)
   if (d < mPlanet.r + b.r + 4 && d > 1) {
    b.dx = Math.sign(dx || 1) * Math.max(0.35, Math.abs(b.dx))
    b.x += (dx / d) * (6 / widthLimit())
   }
  }

  if (Math.abs(b.x) > 0.94) b.dx = -Math.sign(b.x) * Math.abs(b.dx)

  // Atmospheric entry friction sparks on fast or entering meteors
  if (b.kind !== 'drone' && b.y > -10 && b.y < H * 0.34 && Math.random() < 0.28) {
   fx.push({
    x: sx(b.x) + rand(-b.r * 0.6, b.r * 0.6), y: b.y - b.r * 0.5,
    col: Math.random() < 0.5 ? '#ffae52' : '#fff0c2', type: 'spark',
    vx: rand(-25, 25), vy: rand(-75, -35), life: rand(0.14, 0.32), maxLife: 0.32, size: rand(1.6, 3)
   })
  }

  // Drone shoots plasma
  if (b.kind === 'drone' && b.y > 20 && b.y < H * 0.62) {
   b.fire -= dt * timeScale
   if (b.fire <= 0) {
    b.fire = rand(1.5, 2.3)
    a.eShots.push({ x: sx(b.x), y: b.y + 18, vx: 0, vy: 225 + Math.min(90, cfg.sector * 12), r: 6 })
   }
  }

  for (const s of a.shots) {
   if (s.dead || Math.abs(sx(s.x) - sx(b.x)) > b.r + 5 || Math.abs(b.y - s.y) > b.r + 12) continue
   s.dead = true
   damageRock(a, b, 1, sx(s.x), s.y)
   if (b.dead) break
  }

  if (!b.dead && Math.abs(shipPx - sx(b.x)) < b.r + 16 && Math.abs(b.y - y) < b.r + 20) {
   const bx = sx(b.x)
   if (a.active > 0) {
    a.coins += 2
    bumpCombo(bx, b.y, 45, '#62ffe8')
    window.OrbitAudio?.explode(false)
    burst(bx, b.y, '#62ffe8', 16)
   } else {
    hurtShip(a, y)
   }
   b.dead = true
  }

  if (!b.dead && b.y >= H + 10) {
   b.dead = true
   meteorLeaked(a, sx(b.x))
  }
 }

 // Update Power-Up Pickups
 const magRadius = st.magnetR
 for (const p of a.pickups) {
  p.spin += dt * 3
  p.y += p.vy * dt
  const px = sx(p.x)
  if (magRadius > 0) {
   const dist = Math.hypot(shipPx - px, y - p.y)
   if (dist < magRadius && dist > 1) {
    p.x += ((shipPx - px) / dist) * (310 / widthLimit()) * dt
    p.y += ((y - p.y) / dist) * 310 * dt
   }
  }
  if (Math.hypot(shipPx - sx(p.x), y - p.y) < 36) {
   p.dead = true
   const pm = POWER_META[p.kind]
   if (p.kind === 'slow') window.OrbitAudio?.slow()
   else if (p.kind === 'shield') window.OrbitAudio?.shield()
   else window.OrbitAudio?.powerup()
   burst(sx(p.x), p.y, pm.col, 18, 170)
   addRing(sx(p.x), p.y, pm.col, 64)

   if (p.kind === 'spread') {
    a.buffs.spread.lv = Math.min(2, (a.buffs.spread.t > 0 ? a.buffs.spread.lv : 0) + 1)
    a.buffs.spread.t = pm.dur
    addFloat(sx(p.x), p.y - 10, a.buffs.spread.lv >= 2 ? pm.label3 : pm.label, pm.col, 15)
   } else if (p.kind === 'shield') {
    a.active = Math.max(a.active, pm.dur)
    addFloat(sx(p.x), p.y - 10, pm.label, pm.col, 15)
   } else if (p.kind === 'heal') {
    if (a.hp < a.maxHp) { a.hp++; addFloat(sx(p.x), p.y - 10, pm.label, pm.col, 15) }
    else { a.score += 150; a.coins += 5; addFloat(sx(p.x), p.y - 10, '+150 & +5●', pm.col, 15) }
   } else if (a.buffs[p.kind]) {
    a.buffs[p.kind].t = pm.dur
    addFloat(sx(p.x), p.y - 10, pm.label, pm.col, 15)
   }
  }
 }

 a.shots = a.shots.filter(s => s.y > -20 && !s.dead)
 a.flames = a.flames.filter(fl => !fl.dead)
 a.missiles = a.missiles.filter(m => !m.dead && m.y > -40 && m.y < H + 40)
 a.eShots = a.eShots.filter(s => s.y < H + 30 && s.x > -30 && s.x < W + 30 && !s.dead)
 a.rocks = a.rocks.filter(b => !b.dead)
 a.pickups = a.pickups.filter(p => p.y < H + 40 && !p.dead)

 if (a.hp <= 0) finish(false)
}

// --- Rendering ---
// --- Cached PBR Planet + Crater Normal Map + Fresnel Atmospheric Scattering ---
const planetCache = new Map()
function seededRand(seed) {
 let s = (seed * 9301 + 49297) % 233280
 return () => { s = (s * 9301 + 49297) % 233280; return s / 233280 }
}

function getPlanetSprite(color, atmoCol, seed = 1) {
 const key = `${color}|${atmoCol}|${seed}`
 if (planetCache.has(key)) return planetCache.get(key)
 const S = 256, cx = S / 2, cy = S / 2, R = 92
 const off = document.createElement('canvas')
 off.width = S; off.height = S
 const g = off.getContext('2d')
 const rnd = seededRand(seed)

 // 1) Base PBR diffuse sphere (sun at top-left)
 const base = g.createRadialGradient(cx - R * 0.36, cy - R * 0.36, R * 0.08, cx, cy, R)
 base.addColorStop(0, '#f4fdff')
 base.addColorStop(0.28, color)
 base.addColorStop(0.74, '#241852')
 base.addColorStop(1, '#080614')
 g.fillStyle = base
 g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill()

 // Clip surface details to sphere
 g.save()
 g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.clip()

 // 2) Atmospheric cloud / terrain bands
 for (let i = -5; i <= 5; i++) {
  const by = cy + i * R * 0.17 + (rnd() - 0.5) * 6
  const bh = R * (0.04 + rnd() * 0.09)
  g.fillStyle = i % 2 ? 'rgba(255,255,255,0.11)' : 'rgba(10,6,28,0.18)'
  g.fillRect(cx - R, by, R * 2, bh)
 }

 // 3) Procedural normal-shaded craters (lit rim facing sun + shadowed inner basin)
 for (let i = 0; i < 18; i++) {
  const ang = rnd() * TAU
  const dist = Math.sqrt(rnd()) * R * 0.84
  const x = cx + Math.cos(ang) * dist
  const y = cy + Math.sin(ang) * dist
  const cr = 4 + rnd() * 13
  // Shadowed inner side (top-left of crater bowl)
  g.fillStyle = 'rgba(6,4,18,0.34)'
  g.beginPath(); g.arc(x - cr * 0.12, y - cr * 0.12, cr, 0, TAU); g.fill()
  // Lit opposite inner wall (bottom-right rim catching sunlight)
  g.strokeStyle = 'rgba(255,255,255,0.26)'
  g.lineWidth = Math.max(1, cr * 0.16)
  g.beginPath(); g.arc(x, y, cr * 0.92, -0.35, 1.85); g.stroke()
  // Soft crater floor
  g.fillStyle = 'rgba(0,0,0,0.14)'
  g.beginPath(); g.arc(x, y, cr * 0.72, 0, TAU); g.fill()
 }

 // 4) Subtle PBR specular glint on sun-lit hemisphere
 const spec = g.createRadialGradient(cx - R * 0.42, cy - R * 0.4, 2, cx - R * 0.42, cy - R * 0.4, R * 0.55)
 spec.addColorStop(0, 'rgba(255,255,255,0.32)')
 spec.addColorStop(1, 'rgba(255,255,255,0)')
 g.fillStyle = spec
 g.fillRect(cx - R, cy - R, R * 2, R * 2)

 // 5) Deep day/night terminator shadow (right/bottom dark hemisphere)
 const night = g.createRadialGradient(cx - R * 0.45, cy - R * 0.42, R * 0.52, cx + R * 0.2, cy + R * 0.2, R * 1.32)
 night.addColorStop(0, 'rgba(0,0,0,0)')
 night.addColorStop(0.55, 'rgba(6,4,20,0.42)')
 night.addColorStop(0.85, 'rgba(4,3,15,0.86)')
 night.addColorStop(1, 'rgba(2,2,10,0.95)')
 g.fillStyle = night
 g.fillRect(cx - R, cy - R, R * 2, R * 2)

 // 6) Fresnel Atmospheric Scattering inner rim (strongest on sun-lit limb)
 const fresnel = g.createRadialGradient(cx, cy, R * 0.76, cx, cy, R)
 fresnel.addColorStop(0, 'rgba(255,255,255,0)')
 fresnel.addColorStop(0.75, atmoCol + '55')
 fresnel.addColorStop(1, '#ffffffcc')
 g.globalCompositeOperation = 'lighter'
 g.fillStyle = fresnel
 g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill()

 g.restore()

 // 7) Soft outer Rayleigh scattering halo
 g.globalCompositeOperation = 'lighter'
 const halo = g.createRadialGradient(cx - R * 0.14, cy - R * 0.14, R * 0.88, cx, cy, R * 1.34)
 halo.addColorStop(0, atmoCol + '88')
 halo.addColorStop(0.45, atmoCol + '28')
 halo.addColorStop(1, atmoCol + '00')
 g.fillStyle = halo
 g.beginPath(); g.arc(cx, cy, R * 1.34, 0, TAU); g.fill()

 if (planetCache.size > 24) planetCache.clear()
 planetCache.set(key, off)
 return off
}

function planet(x, y, r, color, atmoCol, seed = 1) {
 const atmo = atmoCol || color
 const sprite = getPlanetSprite(color, atmo, seed)
 c.save()
 c.translate(x, y)
 c.rotate(-0.28)
 // Back half of planetary ring
 c.lineWidth = r * 0.088
 c.strokeStyle = atmo + '77'
 c.beginPath(); c.ellipse(0, 0, r * 1.56, r * 0.27, 0, Math.PI, TAU); c.stroke()
 c.lineWidth = r * 0.032
 c.strokeStyle = '#ffffff66'
 c.beginPath(); c.ellipse(0, 0, r * 1.42, r * 0.24, 0, Math.PI, TAU); c.stroke()

 // Draw cached PBR + Crater + Fresnel sphere
 const drawR = r * (128 / 92)
 c.drawImage(sprite, -drawR, -drawR, drawR * 2, drawR * 2)

 // Subtle ring shadow cast across equator
 c.strokeStyle = 'rgba(4,3,16,0.35)'
 c.lineWidth = r * 0.055
 c.beginPath(); c.ellipse(0, r * 0.06, r * 0.96, r * 0.16, 0, 0.15, Math.PI - 0.15); c.stroke()

 // Front half of planetary ring with bloom highlight
 c.lineWidth = r * 0.088
 c.strokeStyle = atmo + 'aa'
 c.beginPath(); c.ellipse(0, 0, r * 1.56, r * 0.27, 0, 0, Math.PI); c.stroke()
 c.lineWidth = r * 0.032
 c.strokeStyle = '#ffffffaa'
 c.beginPath(); c.ellipse(0, 0, r * 1.42, r * 0.24, 0, 0, Math.PI); c.stroke()
 c.restore()
}

function rocket(x, y, k, angle) {
 const paint = meta.colors[profile.skin] || meta.colors[0]
 const shipId = profile.ship || 0
 c.save()
 c.translate(x, y)
 c.rotate(angle)
 c.scale(k, k)
 glow(0, 24, 68, paint + '66')
 glow(0, 45, 34, '#ff7746b0')
 const flameLen = 64 + Math.sin(clock * 35) * 7

 if (shipId === 1) {
  // Avcı X-2: sharp twin-wing interceptor jet
  poly('#ff7840', -8, 22, 0, flameLen, 8, 22)
  poly('#ffe57d', -4, 22, 0, 48, 4, 22)
  for (const d of [-1, 1]) {
   c.save(); c.scale(d, 1)
   poly('#130e41', 6, -16, 32, 16, 30, 30, 8, 20)
   poly(paint, 8, -11, 29, 15, 27, 25, 9, 16)
   block(17, -4, 4, 18, '#dfe8ff')
   c.restore()
  }
  poly(gradient(-42, 26, '#ffffff', '#cfe2ff', '#7b78e8'), 0, -48, 12, -8, 9, 24, -9, 24, -12, -8)
  c.strokeStyle = '#190f48'; c.lineWidth = 2; c.stroke()
  poly(paint, 0, -46, 6, -24, -6, -24)
  poly('#1c1240', 0, -18, 6, -2, 0, 8, -6, -2)
  poly(paint, 0, -14, 4, -2, 0, 5, -4, -2)
 } else if (shipId === 2) {
  // Zırhlı Titan: heavy armored cruiser with twin thrusters
  for (const tx of [-12, 12]) {
   poly('#ff7840', tx - 6, 24, tx, flameLen - 6, tx + 6, 24)
   poly('#ffe57d', tx - 3, 24, tx, 46, tx + 3, 24)
  }
  for (const d of [-1, 1]) {
   c.save(); c.scale(d, 1)
   poly('#130e41', 12, -22, 28, -8, 30, 24, 12, 26)
   poly(paint, 14, -18, 25, -6, 26, 20, 14, 22)
   c.restore()
  }
  poly(gradient(-38, 28, '#eef4ff', '#b9c8f5', '#6864b8'), 0, -42, 16, -24, 16, 24, -16, 24, -16, -24)
  c.strokeStyle = '#190f48'; c.lineWidth = 2.2; c.stroke()
  block(-12, -16, 24, 6, paint)
  disc(0, 2, 10, '#2a1b54'); disc(0, 2, 7, paint); disc(-2, 0, 2.5, '#fff')
 } else if (shipId === 3) {
  // Çift-Namlu Fırtına: wide dual-barrel starfighter
  for (const tx of [-10, 10]) {
   poly('#ff7840', tx - 5, 22, tx, flameLen - 4, tx + 5, 22)
   poly('#ffe57d', tx - 3, 22, tx, 46, tx + 3, 22)
  }
  for (const d of [-1, 1]) {
   c.save(); c.scale(d, 1)
   poly('#130e41', 8, -10, 34, 4, 34, 26, 10, 22)
   poly(paint, 10, -7, 30, 6, 30, 22, 11, 18)
   // Twin wing-tip blasters
   block(20, -28, 6, 32, '#dfe8ff')
   block(21, -32, 4, 8, '#56f6ff')
   c.restore()
  }
  poly(gradient(-36, 24, '#ffffff', '#d6e3ff', '#7d79e6'), 0, -38, 13, -12, 11, 22, -11, 22, -13, -12)
  c.strokeStyle = '#190f48'; c.lineWidth = 2; c.stroke()
  disc(0, -6, 9, '#2b1b56'); disc(0, -6, 6, paint); disc(-2, -8, 2.5, '#fff')
 } else if (shipId === 4) {
  // Hiper Nova: sleek delta-wing flagship with triple thrusters & plasma core
  for (const tx of [-14, 0, 14]) {
   const fl = tx === 0 ? flameLen + 8 : flameLen - 10
   poly('#56f6ff', tx - 5, 24, tx, fl, tx + 5, 24)
   poly('#ffffff', tx - 2.5, 24, tx, fl - 14, tx + 2.5, 24)
  }
  for (const d of [-1, 1]) {
   c.save(); c.scale(d, 1)
   poly('#160d3d', 6, -26, 36, 18, 28, 30, 8, 20)
   poly(paint, 9, -20, 32, 17, 25, 25, 9, 16)
   poly('#ffcf44', 14, -6, 26, 14, 21, 18, 12, 4)
   c.restore()
  }
  poly(gradient(-48, 26, '#ffffff', '#e6f2ff', '#9c8cff'), 0, -50, 13, -16, 10, 25, -10, 25, -13, -16)
  c.strokeStyle = '#190f48'; c.lineWidth = 2; c.stroke()
  glow(0, -6, 16, paint + 'aa')
  disc(0, -6, 9, '#1b1140'); disc(0, -6, 6.5, '#fff'); disc(0, -6, 4, paint)
 } else {
  // Keşifçi Mk.1: classic sleek rocket
  poly('#ff7840', -10, 24, 0, flameLen + 2, 10, 24)
  poly('#ffe57d', -6, 24, 0, 52, 6, 24)
  for (const d of [-1, 1]) {
   c.save(); c.scale(d, 1)
   poly('#130e41', 8, -8, 26, 11, 29, 36, 9, 26)
   poly(paint, 10, -5, 24, 12, 26, 31, 10, 21)
   c.restore()
  }
  block(-11, 21, 22, 9, '#564591')
  c.beginPath()
  c.moveTo(0, -45)
  c.bezierCurveTo(20, -25, 17, 4, 12, 24)
  c.lineTo(-12, 24)
  c.bezierCurveTo(-17, 4, -20, -25, 0, -45)
  c.fillStyle = gradient(-32, 28, '#ffffff', '#dfe8ff', '#8d88ef')
  c.fill()
  c.strokeStyle = '#190f48'
  c.lineWidth = 2
  c.stroke()
  poly(paint, -11, -24, 0, -43, 11, -24)
  disc(0, -6, 11, '#31215b')
  disc(0, -6, 8, paint)
  disc(-3, -9, 3, '#fff')
  poly('#7668cd', 0, 6, -4, 28, 0, 36, 4, 28)
 }
 c.restore()
}

function drawHexShield(x, y, r) {
 c.save()
 c.translate(x, y)
 c.rotate(clock * 1.4)
 glow(0, 0, r * 1.35, '#3dffff44')
 c.beginPath()
 for (let i = 0; i < 6; i++) {
  const ang = (i * TAU) / 6
  const px = Math.cos(ang) * r, py = Math.sin(ang) * r
  if (i === 0) c.moveTo(px, py)
  else c.lineTo(px, py)
 }
 c.closePath()
 c.fillStyle = '#3dffff24'
 c.fill()
 c.strokeStyle = '#8affff'
 c.lineWidth = 2.4
 c.stroke()
 c.restore()
}

function drawBeam(x, y) {
 const pulse = 1 + Math.sin(clock * 45) * 0.16
 c.save()
 c.fillStyle = '#4dfcff33'
 c.fillRect(x - 20 * pulse, 0, 40 * pulse, y - 34)
 c.fillStyle = '#56f6ffaa'
 c.fillRect(x - 10 * pulse, 0, 20 * pulse, y - 34)
 c.fillStyle = '#ffffff'
 c.fillRect(x - 4 * pulse, 0, 8 * pulse, y - 34)
 glow(x, y - 36, 36 * pulse, '#4dfcffcc')
 disc(x, y - 36, 9 * pulse, '#ffffff')
 c.restore()
}

function drawDrone(b) {
 c.save()
 c.translate(sx(b.x), b.y)
 const flash = b.flash > 0.2
 glow(0, 0, 34, '#ff356655')
 poly(flash ? '#ffffff' : '#ff4d79', 0, -22, 22, -4, 15, 18, -15, 18, -22, -4)
 poly(flash ? '#ffffff' : '#261442', 0, -14, 13, -2, 8, 12, -8, 12, -13, -2)
 disc(0, 0, 6, flash ? '#fff' : '#ffcf44')
 if (b.hp < b.maxHp) {
  block(-16, -29, 32, 4, '#00000088')
  block(-16, -29, 32 * (b.hp / b.maxHp), 4, '#ff5575')
 }
 c.restore()
}

function drawBoss(B) {
 const bx = sx(B.x)
 c.save()
 c.translate(bx, B.y)
 const flash = B.flash > 0.2
 glow(0, 0, B.r * 2.1, B.col + '55')
 c.save()
 c.rotate(clock * 1.1)
 c.strokeStyle = flash ? '#ffffff' : B.col
 c.lineWidth = 3
 c.setLineDash([12, 8])
 c.beginPath(); c.arc(0, 0, B.r + 12, 0, TAU); c.stroke()
 c.restore()
 for (const d of [-1, 1]) {
  c.save(); c.scale(d, 1)
  poly(flash ? '#fff' : '#231347', 18, -16, 48, 2, 42, 24, 18, 14)
  block(24, 14, 8, 14, flash ? '#fff' : B.col)
  c.restore()
 }
 c.beginPath()
 for (let i = 0; i < 8; i++) {
  const ang = (i * TAU) / 8 + Math.PI / 8
  const px = Math.cos(ang) * B.r, py = Math.sin(ang) * (B.r * 0.82)
  if (i === 0) c.moveTo(px, py)
  else c.lineTo(px, py)
 }
 c.closePath()
 c.fillStyle = flash ? '#ffffff' : gradient(-B.r, B.r, '#39226b', '#1b0f3b', '#120a29')
 c.fill()
 c.strokeStyle = flash ? '#ffffff' : B.col
 c.lineWidth = 3
 c.stroke()
 disc(0, 0, 15 + Math.sin(clock * 9) * 2, flash ? '#fff' : B.col)
 disc(0, 0, 8, '#ffffff')
 c.restore()
}

function drawAnomalyEffects(anomId) {
 if (!anomId) return
 if (anomId === 'gravity_well') {
  for (const wl of getGravityWells()) {
   glow(wl.x, wl.y, 75, '#a63dff55')
   c.save()
   c.translate(wl.x, wl.y)
   c.rotate(clock * 2.5)
   c.strokeStyle = '#d49bffaa'
   c.lineWidth = 2
   c.setLineDash([8, 6])
   c.beginPath(); c.arc(0, 0, 36 + Math.sin(clock * 5) * 4, 0, TAU); c.stroke()
   disc(0, 0, 11, '#120526')
   c.strokeStyle = '#e5b8ff'
   c.setLineDash([])
   c.beginPath(); c.arc(0, 0, 11, 0, TAU); c.stroke()
   c.restore()
  }
 } else if (anomId === 'solar_wind') {
  const dir = Math.sign(Math.sin(clock * 1.15) || 1)
  c.save()
  c.strokeStyle = '#ffae4244'
  c.lineWidth = 2
  for (let i = 0; i < 8; i++) {
   const py = ((i * 87 + clock * 40) % H)
   const px = ((i * 173 + clock * 260 * dir) % (W + 120) + (W + 120)) % (W + 120) - 60
   c.beginPath(); c.moveTo(px, py); c.lineTo(px + dir * 56, py); c.stroke()
  }
  c.restore()
 } else if (anomId === 'moving_planet') {
  const mp = getMovingPlanet()
  planet(mp.x, mp.y, mp.r, '#57ffd9')
 } else if (anomId === 'low_gravity') {
  c.save()
  c.strokeStyle = '#5dffb026'
  c.lineWidth = 2
  for (let i = 0; i < 4; i++) {
   const ry = H - ((clock * 90 + i * (H / 4)) % H)
   c.beginPath(); c.moveTo(0, ry); c.lineTo(W, ry); c.stroke()
  }
  c.restore()
 }
}

function draw(home) {
 const a = run
 const cfg = home ? currentHomeCfg() : a.cfg
 const pal = cfg.palette
 const color = cfg.planetCol

 c.save()
 if (!home && shake > 0.2) {
  c.translate(rand(-shake, shake), rand(-shake, shake))
 }

 block(-20, -20, W + 40, H + 40, gradient(0, H, ...pal))
 glow(W * 0.86, H * 0.64, H * 0.72, cfg.glowCol)
 glow(W * 0.1, H * 0.52, H * 0.51, '#356ffd70')

 const starSpeed = home ? 6 : (a.buffs?.slow?.t > 0 ? 28 : (cfg.anomaly?.id === 'overdrive' ? 110 : 66))
 for (const [x, y, k] of stars) {
  const py = (y * H + clock * starSpeed * (k + 0.18)) % H
  const px = x * W
  block(px, py, k * 2 + 0.35, k * (home ? 2 : 4.8) + 0.4, k > 0.6 ? '#fffcdf' : '#b7acffa6')
  if (k > 0.945) {
   // Subtle diffraction star-glint + bloom
   withBloom(() => {
    glow(px + 1, py + 1, 7, k > 0.97 ? '#ffe8a888' : '#9eeeff88')
    block(px - 4, py + 0.5, 10, 1, '#ffffffcc')
    block(px + 0.5, py - 4, 1, 10, '#ffffffcc')
   })
  }
 }

 const prog = home ? 0 : (a.endless ? (Math.sin(clock * 0.15) * 0.5 + 0.5) * 0.5 : a.progress)
 planet(
  home ? (wide ? W * 0.84 : W * 0.86) : W * 0.78,
  home ? H * 0.27 : H * (0.1 + prog * 0.24),
  home ? (wide ? 117 : 56) : 36 + 58 * prog,
  color,
  cfg.atmoCol,
  cfg.planetSeed || 1
 )

 if (home) {
  const titleRect = $('title').getBoundingClientRect()
  const launchRect = $('launch').getBoundingClientRect()
  const y = wide ? H * 0.53 : ((titleRect.bottom + launchRect.top) / 2) * H / innerHeight
  rocket(W * (wide ? 0.68 : 0.48), y + Math.sin(clock * 2) * 6, wide ? 2.85 : clamp((H - 480) / 175, 0.8, 2.1), 0.48)
  c.restore()
  return
 }

 // Anomaly background/midground effects
 drawAnomalyEffects(cfg.anomaly?.id)

 if (a.buffs.slow.t > 0) block(0, 0, W, H, '#48c8ff16')

 let nearBottom = false
 for (const b of a.rocks) { if (b.y > H * 0.76) { nearBottom = true; break } }
 if (nearBottom || a.bottomFlash > 0) {
  const alpha = Math.min(0.55, a.bottomFlash * 0.7 + (nearBottom ? 0.16 + Math.sin(clock * 14) * 0.08 : 0))
  const g = c.createLinearGradient(0, H - 64, 0, H)
  g.addColorStop(0, 'rgba(255,60,90,0)')
  g.addColorStop(1, `rgba(255,60,90,${alpha.toFixed(3)})`)
  block(0, H - 64, W, 64, g)
 }

 // Additive bloom pass for engine trails, beam, flames, lasers, and plasma
 withBloom(() => {
  for (const tr of trails) {
   c.globalAlpha = clamp(tr.life / 0.28, 0, 1) * 0.65
   disc(tr.x, tr.y, tr.r * (tr.life / 0.28) * 1.2, tr.col)
  }
  c.globalAlpha = 1

  if (a.buffs.beam.t > 0) drawBeam(sx(a.x), shipY())

  for (const fl of a.flames) {
   const k = clamp(fl.life / fl.maxLife, 0, 1)
   c.globalAlpha = k * 0.92
   glow(fl.x, fl.y, fl.r * 1.55, '#ff550088')
   disc(fl.x, fl.y, fl.r * 0.75, '#ff8822')
   disc(fl.x, fl.y, fl.r * 0.38, '#fff4aa')
  }
  c.globalAlpha = 1

  for (const s of a.shots) {
   const x = sx(s.x)
   const col = a.buffs.rapid.t > 0 ? '#ffad56' : '#56f6ff'
   glow(x, s.y + 8, 13, col + '66')
   block(x - 3, s.y, 6, 20, col)
   block(x - 1, s.y, 2, 17, '#ffffff')
  }

  for (const es of a.eShots) {
   glow(es.x, es.y, 20, '#ff3566aa')
   disc(es.x, es.y, es.r, '#ff4d79')
   disc(es.x, es.y, es.r * 0.48, '#fff0f5')
  }
 })

 for (const m of a.missiles) {
  const ang = Math.atan2(m.vy, m.vx) + Math.PI / 2
  c.save()
  c.translate(m.x, m.y)
  c.rotate(ang)
  withBloom(() => glow(0, 0, 18, '#d57bffaa'))
  poly('#e8b8ff', 0, -10, 5, 6, -5, 6)
  disc(0, 6, 3, '#ffcf44')
  c.restore()
 }

 for (const p of a.pickups) {
  const pm = POWER_META[p.kind]
  const px = sx(p.x)
  const pulse = 1 + Math.sin(clock * 7 + p.spin) * 0.08
  c.save()
  c.translate(px, p.y)
  c.scale(pulse, pulse)
  glow(0, 0, 30, pm.col + '99')
  disc(0, 0, 17, '#140f32')
  c.strokeStyle = pm.col
  c.lineWidth = 2.6
  c.beginPath(); c.arc(0, 0, 17, 0, TAU); c.stroke()
  c.fillStyle = '#ffffff'
  c.font = 'bold 16px system-ui'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText(pm.icon, 0, 1)
  c.restore()
 }

 for (const b of a.rocks) {
  if (b.kind === 'drone') { drawDrone(b); continue }
  const bx = sx(b.x)
  if (b.y > H * 0.74) glow(bx, b.y, b.r * 1.65, '#ff335566')
  c.save()
  c.translate(bx, b.y)
  c.rotate(b.spin * t)
  const r = b.r
  const flash = b.flash > 0.2
  const fill = flash
   ? '#ffffff'
   : (b.kind === 'split'
    ? gradient(-r, r, '#e6b8ff', '#9c4dcc', '#3b185f')
    : gradient(-r, r, '#ffc199', b.maxHp > 1 ? '#b54c64' : '#805280', '#362054'))
  poly(fill, -r, -5, -r * 0.5, -r, r * 0.42, -r, r, -6, r * 0.76, r * 0.6, 1, r, -r * 0.77, r * 0.63)
  if (!flash) {
   disc(-r * 0.29, -4, r * 0.31, '#49204091')
   disc(r * 0.34, 6, r * 0.2, '#4521569a')
  }
  c.restore()
  if (b.maxHp > 1 && b.hp < b.maxHp) {
   block(bx - 16, b.y - r - 9, 32, 4, '#00000088')
   block(bx - 16, b.y - r - 9, 32 * (b.hp / b.maxHp), 4, b.kind === 'split' ? '#d18cff' : '#ffad69')
  }
 }

 if (a.boss) drawBoss(a.boss)

 withBloom(() => {
  for (const rg of rings) {
   const k = clamp(rg.life / rg.maxLife, 0, 1)
   c.globalAlpha = k
   c.strokeStyle = rg.col
   c.lineWidth = 3.5 * k
   c.beginPath(); c.arc(rg.x, rg.y, rg.r, 0, TAU); c.stroke()
  }
  c.globalAlpha = 1
 })

 if (a.active > 0) withBloom(() => drawHexShield(sx(a.x), shipY(), 49))
 if (a.safe <= 0 || Math.floor(t * 12) % 2) rocket(sx(a.x), shipY(), 0.92, a.bank)

 // Multi-type Particle System (debris shards, dust puffs, and bloom sparks)
 for (const p of fx) {
  const k = clamp(p.life / (p.maxLife || 0.6), 0, 1)
  if (p.type === 'shard') {
   c.save()
   c.globalAlpha = k
   c.translate(p.x, p.y)
   c.rotate(p.rot || 0)
   const sz = p.size || 4
   poly(p.col, -sz, -sz * 0.4, sz * 0.7, -sz * 0.8, sz, sz * 0.5, -sz * 0.3, sz * 0.9)
   c.restore()
  } else if (p.type === 'dust') {
   c.save()
   c.globalAlpha = k * 0.32
   disc(p.x, p.y, (p.size || 7) * (1.5 - k * 0.6), p.col)
   c.restore()
  } else {
   withBloom(() => {
    c.globalAlpha = k
    c.strokeStyle = p.col
    c.lineWidth = Math.max(1.2, (p.size || 3) * k)
    c.beginPath()
    c.moveTo(p.x, p.y)
    c.lineTo(p.x - p.vx * 0.032, p.y - p.vy * 0.032)
    c.stroke()
   })
  }
 }

 // Sector Color Grading wash + cinematic soft vignette
 if (cfg.grade) block(0, 0, W, H, cfg.grade)
 const vig = c.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.38, W * 0.5, H * 0.5, Math.max(W, H) * 0.78)
 vig.addColorStop(0, 'rgba(0,0,0,0)')
 vig.addColorStop(1, 'rgba(3,2,12,0.42)')
 block(0, 0, W, H, vig)

 for (const f of floats) {
  c.save()
  c.globalAlpha = clamp(f.life / f.maxLife, 0, 1)
  c.font = `900 ${f.size}px system-ui`
  c.textAlign = 'center'
  c.fillStyle = '#09061a'
  c.fillText(f.text, f.x + 1, f.y + 1)
  c.fillStyle = f.col
  c.fillText(f.text, f.x, f.y)
  c.restore()
 }

 c.restore()
}

// --- HUD Buff Pills with Live Duration Bars ---
let lastBuffDom = ''
function updateHud() {
 const a = run
 $('bar').value = a.progress
 $('left').textContent = a.label
 $('distance').classList.toggle('boss-mode', !!a.boss || !!a.cfg?.isAnomaly)
 $('score').textContent = Math.floor(a.score)
 $('stat').textContent = '♥'.repeat(Math.max(0, a.hp)) + '♡'.repeat(Math.max(0, a.maxHp - a.hp))

 const mult = comboMult()
 const comboEl = $('combo')
 if (mult > 1 && a.comboTimer > 0) {
  comboEl.hidden = false
  comboEl.textContent = 'x' + mult
 } else {
  comboEl.hidden = true
 }

 const cd = a.stats.shieldCd
 $('boost').textContent = a.active > 0 ? a.active.toFixed(1) + ' s' : a.power < 1 ? Math.ceil((1 - a.power) * cd) + ' s' : 'KALKAN'
 $('boost').style.opacity = a.power === 1 || a.active > 0 ? 1 : 0.62

 const active = []
 for (const k of TIMED_BUFFS) {
  const b = a.buffs[k]
  if (b.t > 0) {
   const pm = POWER_META[k]
   const name = k === 'spread' ? (b.lv >= 2 ? '3x Lazer' : '2x Lazer') : pm.short
   const pct = clamp((b.t / b.max) * 100, 0, 100).toFixed(1)
   active.push({ ic: pm.icon, name, sec: b.t.toFixed(1) + 's', pct, col: pm.col })
  }
 }
 if (a.active > 0) {
  const maxS = Math.max(a.stats.shieldDur, POWER_META.shield.dur)
  const pct = clamp((a.active / maxS) * 100, 0, 100).toFixed(1)
  active.push({ ic: POWER_META.shield.icon, name: POWER_META.shield.short, sec: a.active.toFixed(1) + 's', pct, col: POWER_META.shield.col })
 }

 const html = active
  .map(x => `<span class="buff-pill" style="--buff-col:${x.col}"><span class="buff-top"><span>${x.ic} ${x.name}</span><b>${x.sec}</b></span><span class="buff-bar"><i style="--pct:${x.pct}%"></i></span></span>`)
  .join('')
 if (html !== lastBuffDom) {
  lastBuffDom = html
  $('buffs').innerHTML = html
 }
}

// --- Main Loop ---
function frame(now) {
 const dt = Math.min(0.05, (now - last) / 1000 || 0.016)
 last = now
 if (mode === 'play' || mode === 'home') clock += dt
 if (mode === 'play') {
  t += dt
  update(dt)
  updateHud()
  for (const p of fx) { p.x += p.vx * dt; p.y += p.vy * dt; if (p.vrot) p.rot += p.vrot * dt; p.life -= dt }
  for (const tr of trails) { tr.y += 95 * dt; tr.life -= dt }
  for (const rg of rings) { rg.r += (rg.maxR - rg.r) * Math.min(1, dt * 11); rg.life -= dt }
  for (const f of floats) { f.y -= 36 * dt; f.life -= dt }
  fx = fx.filter(p => p.life > 0)
  trails = trails.filter(tr => tr.life > 0)
  rings = rings.filter(rg => rg.life > 0)
  floats = floats.filter(f => f.life > 0)
 }
 draw(mode === 'home')
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
