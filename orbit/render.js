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
    const d2 = dx * dx + dy * dy
    if (d2 >= 1) continue

    const nz = Math.sqrt(1 - d2)
    // Spherical UV for terrain bands & fbm noise
    const u = dx * 2.6 + seed * 1.3
    const v = dy * 2.6
    const h0 = fbm(u, v, seed)
    const hx = fbm(u + 0.06, v, seed)
    const hy = fbm(u, v + 0.06, seed)

    // Perturbed normal from surface roughness
    let nx = dx + (h0 - hx) * 1.35
    let ny = dy + (h0 - hy) * 1.35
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
    const edgeA = Math.min(1, (1 - Math.sqrt(d2)) * R * 0.9)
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

 return { drawPlanet, drawRock, drawBackdrop }
})()
