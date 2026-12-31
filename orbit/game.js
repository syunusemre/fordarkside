const canvas = $('screen'), c = canvas.getContext('2d'), TAU = Math.PI * 2
const clamp = (a, l, h) => Math.min(h, Math.max(l, a))
const rand = (a, b) => a + Math.random() * (b - a)

let W, H, wide, mode = 'home', level = 0, t = 0, last = 0, run = {}, keys = {}, dragging, goal
let fx = [], floats = [], rings = [], trails = [], clock = 0, shake = 0, lastMult = 1

const stars = Array.from({ length: 210 }, () => [Math.random(), Math.random(), Math.random()])
const widthLimit = () => Math.min(W * 0.5 - 30, 380)
const sx = x => W / 2 + x * widthLimit()
const shipY = () => H - Math.max(138, H * 0.22)

const POWER_META = {
 spread: { icon: '⚡', label: 'ÇİFT LAZER', label3: 'ÜÇLÜ LAZER', col: '#56f6ff' },
 rapid: { icon: '🔥', label: 'HIZLI ATEŞ', col: '#ff9644' },
 magnet: { icon: '🧲', label: 'MIKNATIS', col: '#c77dff' },
 heal: { icon: '♥', label: 'TAMİR +1', col: '#5dff9e' }
}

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
function burst(x, y, col, n = 15, spd = 160) {
 for (let i = 0; i < n; i++) {
  const ang = Math.random() * TAU
  const v = rand(spd * 0.25, spd)
  fx.push({ x, y, col, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, life: rand(0.18, 0.65), size: rand(2.5, 6.5) })
 }
}
function addRing(x, y, col, maxR = 65) {
 rings.push({ x, y, col, r: 8, maxR, life: 0.36, maxLife: 0.36 })
}
function addFloat(x, y, text, col = '#fff', size = 14) {
 floats.push({ x, y, text, col, size, life: 0.85, maxLife: 0.85 })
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

// --- Stage selector ---
function stage() {
 $('track').textContent = meta.tracks[level]
 $('stage').textContent = '0' + (level + 1) + ' / 04 · ' + meta.diffs[level]
}
$('prev').onclick = () => { level = (level + 3) % 4; stage() }
$('next').onclick = () => { level = (level + 1) % 4; stage() }
stage()

// --- Views & Lifecycle ---
function view(m) {
 keys = {}
 goal = dragging = null
 mode = m
 $('panel').close()
 $('home').hidden = $('nav').hidden = m !== 'home'
 $('controls').hidden = $('hud').hidden = $('buffs').hidden = m !== 'play'
 if (m !== 'play') $('distance').classList.remove('boss-mode')
}

function getStats() {
 const u = profile.upgrades || { fire: 0, shield: 0, hull: 0, magnet: 0 }
 return {
  fireRate: Math.max(0.125, 0.23 - (u.fire || 0) * 0.024),
  shieldDur: 2.8 + (u.shield || 0) * 0.5,
  shieldCd: Math.max(6.4, 10 - (u.shield || 0) * 0.8),
  maxHp: [3, 4, 4, 5, 6][u.hull || 0] || 3,
  safeDur: 1.7 + ((u.hull || 0) >= 2 ? 0.35 : 0) + ((u.hull || 0) >= 4 ? 0.25 : 0),
  magnetR: [0, 85, 135, 190, 250][u.magnet || 0] || 0
 }
}

function start() {
 if (!ready) return toast('Hesabın hazırlanıyor…')
 window.OrbitAudio?.unlock()
 const st = getStats()
 const endless = level === 3
 t = 0
 fx = []
 floats = []
 rings = []
 trails = []
 shake = 0
 lastMult = 1
 run = {
  score: 0,
  power: 1,
  active: 0,
  progress: 0,
  coins: 0,
  endless,
  wave: 1,
  x: 0,
  bank: 0,
  hp: st.maxHp,
  maxHp: st.maxHp,
  safe: 0,
  stats: st,
  rocks: [],
  shots: [],
  eShots: [],
  pickups: [],
  boss: null,
  bossDone: false,
  nextBossAt: endless ? 42 : 0,
  next: 0.9,
  fire: 0.22,
  span: endless ? 42 : 35 + level * 10,
  combo: 0,
  maxCombo: 0,
  comboTimer: 0,
  buffs: { spread: 0, spreadLv: 0, rapid: 0, magnet: 0 },
  label: meta.tracks[level]
 }
 $('combo').hidden = true
 $('buffs').replaceChildren()
 view('play')
}
$('start').onclick = start

function finish(win) {
 if (mode !== 'play') return
 const score = Math.floor(run.score + (win ? 500 + level * 150 : 0))
 const gold = run.coins + Math.floor(score / 160) + (win ? 30 + level * 10 : 0)
 const record = score > profile.best
 const trackLabel = run.endless ? 'Sonsuz · Dalga ' + run.wave : meta.tracks[level]
 commit({ type: 'run', score, gold, win, endless: run.endless })
 OrbitBoard.submit(score, trackLabel)
 if (win) window.OrbitAudio?.win()
 else window.OrbitAudio?.lose()
 view('result')

 modal(win ? 'Gezegene ulaştın!' : (run.endless ? 'Uçuş tamamlandı' : 'Gemi hasar aldı'), true)
 if (record) add('🏆 Yeni kişisel rekor!').style.color = '#ffdc57'

 const grid = document.createElement('div')
 grid.className = 'result-grid'
 grid.innerHTML =
  `<div class="result-stat"><small>PUAN</small><strong>${score}</strong></div>` +
  `<div class="result-stat"><small>ALTIN</small><strong>+${gold}</strong></div>` +
  `<div class="result-stat"><small>MAKS KOMBO</small><strong>x${1 + Math.min(4, Math.floor(run.maxCombo / 5))}</strong></div>`
 $('content').append(grid)

 add(trackLabel + (run.endless ? '' : ' · %' + Math.floor(clamp(run.progress, 0, 1) * 100) + ' tamamlandı'))
 if (win && level < 3) add('Sonraki parkur', () => { level++; stage(); start() }, 'cta')
 add('Yeniden oyna', start, win && level < 3 ? '' : 'cta')
 add('Hangar', () => { view('home'); openHangar('upgrades') })
 add('Skor Tablosu', () => { view('home'); openLeaderboard() })
 add('Ana menü', () => view('home'))
}

function pause() {
 if (mode !== 'play') return
 view('paused')
 modal('Mola', true)
 add('Devam et', () => view('play'), 'cta')
 add('Yeniden başla', start)
 add('Ana menü', () => view('home'))
}
$('pause').onclick = pause
$('panel').oncancel = e => {
 if ($('close').hidden) {
  e.preventDefault()
  if (mode === 'paused') view('play')
 }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) pause() })
