// Orbit PBR, Normal-Map, Atmospheric Scattering, Ambient Occlusion & Aerial Perspective Renderer
// All heavy per-pixel normal/PBR calculations are baked once into offscreen sprite caches for 60 FPS gameplay.
window.OrbitRender = (() => {
 const TAU = Math.PI * 2
 // Main directional sun light (upper-left forward)
 const LX = -0.60, LY = -0.56, LZ = 0.57
 // Half-vector H = normalize(L + V) where V = (0, 0, 1)
 const Hlen = Math.hypot(LX, LY, LZ + 1)
 const HX = LX / Hlen, HY = LY / Hlen, HZ = (LZ + 1) / Hlen

 const planetCache = new Map()
 const rockCache = new Map()
 const nebulaCache = new Map()

 function hexToRgb(hex) {
  const h = String(hex || '#5cc8ff').replace('#', '')
  const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h.slice(0, 6), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
 }

 function seededRand(seed) {
  let s = (Math.abs(Math.floor(seed)) * 9301 + 49297) % 233280
  return () => { s = (s * 9301 + 49297) % 233280; return s / 233280 }
 }

 // Fast deterministic 2D value noise for surface micro-normal perturbation
 function hash2(ix, iy, seed) {
  let n = Math.sin(ix * 127.1 + iy * 311.7 + seed * 74.7) * 43758.5453
  return n - Math.floor(n)
 }
 function vnoise(x, y, seed) {
  const ix = Math.floor(x), iy = Math.floor(y)
  const fx = x - ix, fy = y - iy
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy)
  const a = hash2(ix, iy, seed), b = hash2(ix + 1, iy, seed)
  const c = hash2(ix, iy + 1, seed), d = hash2(ix + 1, iy + 1, seed)
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy
 }
 function fbm(x, y, seed) {
  return vnoise(x, y, seed) * 0.55 + vnoise(x * 2.1, y * 2.1, seed + 13) * 0.3 + vnoise(x * 4.3, y * 4.3, seed + 29) * 0.15
 }

 // --- 1) Per-Pixel PBR + Normal-Map + Crater AO + Fresnel Planet Sprite ---
 function getPlanetSprite(colorHex, atmoHex, seed = 1) {
  const key = `${colorHex}|${atmoHex}|${seed}`
  if (planetCache.has(key)) return planetCache.get(key)

  const S = 224, cx = S / 2, cy = S / 2, R = 78
  const off = document.createElement('canvas')
  off.width = S; off.height = S
  const g = off.getContext('2d')
  const img = g.createImageData(S, S)
  const data = img.data

  const [br, bg, bb] = hexToRgb(colorHex)
  const [ar, ag, ab] = hexToRgb(atmoHex || colorHex)
  const rnd = seededRand(seed * 17 + 3)

  // Material properties vary by planet seed (icy/metallic vs rocky)
  const metallic = 0.15 + (seed % 3) * 0.22
  const roughness = 0.32 + ((seed + 1) % 3) * 0.24
  const shininess = 10 + (1 - roughness) * 74
  const specStr = 0.22 + (1 - roughness) * 0.55

  // Generate 14 procedural craters (x, y in [-1,1], radius, depth)
  const craters = []
  for (let i = 0; i < 14; i++) {
   const ang = rnd() * TAU
   const dist = Math.sqrt(rnd()) * 0.82
   craters.push({
    x: Math.cos(ang) * dist,
    y: Math.sin(ang) * dist,
    r: 0.08 + rnd() * 0.15,
    depth: 0.45 + rnd() * 0.55
   })
  }

  for (let py = 0; py < S; py++) {
   const dy = (py - cy) / R
   for (let px = 0; px < S; px++) {
    const dx = (px - cx) / R
    const dist = Math.hypot(dx, dy)
    // Subtle tectonic surface displacement along silhouette horizon
    const sang = Math.atan2(dy, dx)
    const disp = 1.0 + 0.014 * Math.sin(sang * 5 + seed) + 0.009 * Math.cos(sang * 9 - seed * 2)
    if (dist >= disp) continue

    const rn = dist / disp
    const nz = Math.sqrt(Math.max(0.001, 1 - rn * rn))
    // Spherical UV for terrain bands & fbm noise displacement
    const u = dx * 2.8 + seed * 1.3
    const v = dy * 2.8
    const h0 = fbm(u, v, seed)
    const hx = fbm(u + 0.055, v, seed)
    const hy = fbm(u, v + 0.055, seed)

    // Perturbed normal from surface displacement & roughness
    let nx = (dx / disp) + (h0 - hx) * 1.75
    let ny = (dy / disp) + (h0 - hy) * 1.75
    let ao = 1.0

    // Crater normal map & inner Ambient Occlusion
    for (let i = 0; i < craters.length; i++) {
     const cr = craters[i]
     const cdx = dx - cr.x, cdy = dy - cr.y
     const cd = Math.hypot(cdx, cdy) / cr.r
     if (cd < 1.18) {
      if (cd < 0.85) {
       // Inside crater bowl: concave normal + ambient occlusion darkening
       const bowl = (1 - cd / 0.85) * cr.depth
       nx -= (cdx / (cr.r + 0.001)) * 0.55 * cr.depth
       ny -= (cdy / (cr.r + 0.001)) * 0.55 * cr.depth
       ao *= (1 - bowl * 0.42)
      } else {
       // Raised crater rim
       const rim = 1 - Math.abs(cd - 1.0) / 0.18
       nx += (cdx / (cr.r + 0.001)) * 0.42 * rim * cr.depth
       ny += (cdy / (cr.r + 0.001)) * 0.42 * rim * cr.depth
      }
     }
    }

    // Re-normalize perturbed normal
    const nlen = Math.hypot(nx, ny, nz) || 1
    nx /= nlen; ny /= nlen
    const nnz = nz / nlen

    // Banded albedo variation
    const band = 0.82 + 0.24 * Math.sin(dy * 9.5 + h0 * 3.2)
    const rAlb = br * band * (0.78 + h0 * 0.36)
    const gAlb = bg * band * (0.78 + h0 * 0.36)
    const bAlb = bb * band * (0.78 + h0 * 0.36)

    // PBR Diffuse + wrap terminator
    const NdotL = nx * LX + ny * LY + nnz * LZ
    const diff = Math.max(0, NdotL)
    const wrap = Math.max(0, (NdotL + 0.22) / 1.22) * 0.12
    const ambient = 0.055 * ao

    // PBR Specular (metallic tints specular toward albedo)
    const NdotH = Math.max(0, nx * HX + ny * HY + nnz * HZ)
    const spec = diff > 0 ? Math.pow(NdotH, shininess) * specStr * ao : 0
    const sr = (255 * (1 - metallic) + br * metallic) * spec
    const sg = (255 * (1 - metallic) + bg * metallic) * spec
    const sb = (255 * (1 - metallic) + bb * metallic) * spec

    // Fresnel Atmospheric Scattering (strongest on sun-lit limb)
    const fresnel = Math.pow(1 - nz, 3.0) * (0.18 + 0.92 * Math.max(0, NdotL + 0.28))

    // Edge AO + smooth anti-aliased sphere alpha
    const edgeA = Math.min(1, (disp - dist) * R * 0.95)
    const lit = (diff * 0.96 + wrap) * ao + ambient

    const idx = (py * S + px) * 4
    data[idx]     = Math.min(255, rAlb * lit + sr + ar * fresnel * 1.15)
    data[idx + 1] = Math.min(255, gAlb * lit + sg + ag * fresnel * 1.15)
    data[idx + 2] = Math.min(255, bAlb * lit + sb + ab * fresnel * 1.15)
    data[idx + 3] = Math.floor(edgeA * 255)
   }
  }
  g.putImageData(img, 0, 0)

  // Outer Rayleigh atmospheric scattering halo
  g.globalCompositeOperation = 'lighter'
  const halo = g.createRadialGradient(cx - R * 0.16, cy - R * 0.16, R * 0.86, cx, cy, R * 1.38)
  halo.addColorStop(0, (atmoHex || colorHex) + '88')
  halo.addColorStop(0.45, (atmoHex || colorHex) + '26')
  halo.addColorStop(1, (atmoHex || colorHex) + '00')
  g.fillStyle = halo
  g.beginPath(); g.arc(cx, cy, R * 1.38, 0, TAU); g.fill()

  if (planetCache.size > 20) planetCache.clear()
  planetCache.set(key, off)
  return off
 }

 function drawPlanet(c, x, y, r, color, atmoCol, seed = 1) {
  const atmo = atmoCol || color
  const sprite = getPlanetSprite(color, atmo, seed)
  c.save()
  c.translate(x, y)
  c.rotate(-0.28)

  // Back half of planetary ring
  c.lineWidth = r * 0.09
  c.strokeStyle = atmo + '70'
  c.beginPath(); c.ellipse(0, 0, r * 1.58, r * 0.27, 0, Math.PI, TAU); c.stroke()
  c.lineWidth = r * 0.032
  c.strokeStyle = '#ffffff55'
  c.beginPath(); c.ellipse(0, 0, r * 1.43, r * 0.24, 0, Math.PI, TAU); c.stroke()

  // Shadow map: Planet casts curved shadow onto the back-right portion of its ring
  c.lineWidth = r * 0.11
  c.strokeStyle = 'rgba(3,2,12,0.72)'
  c.beginPath(); c.ellipse(0, 0, r * 1.52, r * 0.26, 0, -0.55, 0.08); c.stroke()

  // Cached PBR + Normal-Map + Fresnel sphere
  const drawR = r * (112 / 78)
  c.drawImage(sprite, -drawR, -drawR, drawR * 2, drawR * 2)

  // Ring shadow cast across sunlit planet equator
  c.strokeStyle = 'rgba(3,2,14,0.44)'
  c.lineWidth = r * 0.06
  c.beginPath(); c.ellipse(0, r * 0.07, r * 0.96, r * 0.16, 0, 0.14, Math.PI - 0.14); c.stroke()

  // Front half of planetary ring
  c.lineWidth = r * 0.09
  c.strokeStyle = atmo + 'aa'
  c.beginPath(); c.ellipse(0, 0, r * 1.58, r * 0.27, 0, 0, Math.PI); c.stroke()
  c.lineWidth = r * 0.032
  c.strokeStyle = '#ffffffaa'
  c.beginPath(); c.ellipse(0, 0, r * 1.43, r * 0.24, 0, 0, Math.PI); c.stroke()

  c.restore()
 }

 // --- 2) Per-Pixel PBR + Normal-Map Asteroid/Meteor Sprites ---
 function getRockSprite(kind, variant = 0) {
  const key = `${kind}|${variant}`
  if (rockCache.has(key)) return rockCache.get(key)

  const S = 88, cx = S / 2, cy = S / 2, R = 36
  const off = document.createElement('canvas')
  off.width = S; off.height = S
  const g = off.getContext('2d')
  const img = g.createImageData(S, S)
  const data = img.data

  const seed = (kind === 'heavy' ? 40 : kind === 'split' ? 80 : 10) + variant * 13
  const rnd = seededRand(seed)

  // Material properties per asteroid type
  const cfg = kind === 'heavy'
   ? { col: [188, 126, 148], metallic: 0.68, roughness: 0.36 }
   : kind === 'split'
    ? { col: [194, 120, 245], metallic: 0.52, roughness: 0.26 }
    : { col: [196, 148, 134], metallic: 0.14, roughness: 0.82 }

  const shininess = 8 + (1 - cfg.roughness) * 64
  const specStr = 0.18 + (1 - cfg.roughness) * 0.58

  // Irregular rocky silhouette harmonics
  const a1 = rnd() * TAU, a2 = rnd() * TAU, a3 = rnd() * TAU
  const craters = Array.from({ length: 5 }, () => {
   const ang = rnd() * TAU, d = Math.sqrt(rnd()) * 0.68
   return { x: Math.cos(ang) * d, y: Math.sin(ang) * d, r: 0.16 + rnd() * 0.18 }
  })

  for (let py = 0; py < S; py++) {
   const dy = (py - cy) / R
   for (let px = 0; px < S; px++) {
    const dx = (px - cx) / R
    const ang = Math.atan2(dy, dx)
    const maxR = 0.86 + 0.08 * Math.sin(ang * 3 + a1) + 0.06 * Math.cos(ang * 5 + a2) + 0.03 * Math.sin(ang * 7 + a3)
    const dist = Math.hypot(dx, dy)
    if (dist >= maxR) continue

    const rn = dist / maxR
    const nz = Math.sqrt(Math.max(0.01, 1 - rn * rn))
    const u = dx * 3.8 + seed, v = dy * 3.8
    const h0 = fbm(u, v, seed)
    const hx = fbm(u + 0.1, v, seed)
    const hy = fbm(u, v + 0.1, seed)

    let nx = (dx / maxR) + (h0 - hx) * 2.1
    let ny = (dy / maxR) + (h0 - hy) * 2.1
    let ao = 0.72 + 0.28 * nz // subtle silhouette AO

    for (let i = 0; i < craters.length; i++) {
     const cr = craters[i]
     const cdx = dx - cr.x, cdy = dy - cr.y
     const cd = Math.hypot(cdx, cdy) / cr.r
     if (cd < 1.0) {
      nx -= (cdx / (cr.r + 0.001)) * 0.65
      ny -= (cdy / (cr.r + 0.001)) * 0.65
      ao *= (0.58 + 0.42 * cd)
     }
    }

    const nlen = Math.hypot(nx, ny, nz) || 1
    nx /= nlen; ny /= nlen
    const nnz = nz / nlen

    const NdotL = Math.max(0, nx * LX + ny * LY + nnz * LZ)
    const NdotH = Math.max(0, nx * HX + ny * HY + nnz * HZ)
    const spec = NdotL > 0 ? Math.pow(NdotH, shininess) * specStr * ao : 0
    const lit = (NdotL * 0.95 + 0.14) * ao

    const [cr, cg, cb] = cfg.col
    const tone = 0.74 + h0 * 0.42
    const sr = (255 * (1 - cfg.metallic) + cr * cfg.metallic) * spec
    const sg = (255 * (1 - cfg.metallic) + cg * cfg.metallic) * spec
    const sb = (255 * (1 - cfg.metallic) + cb * cfg.metallic) * spec

    // Subtle crystalline glowing veins on split asteroids
    const vein = kind === 'split' && Math.abs(h0 - 0.5) < 0.035 ? 65 : 0
    const alpha = Math.min(1, (maxR - dist) * R * 1.1)
    const idx = (py * S + px) * 4
    data[idx]     = Math.min(255, cr * tone * lit + sr + vein)
    data[idx + 1] = Math.min(255, cg * tone * lit + sg + vein * 0.5)
    data[idx + 2] = Math.min(255, cb * tone * lit + sb + vein * 1.4)
    data[idx + 3] = Math.floor(alpha * 255)
   }
  }
  g.putImageData(img, 0, 0)
  rockCache.set(key, off)
  return off
 }

 function drawRock(c, x, y, r, kind, variant, rot, flash) {
  const sprite = getRockSprite(kind, variant % 3)
  // Directional shadow-map drop shadow + ambient occlusion under asteroid
  c.save()
  c.fillStyle = 'rgba(2,1,10,0.38)'
  c.beginPath(); c.arc(x + r * 0.22, y + r * 0.24, r * 0.95, 0, TAU); c.fill()

  c.translate(x, y)
  c.rotate(rot)
  const sz = r * (88 / 32)
  c.drawImage(sprite, -sz / 2, -sz / 2, sz, sz)
  if (flash > 0.2) {
   c.globalCompositeOperation = 'lighter'
   c.fillStyle = 'rgba(255,255,255,0.75)'
   c.beginPath(); c.arc(0, 0, r * 0.92, 0, TAU); c.fill()
  }
  c.restore()
 }

 // --- 3) Cached Aerial Perspective Nebula & Main Sun Light Source ---
 function getNebulaSprite(glowHex, atmoHex, seed = 1) {
  const key = `${glowHex}|${atmoHex}|${seed}`
  if (nebulaCache.has(key)) return nebulaCache.get(key)
  const S = 320
  const off = document.createElement('canvas')
  off.width = S; off.height = S
  const g = off.getContext('2d')
  const rnd = seededRand(seed * 31 + 7)

  const c1 = (glowHex || '#4466ff').slice(0, 7)
  const c2 = (atmoHex || '#88ccff').slice(0, 7)
  for (let i = 0; i < 9; i++) {
   const x = S * (0.15 + rnd() * 0.7)
   const y = S * (0.15 + rnd() * 0.7)
   const rad = S * (0.16 + rnd() * 0.26)
   const col = i % 2 ? c1 : c2
   const gr = g.createRadialGradient(x, y, 0, x, y, rad)
   gr.addColorStop(0, col + '26')
   gr.addColorStop(0.55, col + '0f')
   gr.addColorStop(1, col + '00')
   g.fillStyle = gr
   g.fillRect(0, 0, S, S)
  }
  if (nebulaCache.size > 16) nebulaCache.clear()
  nebulaCache.set(key, off)
  return off
 }

 function drawBackdrop(c, W, H, cfg, stars, clock, home, starSpeed) {
  const pal = cfg.palette
  // Base cosmic gradient
  const sky = c.createLinearGradient(0, 0, 0, H)
  pal.forEach((s, i) => sky.addColorStop(i / (pal.length - 1), s))
  c.fillStyle = sky
  c.fillRect(-20, -20, W + 40, H + 40)

  // Distant Nebula with Aerial Perspective (slow parallax, hazy & low contrast)
  const neb = getNebulaSprite(cfg.glowCol, cfg.atmoCol, cfg.planetSeed || 1)
  const driftY = (clock * (home ? 2.5 : 9)) % H
  c.save()
  c.globalAlpha = 0.72
  c.drawImage(neb, W * 0.05, driftY - H * 0.3, W * 0.9, H * 0.9)
  c.drawImage(neb, W * 0.1, driftY - H * 1.2, W * 0.9, H * 0.9)
  c.restore()

  // Main Directional Sun / Star Light Source (top-left, matching L = [-0.6, -0.56, 0.57])
  const sunX = W * 0.11, sunY = H * 0.10
  c.save()
  c.globalCompositeOperation = 'lighter'
  const sunGlow = c.createRadialGradient(sunX, sunY, 2, sunX, sunY, Math.min(W, H) * 0.42)
  sunGlow.addColorStop(0, '#ffffffcc')
  sunGlow.addColorStop(0.08, (cfg.atmoCol || '#8ce6ff') + '99')
  sunGlow.addColorStop(0.28, (cfg.atmoCol || '#8ce6ff') + '26')
  sunGlow.addColorStop(1, '#00000000')
  c.fillStyle = sunGlow
  c.fillRect(0, 0, W, H)
  c.restore()

  // Aerial Perspective Starfield (3 depth bands: far hazy -> mid -> near crisp bloom)
  const hazeTint = cfg.atmoCol || '#99c8ff'
  for (let i = 0; i < stars.length; i++) {
   const [x, y, k] = stars[i]
   const py = (y * H + clock * starSpeed * (k + 0.14)) % H
   const px = x * W
   if (k < 0.38) {
    // Far background stars: veiled in aerial perspective haze
    c.globalAlpha = 0.28 + k * 0.45
    c.fillStyle = hazeTint
    c.fillRect(px, py, 1.2, 1.2)
   } else if (k < 0.78) {
    // Mid-depth stars
    c.globalAlpha = 0.55 + k * 0.3
    c.fillStyle = '#d4d8ff'
    c.fillRect(px, py, k * 1.9, k * (home ? 1.9 : 3.6))
   } else {
    // Foreground crisp stars + bloom
    c.globalAlpha = 0.95
    c.fillStyle = '#fffdf0'
    c.fillRect(px, py, k * 2.2, k * (home ? 2.2 : 5))
    if (k > 0.945) {
     c.save()
     c.globalCompositeOperation = 'lighter'
     const sg = c.createRadialGradient(px + 1, py + 1, 0, px + 1, py + 1, 8)
     sg.addColorStop(0, k > 0.97 ? '#ffe8a8aa' : '#9eeeffaa')
     sg.addColorStop(1, '#00000000')
     c.fillStyle = sg
     c.fillRect(px - 7, py - 7, 16, 16)
     c.fillStyle = '#ffffffcc'
     c.fillRect(px - 4, py + 0.5, 10, 1)
     c.fillRect(px + 0.5, py - 4, 1, 10)
     c.restore()
    }
   }
  }
  c.globalAlpha = 1

  // Subtle atmospheric depth haze separating distant sky from foreground orbital plane
  const fog = c.createLinearGradient(0, 0, 0, H)
  fog.addColorStop(0, 'rgba(0,0,0,0)')
  fog.addColorStop(0.65, (pal[1] || '#101030') + '18')
  fog.addColorStop(1, (pal[2] || '#202050') + '2c')
  c.fillStyle = fog
  c.fillRect(0, 0, W, H)
 }

 // --- 4) Spline-Animated Background Comets (Cubic Bézier) ---
 function cubicPt(p0, p1, p2, p3, u) {
  const m = 1 - u
  return [
   m * m * m * p0[0] + 3 * m * m * u * p1[0] + 3 * m * u * u * p2[0] + u * u * u * p3[0],
   m * m * m * p0[1] + 3 * m * m * u * p1[1] + 3 * m * u * u * p2[1] + u * u * u * p3[1]
  ]
 }

 function drawSplineComets(c, W, H, clock, atmoCol) {
  const col = atmoCol || '#8ce6ff'
  c.save()
  c.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 2; i++) {
   const period = i === 0 ? 11 : 16
   const phase = ((clock + i * 5.7) % period) / period
   if (phase > 0.72) continue // brief pause between passes
   const u = phase / 0.72
   const p0 = i === 0 ? [-0.08 * W, 0.18 * H] : [1.08 * W, 0.28 * H]
   const p1 = i === 0 ? [0.28 * W, 0.06 * H] : [0.68 * W, 0.12 * H]
   const p2 = i === 0 ? [0.66 * W, 0.42 * H] : [0.34 * W, 0.48 * H]
   const p3 = i === 0 ? [1.08 * W, 0.34 * H] : [-0.08 * W, 0.56 * H]

   // Curved spline tail (10 segments)
   const tailLen = 0.09
   let prev = null
   for (let s = 0; s <= 10; s++) {
    const su = Math.max(0, u - (10 - s) * (tailLen / 10))
    const pt = cubicPt(p0, p1, p2, p3, su)
    if (prev) {
     const k = s / 10
     c.strokeStyle = col
     c.globalAlpha = k * k * 0.55
     c.lineWidth = 0.8 + k * 2.6
     c.beginPath(); c.moveTo(prev[0], prev[1]); c.lineTo(pt[0], pt[1]); c.stroke()
    }
    prev = pt
   }
   // Glowing comet head
   if (prev) {
    c.globalAlpha = 0.9
    const g = c.createRadialGradient(prev[0], prev[1], 0, prev[0], prev[1], 11)
    g.addColorStop(0, '#ffffff')
    g.addColorStop(0.35, col + 'bb')
    g.addColorStop(1, col + '00')
    c.fillStyle = g
    c.beginPath(); c.arc(prev[0], prev[1], 11, 0, TAU); c.fill()
   }
  }
  c.restore()
 }

 // --- 5) PBR Metallic Spaceship Renderer (5 hulls + Normal Panel Seams + AO + Bloom Thrusters) ---
 function panelSeam(c, x1, y1, x2, y2) {
  // Paired dark groove + sunlit highlight = embossed normal-map panel line
  c.strokeStyle = 'rgba(10,6,28,0.52)'; c.lineWidth = 1.2
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke()
  c.strokeStyle = 'rgba(255,255,255,0.34)'; c.lineWidth = 0.9
  c.beginPath(); c.moveTo(x1 - 0.9, y1 - 0.9); c.lineTo(x2 - 0.9, y2 - 0.9); c.stroke()
 }

 function pbrHullGrad(c, w, h) {
  // Directional metallic PBR gradient: bright top-left sun reflection -> cool chrome mid -> shadowed right flank
  const g = c.createLinearGradient(-w, -h * 0.6, w, h * 0.6)
  g.addColorStop(0, '#ffffff')
  g.addColorStop(0.28, '#e3eeff')
  g.addColorStop(0.62, '#8b96d6')
  g.addColorStop(1, '#312b63')
  return g
 }

 function drawThruster(c, tx, ty, w, len, col1, col2) {
  c.save()
  c.globalCompositeOperation = 'lighter'
  const g = c.createRadialGradient(tx, ty + len * 0.28, 1, tx, ty + len * 0.28, len * 0.85)
  g.addColorStop(0, col1 + 'cc')
  g.addColorStop(0.5, col1 + '44')
  g.addColorStop(1, col1 + '00')
  c.fillStyle = g
  c.beginPath(); c.arc(tx, ty + len * 0.28, len * 0.85, 0, TAU); c.fill()

  c.fillStyle = col1
  c.beginPath(); c.moveTo(tx - w, ty); c.lineTo(tx, ty + len); c.lineTo(tx + w, ty); c.closePath(); c.fill()
  c.fillStyle = col2
  c.beginPath(); c.moveTo(tx - w * 0.55, ty); c.lineTo(tx, ty + len * 0.68); c.lineTo(tx + w * 0.55, ty); c.closePath(); c.fill()
  c.restore()
 }

 function drawShip(c, x, y, k, angle, paint, shipId, clock, speedNorm = 0) {
  const rollScale = 1 - Math.min(0.18, Math.abs(angle) * 0.35)
  const flameBoost = 1 + speedNorm * 0.55
  const flameLen = (40 + Math.sin(clock * 38) * 6) * flameBoost

  // Directional shadow-map drop shadow + Ambient Occlusion under ship
  c.save()
  c.fillStyle = 'rgba(2,1,12,0.38)'
  c.beginPath(); c.ellipse(x + 9 * k, y + 13 * k, 22 * k, 32 * k, angle, 0, TAU); c.fill()
  c.restore()

  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.scale(k * rollScale, k)

  const poly = (col, ...a) => {
   c.fillStyle = col; c.beginPath(); c.moveTo(a[0], a[1])
   for (let i = 2; i < a.length; i += 2) c.lineTo(a[i], a[i + 1])
   c.closePath(); c.fill()
  }
  const disc = (dx, dy, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(dx, dy, r, 0, TAU); c.fill() }

  if (shipId === 1) {
   // Avcı X-2: sharp metallic interceptor
   drawThruster(c, 0, 22, 8, flameLen, '#ff7840', '#fff2a6')
   for (const d of [-1, 1]) {
    c.save(); c.scale(d, 1)
    poly('#120c38', 6, -16, 33, 16, 30, 30, 8, 20)
    poly(paint, 8, -11, 29, 15, 27, 25, 9, 16)
    c.fillStyle = d < 0 ? 'rgba(255,255,255,0.22)' : 'rgba(6,4,22,0.34)'
    c.beginPath(); c.moveTo(8, -11); c.lineTo(29, 15); c.lineTo(9, 16); c.closePath(); c.fill()
    c.fillStyle = '#dfe8ff'; c.fillRect(17, -4, 4, 18)
    c.restore()
   }
   poly(pbrHullGrad(c, 13, 46), 0, -48, 12, -8, 9, 24, -9, 24, -12, -8)
   c.strokeStyle = '#180f44'; c.lineWidth = 1.8; c.stroke()
   panelSeam(c, -8, -4, 8, -4); panelSeam(c, -8, 12, 8, 12)
   poly(paint, 0, -46, 6, -24, -6, -24)
   poly('#19103c', 0, -18, 6, -2, 0, 8, -6, -2)
   poly(paint, 0, -14, 4, -2, 0, 5, -4, -2)
   disc(-2, -9, 2, '#ffffffcc')
  } else if (shipId === 2) {
   // Zırhlı Titan: heavy metallic armored cruiser
   for (const tx of [-12, 12]) drawThruster(c, tx, 24, 6, flameLen * 0.9, '#ff7840', '#fff2a6')
   for (const d of [-1, 1]) {
    c.save(); c.scale(d, 1)
    poly('#120c38', 12, -22, 29, -8, 30, 24, 12, 26)
    poly(paint, 14, -18, 25, -6, 26, 20, 14, 22)
    c.fillStyle = d < 0 ? 'rgba(255,255,255,0.2)' : 'rgba(6,4,22,0.36)'
    c.fillRect(14, -14, 11, 32)
    c.restore()
   }
   poly(pbrHullGrad(c, 17, 42), 0, -42, 16, -24, 16, 24, -16, 24, -16, -24)
   c.strokeStyle = '#180f44'; c.lineWidth = 2; c.stroke()
   panelSeam(c, -14, -12, 14, -12); panelSeam(c, -14, 14, 14, 14)
   c.fillStyle = paint; c.fillRect(-12, -18, 24, 6)
   disc(0, 2, 10, '#1f1446'); disc(0, 2, 7.2, paint); disc(-2.5, -0.5, 2.6, '#ffffffdd')
  } else if (shipId === 3) {
   // Çift-Namlu Fırtına: dual-barrel metallic starfighter
   for (const tx of [-10, 10]) drawThruster(c, tx, 22, 5.5, flameLen * 0.92, '#ff7840', '#fff2a6')
   for (const d of [-1, 1]) {
    c.save(); c.scale(d, 1)
    poly('#120c38', 8, -10, 34, 4, 34, 26, 10, 22)
    poly(paint, 10, -7, 30, 6, 30, 22, 11, 18)
    c.fillStyle = '#dfe8ff'; c.fillRect(20, -28, 6, 32)
    c.fillStyle = '#56f6ff'; c.fillRect(21, -32, 4, 8)
    c.restore()
   }
   poly(pbrHullGrad(c, 14, 38), 0, -38, 13, -12, 11, 22, -11, 22, -13, -12)
   c.strokeStyle = '#180f44'; c.lineWidth = 1.8; c.stroke()
   panelSeam(c, -10, 4, 10, 4); panelSeam(c, -10, 14, 10, 14)
   disc(0, -6, 9, '#23164d'); disc(0, -6, 6.2, paint); disc(-2.2, -8.2, 2.4, '#ffffffdd')
  } else if (shipId === 4) {
   // Hiper Nova: triple-thruster plasma flagship
   for (const tx of [-14, 0, 14]) {
    drawThruster(c, tx, 24, tx === 0 ? 6.5 : 4.5, tx === 0 ? flameLen * 1.15 : flameLen * 0.78, '#4dfcff', '#ffffff')
   }
   for (const d of [-1, 1]) {
    c.save(); c.scale(d, 1)
    poly('#150c3a', 6, -26, 36, 18, 28, 30, 8, 20)
    poly(paint, 9, -20, 32, 17, 25, 25, 9, 16)
    poly('#ffcf44', 14, -6, 26, 14, 21, 18, 12, 4)
    c.restore()
   }
   poly(pbrHullGrad(c, 14, 48), 0, -50, 13, -16, 10, 25, -10, 25, -13, -16)
   c.strokeStyle = '#180f44'; c.lineWidth = 1.8; c.stroke()
   panelSeam(c, -9, -12, 9, -12); panelSeam(c, -9, 10, 9, 10)
   disc(0, -6, 9, '#190f3c'); disc(0, -6, 6.5, '#ffffff'); disc(0, -6, 4.2, paint)
  } else {
   // Keşifçi Mk.1: classic PBR metallic rocket
   drawThruster(c, 0, 24, 9.5, flameLen, '#ff7840', '#fff2a6')
   for (const d of [-1, 1]) {
    c.save(); c.scale(d, 1)
    poly('#120c38', 8, -8, 26, 11, 29, 36, 9, 26)
    poly(paint, 10, -5, 24, 12, 26, 31, 10, 21)
    c.fillStyle = d < 0 ? 'rgba(255,255,255,0.2)' : 'rgba(6,4,22,0.34)'
    c.beginPath(); c.moveTo(10, -5); c.lineTo(24, 12); c.lineTo(10, 21); c.closePath(); c.fill()
    c.restore()
   }
   c.fillStyle = '#4c3d82'; c.fillRect(-11, 21, 22, 9)
   c.beginPath()
   c.moveTo(0, -45)
   c.bezierCurveTo(20, -25, 17, 4, 12, 24)
   c.lineTo(-12, 24)
   c.bezierCurveTo(-17, 4, -20, -25, 0, -45)
   c.fillStyle = pbrHullGrad(c, 18, 45)
   c.fill()
   c.strokeStyle = '#180f44'; c.lineWidth = 1.9; c.stroke()
   // Low-roughness metallic sun-reflection streak on left fuselage
   c.strokeStyle = 'rgba(255,255,255,0.48)'; c.lineWidth = 2.2
   c.beginPath(); c.moveTo(-4, -36); c.quadraticCurveTo(-11, -10, -8, 18); c.stroke()
   panelSeam(c, -12, 8, 12, 8); panelSeam(c, -11, 17, 11, 17)
   poly(paint, -11, -24, 0, -43, 11, -24)
   disc(0, -6, 11, '#26184c'); disc(0, -6, 8, paint); disc(-3, -9, 3, '#ffffffdd')
   poly('#6e61c4', 0, 6, -4, 28, 0, 36, 4, 28)
  }

  // Subtle AO rim around engine cowling
  c.fillStyle = 'rgba(4,2,14,0.32)'
  c.fillRect(-10, 22, 20, 3)
  c.restore()
 }

 return { drawPlanet, drawRock, drawBackdrop, drawSplineComets, drawShip }
})()
