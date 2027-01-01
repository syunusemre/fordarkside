// Orbit Web Audio API procedural sound engine (zero external assets)
window.OrbitAudio = (() => {
 let ctx = null
 let muted = localStorage['orbit.muted'] === '1'
 let lastLaser = 0

 function ensure() {
  if (muted) return null
  if (!ctx) {
   const AC = window.AudioContext || window.webkitAudioContext
   if (!AC) return null
   ctx = new AC()
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  return ctx
 }

 function tone(type, f1, f2, dur, vol = 0.12, delay = 0) {
  const c = ensure()
  if (!c) return
  const t0 = c.currentTime + delay
  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(f1, t0)
  if (f2 !== f1) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t0 + dur)
  gain.gain.setValueAtTime(0.0001, t0)
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.01)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  osc.connect(gain)
  gain.connect(c.destination)
  osc.start(t0)
  osc.stop(t0 + dur + 0.02)
 }

 function noise(dur, vol = 0.14, freq = 600, delay = 0) {
  const c = ensure()
  if (!c) return
  const t0 = c.currentTime + delay
  const len = Math.max(1, Math.floor(c.sampleRate * dur))
  const buf = c.createBuffer(1, len, c.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.5)
  const src = c.createBufferSource()
  src.buffer = buf
  const filter = c.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(freq, t0)
  filter.frequency.exponentialRampToValueAtTime(90, t0 + dur)
  const gain = c.createGain()
  gain.gain.setValueAtTime(vol, t0)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  src.connect(filter)
  filter.connect(gain)
  gain.connect(c.destination)
  src.start(t0)
 }

 return {
  get muted() { return muted },
  toggle() {
   muted = !muted
   try { localStorage['orbit.muted'] = muted ? '1' : '0' } catch {}
   if (!muted) this.buy()
   return muted
  },
  unlock() { ensure() },
  laser(spread) {
   const now = performance.now()
   if (now - lastLaser < 55) return
   lastLaser = now
   tone('triangle', spread ? 860 : 720, 240, 0.065, 0.045)
  },
  flame() {
   const now = performance.now()
   if (now - lastLaser < 75) return
   lastLaser = now
   noise(0.08, 0.065, 950)
   tone('sawtooth', 260, 110, 0.07, 0.035)
  },
  beam() {
   const now = performance.now()
   if (now - lastLaser < 110) return
   lastLaser = now
   tone('sine', 980, 1180, 0.11, 0.04)
   tone('triangle', 490, 560, 0.11, 0.025)
  },
  missile() {
   tone('sawtooth', 320, 680, 0.12, 0.045)
  },
  slow() {
   tone('sine', 640, 210, 0.32, 0.1)
  },
  leak() {
   tone('sawtooth', 210, 95, 0.22, 0.12)
   tone('square', 150, 75, 0.24, 0.08, 0.06)
  },
  hit() {
   tone('square', 320, 140, 0.05, 0.055)
  },
  explode(big = false) {
   noise(big ? 0.34 : 0.18, big ? 0.18 : 0.1, big ? 520 : 820)
   tone('sawtooth', big ? 130 : 190, 38, big ? 0.28 : 0.14, big ? 0.12 : 0.07)
  },
  star(combo = 1) {
   const base = 520 + Math.min(combo, 16) * 32
   tone('sine', base, base * 1.25, 0.09, 0.09)
   tone('triangle', base * 1.5, base * 1.75, 0.08, 0.05, 0.045)
  },
  powerup() {
   tone('sine', 440, 554, 0.09, 0.1, 0)
   tone('sine', 554, 659, 0.09, 0.1, 0.07)
   tone('sine', 659, 880, 0.16, 0.11, 0.14)
  },
  shield() {
   tone('sine', 240, 620, 0.24, 0.11)
   tone('triangle', 480, 880, 0.28, 0.06, 0.04)
  },
  hurt() {
   noise(0.24, 0.18, 420)
   tone('sawtooth', 170, 55, 0.26, 0.14)
  },
  bossWarn() {
   tone('sawtooth', 220, 180, 0.22, 0.11, 0)
   tone('sawtooth', 220, 180, 0.22, 0.11, 0.28)
   tone('sawtooth', 280, 140, 0.34, 0.13, 0.56)
  },
  bossDown() {
   noise(0.55, 0.22, 700, 0)
   tone('sawtooth', 180, 35, 0.5, 0.15, 0)
   tone('sine', 523, 659, 0.14, 0.1, 0.18)
   tone('sine', 659, 784, 0.14, 0.1, 0.3)
   tone('sine', 784, 1046, 0.3, 0.12, 0.42)
  },
  win() {
   [523, 659, 784, 1046].forEach((f, i) => tone('triangle', f, f * 1.02, 0.22, 0.1, i * 0.09))
  },
  lose() {
   [340, 270, 210, 140].forEach((f, i) => tone('sawtooth', f, f * 0.9, 0.18, 0.08, i * 0.1))
  },
  buy() {
   tone('sine', 660, 880, 0.08, 0.09, 0)
   tone('sine', 880, 1175, 0.12, 0.09, 0.06)
  }
 }
})()