window.addEventListener('blur', pause)

function activate() {
 if (mode === 'play' && run.power >= 1) {
  run.active = run.stats.shieldDur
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

// --- Combo & Scoring ---
function comboMult() {
 return 1 + Math.min(4, Math.floor(run.combo / 5))
}
function bumpCombo(x, y, baseScore, labelCol = '#fff') {
 run.combo++
 run.maxCombo = Math.max(run.maxCombo, run.combo)
 run.comboTimer = 3.2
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
 addShake(11)
 window.OrbitAudio?.hurt()
 burst(sx(a.x), y, '#ff536a', 26, 200)
 addRing(sx(a.x), y, '#ff536a', 75)
 addFloat(sx(a.x), y - 34, '-1 ♥', '#ff536a', 17)
}

// --- Spawning ---
function maybeDropPickup(x, y, chance) {
 if (Math.random() > chance) return
 const pool = ['spread', 'rapid', 'magnet']
 if (run.hp < run.maxHp) pool.push('heal', 'heal')
 else pool.push('heal')
 const kind = pool[Math.floor(Math.random() * pool.length)]
 run.pickups.push({ x, y, kind, vy: 115, spin: 0 })
}

function spawnBoss() {
 const a = run
 const tier = a.endless ? a.wave : level + 1
 const maxHp = a.endless ? 38 + tier * 18 : [32, 48, 66][level]
 const col = ['#57bfff', '#57ffd9', '#ff5575', '#c77dff'][a.endless ? (tier % 4) : level]
 a.boss = {
  name: a.endless ? meta.bossNames[3] + ' Mk.' + tier : meta.bossNames[level],
  x: 0,
  y: -70,
  targetY: Math.max(105, H * 0.2),
  r: 44,
  hp: maxHp,
  maxHp,
  dx: 0.42 + tier * 0.06,
  fire: 1.4,
  pattern: 0,
  flash: 0,
  col,
  tier
 }
 window.OrbitAudio?.bossWarn()
 addShake(8)
 addFloat(W / 2, H * 0.34, '⚠ ' + a.boss.name.toUpperCase(), '#ff6b8b', 20)
}

function spawnWave() {
 const a = run
 const diff = a.endless ? Math.min(3.5, 0.5 + t / 32) : level
 a.next = Math.max(0.32, rand(0.56, 0.84) - diff * 0.085)
 const count = 1 + Math.floor(rand(0, 2.2 + diff * 0.32))
 const lanes = [-0.88, -0.44, 0, 0.44, 0.88]

 for (let j = 0; j < count; j++) {
  if (!lanes.length) break
  const x = lanes.splice(Math.floor(rand(0, lanes.length)), 1)[0]
  if (j === 0 && Math.random() < 0.55) {
   a.rocks.push({
    x, y: -32, r: 14, kind: 'star', hp: 1, maxHp: 1,
    dx: 0, spin: rand(-2.5, 2.5), v: rand(0.24, 0.31) + diff * 0.032, flash: 0
   })
   continue
  }
  const roll = Math.random()
  if (roll < 0.13 + diff * 0.045) {
   // Enemy drone that shoots plasma bolts
   const hp = diff >= 2 ? 3 : 2
   a.rocks.push({
    x, y: -36, r: 22, kind: 'drone', hp, maxHp: hp,
    dx: rand(-0.42, 0.42), spin: 0, v: rand(0.16, 0.22) + diff * 0.02,
    fire: rand(0.9, 1.8), flash: 0
   })
  } else if (roll < 0.27 + diff * 0.05) {
   // Splitting asteroid
   a.rocks.push({
    x, y: -36, r: 25, kind: 'split', hp: 2, maxHp: 2,
    dx: rand(-0.28, 0.28), spin: rand(-2, 2), v: rand(0.22, 0.29) + diff * 0.032, flash: 0
   })
  } else {
   const heavy = Math.random() < 0.24 + diff * 0.09
   const hp = heavy ? (diff >= 2 ? 4 : 3) : 1
   a.rocks.push({
    x, y: -36, r: heavy ? 30 : 20, kind: heavy ? 'heavy' : 'rock', hp, maxHp: hp,
    dx: rand(-0.34, 0.34), spin: rand(-2.2, 2.2), v: rand(0.24, 0.33) + diff * 0.038 + t * 0.0012, flash: 0
   })
  }
 }
}

// --- Update ---
function update(dt) {
 const a = run, y = shipY(), st = a.stats
 const prev = a.x
 a.x = steer(a.x, dt, 540 / widthLimit())
 a.bank += (clamp((a.x - prev) * 20, -0.36, 0.36) - a.bank) * dt * 9

 // Engine exhaust trail
 if (Math.random() < 0.7) {
  trails.push({ x: sx(a.x) + rand(-4, 4), y: y + 26, r: rand(3, 6), life: 0.28, col: a.buffs.rapid > 0 ? '#ff9644' : '#56f6ff' })
 }

 // Timers
 a.score += dt * 10
 a.safe = Math.max(0, a.safe - dt)
 a.fire -= dt
 a.next -= dt
 a.active = Math.max(0, a.active - dt)
 a.power = Math.min(1, a.power + dt / st.shieldCd)
 shake = Math.max(0, shake - dt * 28)

 if (a.comboTimer > 0) {
  a.comboTimer -= dt
  if (a.comboTimer <= 0) { a.combo = 0; lastMult = 1 }
 }

 for (const k of ['spread', 'rapid', 'magnet']) {
  if (a.buffs[k] > 0) {
   a.buffs[k] = Math.max(0, a.buffs[k] - dt)
   if (k === 'spread' && a.buffs.spread <= 0) a.buffs.spreadLv = 0
  }
 }

 // Progress & Boss trigger
 if (a.endless) {
  if (!a.boss) {
   const seg = 42
   const elapsed = t - (a.nextBossAt - seg)
   a.progress = clamp(elapsed / seg, 0, 1)
   a.label = 'Dalga ' + a.wave + ' · ' + Math.ceil(Math.max(0, a.nextBossAt - t)) + ' sn'
   if (t >= a.nextBossAt) spawnBoss()
  } else {
   a.progress = clamp(a.boss.hp / a.boss.maxHp, 0, 1)
   a.label = '⚠ ' + a.boss.name
  }
 } else {
  if (!a.boss && !a.bossDone) {
   a.progress = clamp(t / a.span, 0, 1)
   a.label = meta.tracks[level] + ' · ' + Math.ceil(Math.max(0, a.span - t)) + ' sn'
   if (t >= a.span) spawnBoss()
  } else if (a.boss) {
   a.progress = clamp(a.boss.hp / a.boss.maxHp, 0, 1)
   a.label = '⚠ ' + a.boss.name
  }
 }

 // Auto-fire
 if (a.fire <= 0) {
  const rate = a.buffs.rapid > 0 ? st.fireRate * 0.57 : st.fireRate
  a.fire = rate
  const sp = a.buffs.spread > 0 ? a.buffs.spreadLv : 0
  window.OrbitAudio?.laser(sp > 0)
  if (sp >= 2) {
   a.shots.push({ x: a.x, y: y - 38, vx: 0, vy: -840 })
   a.shots.push({ x: a.x - 0.04, y: y - 32, vx: -0.26, vy: -810 })
   a.shots.push({ x: a.x + 0.04, y: y - 32, vx: 0.26, vy: -810 })
  } else if (sp === 1) {
   a.shots.push({ x: a.x - 0.045, y: y - 34, vx: -0.05, vy: -820 })
   a.shots.push({ x: a.x + 0.045, y: y - 34, vx: 0.05, vy: -820 })
  } else {
   a.shots.push({ x: a.x, y: y - 36, vx: 0, vy: -820 })
  }
 }

 // Spawn normal waves when no boss is active
 if (!a.boss && !a.bossDone && a.next <= 0 && (a.endless || t < a.span - 1.5)) {
  spawnWave()
 }

 // Update player shots
 for (const s of a.shots) {
  s.y += s.vy * dt
  s.x += s.vx * dt
 }

 // Update Boss
 if (a.boss) {
  const B = a.boss
  B.flash = Math.max(0, B.flash - dt * 8)
  if (B.y < B.targetY) {
   B.y += (B.targetY - B.y) * Math.min(1, dt * 4.5)
  } else {
   B.x += B.dx * dt
   if (Math.abs(B.x) > 0.72) B.dx = -Math.sign(B.x) * Math.abs(B.dx)
   B.fire -= dt
   if (B.fire <= 0) {
    B.pattern = (B.pattern + 1) % 3
    B.fire = Math.max(0.65, 1.35 - B.tier * 0.14)
    const bx = sx(B.x)
    if (B.pattern === 0) {
     // Aimed burst
     const dx = sx(a.x) - bx, dy = y - B.y
     const len = Math.hypot(dx, dy) || 1
     const spd = 290 + B.tier * 25
     a.eShots.push({ x: bx, y: B.y + 24, vx: (dx / len) * spd, vy: (dy / len) * spd, r: 7 })
    } else if (B.pattern === 1) {
     // 3-way spread
     for (const ang of [-0.32, 0, 0.32]) {
      const spd = 260 + B.tier * 20
      a.eShots.push({ x: bx, y: B.y + 24, vx: Math.sin(ang) * spd, vy: Math.cos(ang) * spd, r: 7 })
     }
    } else {
     // Twin cannon parallel
     const spd = 310 + B.tier * 22
     a.eShots.push({ x: bx - 28, y: B.y + 18, vx: 0, vy: spd, r: 7 })
     a.eShots.push({ x: bx + 28, y: B.y + 18, vx: 0, vy: spd, r: 7 })
    }
   }
  }
  // Shots hitting boss
  const bx = sx(B.x)
  for (const s of a.shots) {
   if (s.dead) continue
   if (Math.hypot(sx(s.x) - bx, s.y - B.y) < B.r + 8) {
    s.dead = true
    B.hp--
    B.flash = 1
    window.OrbitAudio?.hit()
    burst(sx(s.x), s.y, B.col, 5, 100)
    if (B.hp <= 0) {
     const bonus = 450 + B.tier * 180
     const bonusGold = 25 + B.tier * 10
     a.score += bonus
     a.coins += bonusGold
     window.OrbitAudio?.bossDown()
     addShake(16)
     burst(bx, B.y, B.col, 42, 260)
     burst(bx, B.y, '#ffe674', 24, 210)
     addRing(bx, B.y, B.col, 130)
     addRing(bx, B.y, '#ffe674', 90)
     addFloat(bx, B.y, '+' + bonus + ' PUAN!', '#ffe674', 20)
     addFloat(bx, B.y + 24, '+' + bonusGold + ' ●', '#5dff9e', 16)
     a.eShots = []
     a.boss = null
     if (a.endless) {
      a.wave++
      a.nextBossAt = t + 45
      if (a.hp < a.maxHp) { a.hp++; addFloat(sx(a.x), y - 40, 'DALGA TAMİRİ +1 ♥', '#5dff9e', 15) }
     } else {
      a.bossDone = true
      setTimeout(() => { if (mode === 'play') finish(true) }, 750)
     }
     break
    }
   }
  }
 }

 // Update enemy plasma shots
 for (const es of a.eShots) {
  es.x += es.vx * dt
  es.y += es.vy * dt
  if (Math.hypot(es.x - sx(a.x), es.y - y) < es.r + 16) {
   es.dead = true
   if (a.active > 0) {
    a.score += 20
    burst(es.x, es.y, '#62ffe8', 8, 120)
   } else {
    hurtShip(a, y)
   }
  }
 }

 // Update rocks, stars, drones
 const magRadius = a.buffs.magnet > 0 ? 380 : st.magnetR
 const shipPx = sx(a.x)

 for (const b of a.rocks) {
  b.flash = Math.max(0, (b.flash || 0) - dt * 8)
  b.y += b.v * H * dt
  b.x += b.dx * dt
  if (Math.abs(b.x) > 0.96) b.dx = -Math.sign(b.x) * Math.abs(b.dx)

  // Star magnet pull
  if (b.kind === 'star' && magRadius > 0) {
   const bx = sx(b.x)
   const dist = Math.hypot(shipPx - bx, y - b.y)
   if (dist < magRadius && dist > 1) {
    const pull = (a.buffs.magnet > 0 ? 520 : 280) * (1 - dist / magRadius + 0.35)
    b.x += ((shipPx - bx) / dist) * (pull / widthLimit()) * dt
    b.y += ((y - b.y) / dist) * pull * dt
   }
  }

  // Drone shoots plasma
  if (b.kind === 'drone' && b.y > 20 && b.y < H * 0.62) {
   b.fire -= dt
   if (b.fire <= 0) {
    b.fire = rand(1.4, 2.2)
    a.eShots.push({ x: sx(b.x), y: b.y + 18, vx: 0, vy: 280 + level * 25, r: 6 })
   }
  }

  // Player laser collisions
  if (b.kind !== 'star') {
   for (const s of a.shots) {
    if (s.dead || Math.abs(sx(s.x) - sx(b.x)) > b.r + 4 || Math.abs(b.y - s.y) > b.r + 12) continue
    s.dead = true
    b.hp--
    b.flash = 1
    if (b.hp <= 0) {
     const bx = sx(b.x)
     const big = b.kind === 'heavy' || b.kind === 'drone'
     window.OrbitAudio?.explode(big)
     if (big) addShake(5)
     burst(bx, b.y, b.kind === 'drone' ? '#ff668f' : (b.kind === 'split' ? '#c77dff' : '#ffad69'), big ? 20 : 13)
     if (big) addRing(bx, b.y, b.kind === 'drone' ? '#ff668f' : '#ffad69', 52)
     const base = b.kind === 'drone' ? 95 : b.kind === 'heavy' ? 70 : b.kind === 'split' ? 50 : 25
     bumpCombo(bx, b.y, base, '#ffd485')
     if (b.kind === 'drone') maybeDropPickup(b.x, b.y, 0.36)
     else if (b.kind === 'heavy') maybeDropPickup(b.x, b.y, 0.24)
     else if (b.kind === 'split') {
      // Split into 2 fast mini fragments
      for (const dir of [-1, 1]) {
       a.rocks.push({
        x: clamp(b.x + dir * 0.08, -0.92, 0.92), y: b.y, r: 14, kind: 'rock', hp: 1, maxHp: 1,
        dx: dir * rand(0.35, 0.58), spin: dir * 4, v: b.v * 1.18, flash: 0
       })
      }
      maybeDropPickup(b.x, b.y, 0.16)
     }
     b.dead = true
     break
    } else {
     window.OrbitAudio?.hit()
     burst(sx(s.x), s.y, '#ffe5b4', 4, 90)
    }
   }
  }

  // Ship collision
  if (!b.dead && Math.abs(shipPx - sx(b.x)) < b.r + 16 && Math.abs(b.y - y) < b.r + 20) {
   const bx = sx(b.x)
   if (b.kind === 'star') {
    a.coins += 3
    bumpCombo(bx, b.y, 70, '#ffe674')
    window.OrbitAudio?.star(a.combo)
    burst(bx, b.y, '#ffe674', 12)
    addFloat(bx, b.y + 12, '+3 ●', '#ffdc57', 12)
   } else if (a.active > 0) {
    bumpCombo(bx, b.y, 45, '#62ffe8')
    window.OrbitAudio?.explode(false)
    burst(bx, b.y, '#62ffe8', 16)
   } else {
    hurtShip(a, y)
   }
   b.dead = true
  }
 }

 // Update Power-Up Pickups
 for (const p of a.pickups) {
  p.spin += dt * 3
  p.y += p.vy * dt
  const px = sx(p.x)
  if (magRadius > 0) {
   const dist = Math.hypot(shipPx - px, y - p.y)
   if (dist < magRadius && dist > 1) {
    p.x += ((shipPx - px) / dist) * (320 / widthLimit()) * dt
    p.y += ((y - p.y) / dist) * 320 * dt
   }
  }
  if (Math.hypot(shipPx - sx(p.x), y - p.y) < 34) {
   p.dead = true
   window.OrbitAudio?.powerup()
   const pm = POWER_META[p.kind]
   burst(sx(p.x), p.y, pm.col, 18, 170)
   addRing(sx(p.x), p.y, pm.col, 62)
   if (p.kind === 'spread') {
    a.buffs.spreadLv = Math.min(2, (a.buffs.spread > 0 ? a.buffs.spreadLv : 0) + 1)
    a.buffs.spread = 9
    addFloat(sx(p.x), p.y - 10, a.buffs.spreadLv >= 2 ? pm.label3 : pm.label, pm.col, 15)
   } else if (p.kind === 'rapid') {
    a.buffs.rapid = 8
    addFloat(sx(p.x), p.y - 10, pm.label, pm.col, 15)
   } else if (p.kind === 'magnet') {
    a.buffs.magnet = 10
    addFloat(sx(p.x), p.y - 10, pm.label, pm.col, 15)
   } else if (p.kind === 'heal') {
    if (a.hp < a.maxHp) {
     a.hp++
     addFloat(sx(p.x), p.y - 10, pm.label, pm.col, 15)
    } else {
     a.score += 120
     addFloat(sx(p.x), p.y - 10, '+120 BONUS', pm.col, 15)
    }
   }
  }
 }

 a.shots = a.shots.filter(s => s.y > -20 && !s.dead)
 a.eShots = a.eShots.filter(s => s.y < H + 30 && s.x > -30 && s.x < W + 30 && !s.dead)
 a.rocks = a.rocks.filter(b => b.y < H + 50 && !b.dead)
 a.pickups = a.pickups.filter(p => p.y < H + 40 && !p.dead)

 if (a.hp <= 0) finish(false)
}

// --- Rendering ---
function planet(x, y, r, color) {
 c.save()
 c.translate(x, y)
 c.rotate(-0.3)
 glow(0, 0, r * 1.75, color + '72')
 c.lineWidth = r * 0.092
 c.strokeStyle = '#b7dcff'
 c.beginPath(); c.ellipse(0, 0, r * 1.52, r * 0.28, 0, 0, TAU); c.stroke()
 disc(0, 0, r, gradient(-r, r, '#e1fdff', color, '#2a1767', '#161139'))
 c.save(); c.clip()
 for (let i = -3; i <= 3; i++) block(-r, i * r * 0.23, 2 * r, r * (i % 2 ? 0.1 : 0.045), '#ffffff24')
 c.restore()
 c.beginPath(); c.ellipse(0, 0, r * 1.52, r * 0.28, 0, 0, Math.PI); c.stroke()
 c.restore()
}

function rocket(x, y, k, angle) {
 const paint = meta.colors[profile.skin] || meta.colors[0]
 c.save()
 c.translate(x, y)
 c.rotate(angle)
 c.scale(k, k)
 glow(0, 24, 68, paint + '66')
 glow(0, 45, 34, '#ff7746b0')
 poly('#ff7840', -10, 24, 0, 66 + Math.sin(clock * 35) * 7, 10, 24)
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

 // Rotating outer energy ring
 c.save()
 c.rotate(clock * 1.1)
 c.strokeStyle = flash ? '#ffffff' : B.col
 c.lineWidth = 3
 c.setLineDash([12, 8])
 c.beginPath(); c.arc(0, 0, B.r + 12, 0, TAU); c.stroke()
 c.restore()

 // Twin wing turrets
 for (const d of [-1, 1]) {
  c.save(); c.scale(d, 1)
  poly(flash ? '#fff' : '#231347', 18, -16, 48, 2, 42, 24, 18, 14)
  block(24, 14, 8, 14, flash ? '#fff' : B.col)
  c.restore()
 }

 // Main octagon hull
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

 // Glowing core
 disc(0, 0, 15 + Math.sin(clock * 9) * 2, flash ? '#fff' : B.col)
 disc(0, 0, 8, '#ffffff')
 c.restore()
}

function draw(home) {
 const a = run
 const palettes = [
  ['#070a26', '#221555', '#6433a3'],
  ['#051126', '#0e335c', '#1c6d8c'],
  ['#1c0724', '#4d1145', '#962254'],
  ['#080620', '#24104d', '#491c7d']
 ]
 const pCols = ['#57bfff', '#57ffd9', '#ff668f', '#ffcf44']
 const glowCols = ['#9932eb88', '#1684ae99', '#ff35777a', '#8f44ff88']
 const pal = palettes[level] || palettes[0]
 const color = pCols[level] || pCols[0]

 c.save()
 if (!home && shake > 0.2) {
  c.translate(rand(-shake, shake), rand(-shake, shake))
 }

 block(-20, -20, W + 40, H + 40, gradient(0, H, ...pal))
 glow(W * 0.86, H * 0.64, H * 0.72, glowCols[level] || glowCols[0])
 glow(W * 0.1, H * 0.52, H * 0.51, '#356ffd70')

 for (const [x, y, k] of stars) {
  const py = (y * H + clock * (home ? 7 : 82) * (k + 0.18)) % H
  block(x * W, py, k * 2 + 0.35, k * (home ? 2 : 5.5) + 0.4, k > 0.6 ? '#fffcdf' : '#b7acffa6')
  if (k > 0.954) block(x * W - 3, py + 1, 8, 1, 'white')
 }

 const prog = home ? 0 : (a.endless ? (Math.sin(clock * 0.15) * 0.5 + 0.5) * 0.5 : a.progress)
 planet(
  home ? (wide ? W * 0.84 : W * 0.86) : W * 0.78,
  home ? H * 0.27 : H * (0.1 + prog * 0.24),
  home ? (wide ? 117 : 56) : 36 + 58 * prog,
  color
 )

 if (home) {
  const titleRect = $('title').getBoundingClientRect()
  const launchRect = $('launch').getBoundingClientRect()
  const y = wide ? H * 0.53 : ((titleRect.bottom + launchRect.top) / 2) * H / innerHeight
  rocket(W * (wide ? 0.68 : 0.48), y + Math.sin(clock * 2) * 6, wide ? 2.85 : clamp((H - 480) / 175, 0.8, 2.1), 0.48)
  c.restore()
  return
 }

 // Engine trails
 for (const tr of trails) {
  c.globalAlpha = clamp(tr.life / 0.28, 0, 1) * 0.55
  disc(tr.x, tr.y, tr.r * (tr.life / 0.28), tr.col)
 }
 c.globalAlpha = 1

 // Player shots
 for (const s of a.shots) {
  const x = sx(s.x)
  const col = a.buffs.rapid > 0 ? '#ffad56' : '#56f6ff'
  block(x - 3, s.y, 6, 20, col)
  block(x - 1, s.y, 2, 17, '#ffffff')
 }

 // Enemy plasma shots
 for (const es of a.eShots) {
  glow(es.x, es.y, 18, '#ff3566aa')
  disc(es.x, es.y, es.r, '#ff4d79')
  disc(es.x, es.y, es.r * 0.48, '#fff0f5')
 }

 // Power-up capsules
 for (const p of a.pickups) {
  const pm = POWER_META[p.kind]
  const px = sx(p.x)
  c.save()
  c.translate(px, p.y)
  glow(0, 0, 28, pm.col + '88')
  disc(0, 0, 16, '#140f32')
  c.strokeStyle = pm.col
  c.lineWidth = 2.5
  c.beginPath(); c.arc(0, 0, 16, 0, TAU); c.stroke()
  c.fillStyle = '#ffffff'
  c.font = 'bold 16px system-ui'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText(pm.icon, 0, 1)
  c.restore()
 }

 // Rocks, Stars, Drones
 for (const b of a.rocks) {
  if (b.kind === 'drone') { drawDrone(b); continue }
  c.save()
  c.translate(sx(b.x), b.y)
  c.rotate(b.spin * t)
  if (b.kind === 'star') {
   glow(0, 0, 32, '#ffd144bb')
   const pts = []
   for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 8 : 17
    pts.push(Math.cos(i * Math.PI / 5) * r, Math.sin(i * Math.PI / 5) * r)
   }
   poly('#fff17c', ...pts)
  } else {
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
    const bx = sx(b.x)
    block(bx - 16, b.y - r - 9, 32, 4, '#00000088')
    block(bx - 16, b.y - r - 9, 32 * (b.hp / b.maxHp), 4, b.kind === 'split' ? '#d18cff' : '#ffad69')
   }
   continue
  }
  c.restore()
 }

 // Boss
 if (a.boss) drawBoss(a.boss)

 // Shockwave rings
 for (const rg of rings) {
  const k = clamp(rg.life / rg.maxLife, 0, 1)
  c.save()
  c.globalAlpha = k
  c.strokeStyle = rg.col
  c.lineWidth = 3 * k
  c.beginPath(); c.arc(rg.x, rg.y, rg.r, 0, TAU); c.stroke()
  c.restore()
 }

 // Shield & Ship
 if (a.active > 0) drawHexShield(sx(a.x), shipY(), 49)
 if (a.safe <= 0 || Math.floor(t * 12) % 2) rocket(sx(a.x), shipY(), 0.92, a.bank)

 // Particles
 for (const p of fx) {
  disc(p.x, p.y, Math.max(0, p.life * (p.size || 6)), p.col)
 }

 // Floating texts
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

// --- HUD Buff Pills ---
let lastBuffSig = ''
function updateHud() {
 const a = run
 $('bar').value = a.progress
 $('left').textContent = a.label
 $('distance').classList.toggle('boss-mode', !!a.boss)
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

 const activeBuffs = []
 if (a.buffs.spread > 0) activeBuffs.push([POWER_META.spread.icon, (a.buffs.spreadLv >= 2 ? '3x' : '2x') + ' ' + Math.ceil(a.buffs.spread) + 's', POWER_META.spread.col])
 if (a.buffs.rapid > 0) activeBuffs.push([POWER_META.rapid.icon, Math.ceil(a.buffs.rapid) + 's', POWER_META.rapid.col])
 if (a.buffs.magnet > 0) activeBuffs.push([POWER_META.magnet.icon, Math.ceil(a.buffs.magnet) + 's', POWER_META.magnet.col])
 const sig = activeBuffs.map(x => x.join('')).join('|')
 if (sig !== lastBuffSig) {
  lastBuffSig = sig
  $('buffs').innerHTML = activeBuffs
   .map(([ic, txt, col]) => `<span class="buff-pill" style="--buff-col:${col}">${ic} <b>${txt}</b></span>`)
   .join('')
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
  for (const p of fx) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt }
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
