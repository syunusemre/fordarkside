// Data-driven Procedural Level & Pacing Architecture (1..500 levels)
// 10-level rhythmic blocks:
//   1-3: Öğretici / Tanıtım (intro)
//   4-7: Kombinasyon (combo)
//   8-9: Hazırlık (ramp)
//   10 : Dönüm Noktası — Anomali + Boss (anomaly)
window.OrbitLevels = (() => {
 const MAX_LEVEL = 500

 // Sector definitions (10 levels each, cycles with escalating tier suffix)
 const SECTORS = [
  {
   name: 'Ay Geçidi',
   mechanic: 'Zırhlı Meteorlar',
   boss: 'Ay Muhafızı',
   palette: ['#070a26', '#221555', '#6433a3'],
   planetCol: '#57bfff',
   glowCol: '#9932eb88',
   weights: { rock: 0.72, heavy: 0.28, split: 0, drone: 0 }
  },
  {
   name: 'Buz Halkası',
   mechanic: 'Bölünen Meteorlar',
   boss: 'Buzul Çekirdeği',
   palette: ['#051126', '#0e335c', '#1c6d8c'],
   planetCol: '#57ffd9',
   glowCol: '#1684ae99',
   weights: { rock: 0.48, heavy: 0.2, split: 0.32, drone: 0 }
  },
  {
   name: 'Kızıl Bulutsu',
   mechanic: 'Ateş Eden Dronlar',
   boss: 'Kızıl Hükümdar',
   palette: ['#1c0724', '#4d1145', '#962254'],
   planetCol: '#ff668f',
   glowCol: '#ff35777a',
   weights: { rock: 0.42, heavy: 0.2, split: 0.16, drone: 0.22 }
  },
  {
   name: 'Plazma Çukuru',
   mechanic: 'Yoğun Dron & Zırhlı Dalga',
   boss: 'Plazma Titanı',
   palette: ['#0a0b24', '#1d1c5e', '#4c2694'],
   planetCol: '#b388ff',
   glowCol: '#7b4dff88',
   weights: { rock: 0.32, heavy: 0.28, split: 0.18, drone: 0.22 }
  },
  {
   name: 'Altın Kuşak',
   mechanic: 'Hızlı Parçalanma',
   boss: 'Güneş Muhafızı',
   palette: ['#1c1008', '#4f2811', '#8f4714'],
   planetCol: '#ffcf44',
   glowCol: '#ff952b77',
   weights: { rock: 0.3, heavy: 0.22, split: 0.3, drone: 0.18 }
  },
  {
   name: 'Zümrüt Yarığı',
   mechanic: 'Çapraz Sürü Formasyonu',
   boss: 'Zümrüt Çekirdek',
   palette: ['#041918', '#0a3d38', '#146e5e'],
   planetCol: '#4effb8',
   glowCol: '#19d68e77',
   weights: { rock: 0.28, heavy: 0.24, split: 0.24, drone: 0.24 }
  },
  {
   name: 'Karanlık Madde',
   mechanic: 'Ağır Zırhlı Kuşatma',
   boss: 'Hiçlik Lordu',
   palette: ['#070514', '#1a0e36', '#3a145c'],
   planetCol: '#d57bff',
   glowCol: '#9b3dff88',
   weights: { rock: 0.22, heavy: 0.36, split: 0.18, drone: 0.24 }
  },
  {
   name: 'Süpernova Kuşağı',
   mechanic: 'Kozmik Kaos',
   boss: 'Hiper Çekirdek',
   palette: ['#1a0616', '#540e34', '#9e1b3c'],
   planetCol: '#ff8a5b',
   glowCol: '#ff3d6888',
   weights: { rock: 0.22, heavy: 0.28, split: 0.24, drone: 0.26 }
  }
 ]

 // Rhythmic pacing template for positions 1..10 inside each block
 const PACING = [
  { pos: 1, phase: 'intro',   tag: 'TANITIM',     speedMul: 0.84, spawnMul: 1.24, countAdd: -0.25, spanBase: 24, pickupMul: 0.9 },
  { pos: 2, phase: 'intro',   tag: 'TANITIM',     speedMul: 0.88, spawnMul: 1.16, countAdd: -0.1,  spanBase: 26, pickupMul: 0.95 },
  { pos: 3, phase: 'intro',   tag: 'TANITIM',     speedMul: 0.93, spawnMul: 1.08, countAdd: 0,     spanBase: 28, pickupMul: 1.0 },
  { pos: 4, phase: 'combo',   tag: 'KOMBİNASYON', speedMul: 0.98, spawnMul: 1.02, countAdd: 0.1,   spanBase: 30, pickupMul: 1.0 },
  { pos: 5, phase: 'combo',   tag: 'KOMBİNASYON', speedMul: 1.02, spawnMul: 0.98, countAdd: 0.2,   spanBase: 31, pickupMul: 1.0 },
  { pos: 6, phase: 'combo',   tag: 'KOMBİNASYON', speedMul: 1.05, spawnMul: 0.94, countAdd: 0.28,  spanBase: 32, pickupMul: 1.05 },
  { pos: 7, phase: 'combo',   tag: 'KOMBİNASYON', speedMul: 1.08, spawnMul: 0.90, countAdd: 0.35,  spanBase: 34, pickupMul: 1.05 },
  { pos: 8, phase: 'ramp',    tag: 'HAZIRLIK',    speedMul: 1.13, spawnMul: 0.86, countAdd: 0.45,  spanBase: 35, pickupMul: 1.1 },
  { pos: 9, phase: 'ramp',    tag: 'HAZIRLIK',    speedMul: 1.18, spawnMul: 0.82, countAdd: 0.55,  spanBase: 36, pickupMul: 1.15 },
  { pos: 10, phase: 'anomaly', tag: 'ANOMALİ · BOSS', speedMul: 1.08, spawnMul: 0.92, countAdd: 0.35, spanBase: 26, pickupMul: 1.25 }
 ]

 // Special rules & visual atmosphere shifts for every 10th level
 const ANOMALIES = [
  {
   id: 'gravity_well',
   name: 'İkili Çekim Alanı',
   desc: 'Yörüngedeki çekim girdapları meteorların rotasını büker!',
   palette: ['#09041f', '#260b54', '#59148a'],
   planetCol: '#c77dff',
   glowCol: '#a63dffaa'
  },
  {
   id: 'solar_wind',
   name: 'Güneş Fırtınası',
   desc: 'Güçlü plazma rüzgarları meteorları savurur!',
   palette: ['#1f0b04', '#5c1f0c', '#a83c10'],
   planetCol: '#ffae42',
   glowCol: '#ff6d24aa'
  },
  {
   id: 'moving_planet',
   name: 'Gezegen Geçişi',
   desc: 'Hareketli gezegen sahadan geçer ve meteorları saptırır!',
   palette: ['#041524', '#0c3b5e', '#1a6b8f'],
   planetCol: '#57ffd9',
   glowCol: '#29e3c4aa'
  },
  {
   id: 'overdrive',
   name: 'Hiper Hız Anomalisi',
   desc: 'Hem ateş hızın hem de meteorlar aşırı hızlanır!',
   palette: ['#1f0518', '#5c0c3d', '#a6144d'],
   planetCol: '#ff4d88',
   glowCol: '#ff2e73aa'
  },
  {
   id: 'low_gravity',
   name: 'Ters Çekim Dalgaları',
   desc: 'Çekim dalgaları meteorları sıçratarak indirir!',
   palette: ['#061714', '#0d423a', '#1b7a62'],
   planetCol: '#5dffb0',
   glowCol: '#2bff9caa'
  }
 ]

 function get(levelNum) {
  const lv = Math.max(1, Math.min(MAX_LEVEL, Math.floor(levelNum || 1)))
  const sectorIdx = Math.floor((lv - 1) / 10) // 0..49
  const pos = ((lv - 1) % 10) + 1             // 1..10
  const baseSector = SECTORS[sectorIdx % SECTORS.length]
  const cycle = Math.floor(sectorIdx / SECTORS.length) + 1
  const pacing = PACING[pos - 1]
  const isAnomaly = pos === 10
  const anomaly = isAnomaly ? ANOMALIES[sectorIdx % ANOMALIES.length] : null

  // Smooth logarithmic scaling across 500 levels so difficulty grows without becoming impossible
  const sectorScale = 1 + Math.log1p(sectorIdx) * 0.26
  const speedMul = pacing.speedMul * (0.94 + Math.log1p(sectorIdx) * 0.16)
  const spawnInterval = Math.max(0.42, (1.02 * pacing.spawnMul) / (1 + Math.log1p(sectorIdx) * 0.22))
  const countFactor = 1.65 + pacing.countAdd + Math.min(1.4, Math.log1p(sectorIdx) * 0.42)
  const span = Math.round(pacing.spanBase + Math.min(12, sectorIdx * 0.8))

  // Blend weights: in intro (pos 1-3) emphasize the sector's signature mechanic; in combo/ramp mix all unlocked
  const weights = { ...baseSector.weights }
  if (pacing.phase === 'intro' && sectorIdx === 0 && pos === 1) {
   weights.rock = 0.86; weights.heavy = 0.14; weights.split = 0; weights.drone = 0
  } else if (pacing.phase === 'ramp') {
   weights.rock = Math.max(0.18, weights.rock - 0.1)
   weights.heavy += 0.05
   if (sectorIdx >= 2) weights.drone += 0.05
   else if (sectorIdx >= 1) weights.split += 0.05
   else weights.heavy += 0.05
  }

  const sectorTitle = cycle > 1 ? `${baseSector.name} ${toRoman(cycle)}` : baseSector.name
  const boss = isAnomaly ? {
   name: cycle > 1 ? `${baseSector.boss} ${toRoman(cycle)}` : baseSector.boss,
   hp: Math.round(28 + sectorIdx * 9 + Math.log1p(sectorIdx) * 14),
   tier: sectorIdx + 1,
   col: anomaly.planetCol
  } : null

  return {
   level: lv,
   sector: sectorIdx + 1,
   sectorName: sectorTitle,
   mechanic: baseSector.mechanic,
   pos,
   phase: pacing.phase,
   tag: pacing.tag,
   isAnomaly,
   anomaly,
   boss,
   span,
   speedMul,
   spawnInterval,
   countFactor,
   pickupMul: pacing.pickupMul,
   heavyHp: sectorIdx >= 4 ? 4 : 3,
   droneHp: sectorIdx >= 3 ? 3 : 2,
   weights,
   palette: anomaly ? anomaly.palette : baseSector.palette,
   planetCol: anomaly ? anomaly.planetCol : baseSector.planetCol,
   glowCol: anomaly ? anomaly.glowCol : baseSector.glowCol,
   banner: isAnomaly
    ? `⚠ BÖLÜM ${lv} · ${anomaly.name.toUpperCase()}`
    : (pos === 1 ? `SEKTÖR ${sectorIdx + 1}: ${sectorTitle.toUpperCase()} · ${baseSector.mechanic}` : `BÖLÜM ${lv} · ${pacing.tag}`)
  }
 }

 function getEndless(wave) {
  const w = Math.max(1, wave || 1)
  const s = SECTORS[(w - 1) % SECTORS.length]
  const anomaly = w % 2 === 0 ? ANOMALIES[(Math.floor(w / 2) - 1) % ANOMALIES.length] : null
  return {
   level: 0,
   endless: true,
   wave: w,
   sector: w,
   sectorName: 'Sonsuz Uzay',
   mechanic: anomaly ? anomaly.name : 'Artan Dalgalar',
   pos: 0,
   phase: 'endless',
   tag: 'SONSUZ',
   isAnomaly: !!anomaly,
   anomaly,
   boss: {
    name: 'Hiper Çekirdek Mk.' + w,
    hp: Math.round(34 + w * 14),
    tier: w,
    col: anomaly ? anomaly.planetCol : s.planetCol
   },
   span: 42,
   speedMul: 0.96 + Math.min(0.65, Math.log1p(w) * 0.28),
   spawnInterval: Math.max(0.4, 0.98 / (1 + Math.log1p(w) * 0.25)),
   countFactor: 1.75 + Math.min(1.6, Math.log1p(w) * 0.5),
   pickupMul: 1.0,
   heavyHp: w >= 3 ? 4 : 3,
   droneHp: w >= 2 ? 3 : 2,
   weights: { rock: 0.34, heavy: 0.24, split: 0.22, drone: 0.2 },
   palette: anomaly ? anomaly.palette : ['#080620', '#24104d', '#491c7d'],
   planetCol: anomaly ? anomaly.planetCol : '#ffcf44',
   glowCol: anomaly ? anomaly.glowCol : '#8f44ff88',
   banner: anomaly ? `DALGA ${w} · ${anomaly.name.toUpperCase()}` : `SONSUZ UZAY · DALGA ${w}`
  }
 }

 function toRoman(n) {
  const map = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]
  let out = '', x = n
  for (const [v, s] of map) { while (x >= v) { out += s; x -= v } }
  return out
 }

 return { MAX_LEVEL, SECTORS, PACING, ANOMALIES, get, getEndless }
})()
