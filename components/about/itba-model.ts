/**
 * Declarative model of the ITBA building, interpreted from the reference rendering.
 * Every architectural component is a Part with its own assembly timing, so the
 * whole construction is a pure function of time. Units: one floor ≈ 0.34.
 */

export type Mode = 'none' | 'rise' | 'hang' | 'plate' | 'extend-x' | 'extend-z' | 'grow'

export type Part = {
  /** Final center. */
  p: [number, number, number]
  /** Final size. */
  s: [number, number, number]
  mode: Mode
  t0: number
  d: number
  /** For extend modes: 1 grows from the min edge, -1 from the max edge. */
  dir?: 1 | -1
  /** Vertical offset a plate is lowered from. */
  drop?: number
  rot?: number
  color?: string
  lit?: { t0: number; d: number; color: string; gain?: number }
}

export type GroupId = 'concrete' | 'metal' | 'columns' | 'glass' | 'interior' | 'rooms' | 'foliage' | 'vines' | 'wood'

export const TIMING = {
  draft: { t0: 0.15, d: 1.6 },
  guides: { t0: 0.85, d: 1.3, fade0: 4.2, fade1: 5.6 },
  camera: { t0: 0.3, d: 6.6 },
  lights: { t0: 5.0, d: 1.4 },
  logo: { t0: 6.15, d: 0.9 },
  end: 7.3,
}

export const TOWER = { w: 3.4, d: 3.0, h: 0.34, floors: 15, screen: 0.16 }

/** Office lighting from 2700K to 4000K, weighted toward warm-neutral. */
const WARMS = ['#ffcf9c', '#ffd8ae', '#ffe2c2', '#ffd3a2', '#f4e6d2', '#ffc58c']
const COOL_DIM = '#1c2638'
const DARK_ROOM = '#07080a'
const GREENS = ['#526148', '#45583d', '#687451', '#3f513b', '#677853', '#4d654b']

function random(seed: number) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

type Volume = {
  x0: number
  x1: number
  z0: number
  z1: number
  floors: number
  h: number
  t0: number
  step: number
  over: number
  bay: number
  litChance: number
  /** Floors below this index are always lit (lobbies). */
  litBelow?: number
  coolGlass?: boolean
}

export function buildModel() {
  const r = random(11)
  const pick = <T,>(list: T[]) => list[Math.floor(r() * list.length)]
  const g: Record<GroupId, Part[]> = { concrete: [], metal: [], columns: [], glass: [], interior: [], rooms: [], foliage: [], vines: [], wood: [] }
  const lines: number[] = []
  const guides: number[] = []
  const line = (ax: number, az: number, bx: number, bz: number) => lines.push(ax, 0.006, az, bx, 0.006, bz)
  const rect = (x0: number, z0: number, x1: number, z1: number) => {
    line(x0, z0, x1, z0)
    line(x1, z0, x1, z1)
    line(x1, z1, x0, z1)
    line(x0, z1, x0, z0)
  }
  const cross = (x: number, z: number, k = 0.07) => {
    line(x - k, z, x + k, z)
    line(x, z - k, x, z + k)
  }
  const corners = (x0: number, z0: number, x1: number, z1: number, top: number) => {
    for (const [x, z] of [
      [x0, z0],
      [x1, z0],
      [x1, z1],
      [x0, z1],
    ])
      guides.push(x, 0, z, x, top, z)
  }

  const footprints: (() => void)[] = []
  const marks: (() => void)[] = []

  const lightTime = (floor: number) => TIMING.lights.t0 + floor * 0.06 + r() * 0.55

  // Occupied offices cluster along a floor, and each floor has its own mood, so the
  // facade reads as a building in use rather than a random checkerboard.
  let streak = false
  let floorTone = WARMS[0]
  function room(p: Part['p'], s: Part['s'], t0: number, floor: number, chance: number, forced: boolean) {
    const roll = r()
    const c = streak ? Math.min(0.92, chance + 0.3) : Math.max(0.04, chance - 0.18)
    let lit: Part['lit']
    if (forced || roll < c) {
      const tone = r() < 0.7 ? floorTone : pick(WARMS)
      lit = { t0: lightTime(floor), d: 0.5 + r() * 0.4, color: tone, gain: 0.22 + r() * r() * 0.55 }
      streak = true
    } else {
      streak = false
      if (roll < c + 0.14) lit = { t0: lightTime(floor), d: 0.9, color: COOL_DIM, gain: 0.7 + r() * 0.6 }
    }
    g.rooms.push({ p, s, mode: 'rise', t0, d: 0.3, color: DARK_ROOM, lit })
  }

  function volume(v: Volume) {
    const w = v.x1 - v.x0
    const d = v.z1 - v.z0
    const cx = (v.x0 + v.x1) / 2
    const cz = (v.z0 + v.z1) / 2
    const top = v.floors * v.h

    g.concrete.push({ p: [cx, 0.03, cz], s: [w + 0.34, 0.06, d + 0.34], mode: 'rise', t0: v.t0 - 0.8, d: 0.5, color: '#26282c' })
    g.concrete.push({
      p: [cx, top / 2, cz],
      s: [w * 0.5, top, d * 0.5],
      mode: 'rise',
      t0: v.t0,
      d: v.floors * v.step + 0.2,
      color: '#111215',
    })

    for (let i = 0; i <= v.floors; i++) {
      g.concrete.push({
        p: [cx, i * v.h + 0.0225, cz],
        s: [w + v.over * 2, i === v.floors ? 0.07 : 0.045, d + v.over * 2],
        mode: 'plate',
        t0: v.t0 + i * v.step,
        d: 0.6,
        drop: 0.42,
        color: '#8a8883',
      })
    }

    for (let i = 0; i < v.floors; i++) {
      const ft = v.t0 + i * v.step
      const y = i * v.h + v.h / 2 + 0.02
      const rh = v.h * 0.7
      g.glass.push({
        p: [cx, y, cz],
        s: [w - 0.03, v.h - 0.045, d - 0.03],
        mode: 'rise',
        t0: ft + 0.34,
        d: 0.45,
        color: v.coolGlass ? '#9fb7d6' : '#ffffff',
      })
      const forced = v.litBelow !== undefined && i < v.litBelow
      const mood = Math.min(0.95, v.litChance * (0.35 + r() * 1.3))
      floorTone = pick(WARMS)
      streak = false
      const nx = Math.max(1, Math.round(w / v.bay))
      const nz = Math.max(1, Math.round(d / v.bay))
      if (v.coolGlass) {
        const frame = (p: Part['p'], s: Part['s'], color = '#59646c') => g.metal.push({ p, s, mode: 'rise', t0: ft + .46, d: .38, color })
        for (let b = 0; b <= nx; b++) {
          const x = v.x0 + b * w / nx
          for (const z of [v.z0, v.z1]) frame([x, y, z], [.014, v.h - .045, .018])
        }
        for (let b = 1; b < nz; b++) {
          const z = v.z0 + b * d / nz
          for (const x of [v.x0, v.x1]) frame([x, y, z], [.018, v.h - .045, .014])
        }
      }
      for (let b = 0; b < nx; b++) {
        const x = v.x0 + ((b + 0.5) * w) / nx
        room([x, y, v.z1 - 0.07], [(w / nx) * 0.94, rh, 0.02], ft + 0.22, i, mood, forced)
        room([x, y, v.z0 + 0.07], [(w / nx) * 0.94, rh, 0.02], ft + 0.22, i, mood * 0.6, forced)
      }
      for (let b = 0; b < nz; b++) {
        const z = v.z0 + ((b + 0.5) * d) / nz
        room([v.x1 - 0.07, y, z], [0.02, rh, (d / nz) * 0.94], ft + 0.22, i, mood, forced)
        room([v.x0 + 0.07, y, z], [0.02, rh, (d / nz) * 0.94], ft + 0.22, i, mood * 0.6, forced)
      }
    }

    footprints.push(() => rect(v.x0, v.z0, v.x1, v.z1))
    corners(v.x0, v.z0, v.x1, v.z1, top + 0.25)
  }

  /* ---------------------------------------------------------------- tower */
  const T = TOWER
  const tx0 = -T.w / 2
  const tx1 = T.w / 2
  const tz0 = -T.d / 2
  const tz1 = T.d / 2
  volume({ x0: tx0, x1: tx1, z0: tz0, z1: tz1, floors: T.floors, h: T.h, t0: 1.7, step: 0.135, over: 0.05, bay: 0.48, litChance: 0.46, litBelow: 2 })

  const o = T.screen
  const sy0 = T.h * 2
  const sy1 = T.floors * T.h + 0.16
  const sh = sy1 - sy0
  const sx0 = tx0 - o
  const sx1 = tx1 + o
  const sz0 = tz0 - o
  const sz1 = tz1 + o

  // Perimeter walk so the vertical screen sweeps around the tower.
  // Every fourth fin is a deeper structural mullion, giving the screen a rhythm.
  let fin = 0
  const finPart = (x: number, z: number, alongX: boolean) => {
    const major = fin % 4 === 0
    const t = major ? 0.025 : 0.010
    const depth = major ? 0.088 : 0.045
    g.metal.push({
      p: [x, sy0 + sh / 2, z],
      s: alongX ? [t, sh, depth] : [depth, sh, t],
      mode: 'rise',
      t0: 2.95 + fin++ * 0.0105,
      d: 0.95,
      color: major ? '#7c838a' : '#505a64',
    })
  }
  const spacing = 0.17
  const nFront = Math.round((sx1 - sx0) / spacing)
  const nSide = Math.round((sz1 - sz0) / spacing)
  for (let i = 0; i <= nFront; i++) finPart(sx0 + (i * (sx1 - sx0)) / nFront, sz1, true)
  for (let i = 1; i <= nSide; i++) finPart(sx1, sz1 - (i * (sz1 - sz0)) / nSide, false)
  for (let i = 1; i <= nFront; i++) finPart(sx1 - (i * (sx1 - sx0)) / nFront, sz0, true)
  for (let i = 1; i < nSide; i++) finPart(sx0, sz0 + (i * (sz1 - sz0)) / nSide, false)

  // Horizontal louvers: the dense brise-soleil that defines the facade.
  const rowGap = T.h / 3
  let row = 0
  for (let y = sy0 + 0.06; y < sy1 - 0.02; y += rowGap, row++) {
    const t0 = 3.2 + row * 0.03
    const L = sx1 - sx0 + 0.08
    const Lz = sz1 - sz0 + 0.08
    const c = row % 3 === 2 ? '#aeb5bd' : '#89929b'
    g.metal.push({ p: [0, y, sz1 + 0.03], s: [L, 0.013, 0.067], mode: 'extend-x', dir: 1, t0, d: 0.55, color: c })
    g.metal.push({ p: [sx1 + 0.03, y, 0], s: [0.067, 0.013, Lz], mode: 'extend-z', dir: -1, t0: t0 + 0.08, d: 0.55, color: c })
    g.metal.push({ p: [0, y, sz0 - 0.03], s: [L, 0.013, 0.067], mode: 'extend-x', dir: -1, t0: t0 + 0.16, d: 0.55, color: c })
    g.metal.push({ p: [sx0 - 0.03, y, 0], s: [0.067, 0.013, Lz], mode: 'extend-z', dir: 1, t0: t0 + 0.24, d: 0.55, color: c })
  }

  // Crown band and rooftop plant.
  const crownY = sy1 + 0.03
  const crownT = 3.2 + row * 0.03 + 0.2
  g.metal.push({ p: [0, crownY, sz1 + 0.03], s: [sx1 - sx0 + 0.1, 0.06, 0.06], mode: 'extend-x', dir: 1, t0: crownT, d: 0.6, color: '#c9cdd3' })
  g.metal.push({ p: [sx1 + 0.03, crownY, 0], s: [0.06, 0.06, sz1 - sz0 + 0.1], mode: 'extend-z', dir: -1, t0: crownT + 0.1, d: 0.6, color: '#c9cdd3' })
  g.metal.push({ p: [0, crownY, sz0 - 0.03], s: [sx1 - sx0 + 0.1, 0.06, 0.06], mode: 'extend-x', dir: -1, t0: crownT + 0.2, d: 0.6, color: '#c9cdd3' })
  g.metal.push({ p: [sx0 - 0.03, crownY, 0], s: [0.06, 0.06, sz1 - sz0 + 0.1], mode: 'extend-z', dir: 1, t0: crownT + 0.3, d: 0.6, color: '#c9cdd3' })
  g.concrete.push({ p: [-0.45, T.floors * T.h + 0.2, -0.35], s: [1.5, 0.3, 1.2], mode: 'rise', t0: 4.3, d: 0.5, color: '#34363a' })
  g.columns.push({ p: [-1.05, T.floors * T.h + 0.27, 0.95], s: [0.42, 0.42, 0.42], mode: 'rise', t0: 4.45, d: 0.5, color: '#5c5f64' })

  // Slender pilotis at the base, in the plane of the screen.
  let pil = 0
  for (let x = sx0 + 0.12; x < sx1 - 0.05; x += 0.29)
    g.columns.push({ p: [x, sy0 / 2, sz1], s: [0.05, sy0, 0.05], mode: 'rise', t0: 1.25 + pil++ * 0.03, d: 0.5, color: '#c9c6be' })
  for (let z = sz1 - 0.29; z > sz0 + 0.05; z -= 0.29)
    g.columns.push({ p: [sx1, sy0 / 2, z], s: [0.05, sy0, 0.05], mode: 'rise', t0: 1.25 + pil++ * 0.03, d: 0.5, color: '#c9c6be' })

  footprints.push(() => rect(sx0, sz0, sx1, sz1))

  /* ----------------------------------------------------------- mid volume */
  volume({ x0: 1.98, x1: 4.9, z0: -1.85, z1: 0.25, floors: 8, h: 0.34, t0: 2.25, step: 0.15, over: 0.07, bay: 0.5, litChance: 0.38, coolGlass: true })
  // Cantilevered top floor, as in the reference.
  g.concrete.push({ p: [3.2, 8 * 0.34 + 0.02, -0.1], s: [3.6, 0.06, 2.4], mode: 'plate', t0: 3.65, d: 0.6, drop: 0.35, color: '#8a8883' })

  /* ------------------------------------------------- background glass tower */
  volume({ x0: 5.1, x1: 7.6, z0: -4.6, z1: -2.0, floors: 10, h: 0.36, t0: 2.7, step: 0.13, over: 0.17, bay: 0.42, litChance: 0.22, coolGlass: true })

  /* --------------------------------------------------------------- canopy */
  const cx0 = 0.55
  const cx1 = 6.6
  const cz0 = 0.4
  const cz1 = 3.5
  const canopyY = 1.575
  const ccx = (cx0 + cx1) / 2
  const ccz = (cz0 + cz1) / 2
  const colsFront = 7
  for (let i = 0; i < colsFront; i++) {
    const x = 0.85 + (i * (6.42 - 0.85)) / (colsFront - 1)
    g.columns.push({ p: [x, 0.76, 3.38], s: [0.065, 1.52, 0.065], mode: 'rise', t0: 2.4 + i * 0.07, d: 0.65, color: '#cfccc4' })
    marks.push(() => cross(x, 3.38))
  }
  for (const z of [2.45, 1.5, 0.6]) {
    g.columns.push({ p: [6.42, 0.76, z], s: [0.065, 1.52, 0.065], mode: 'rise', t0: 2.9 + (2.45 - z) * 0.1, d: 0.65, color: '#cfccc4' })
    marks.push(() => cross(6.42, z))
  }
  g.concrete.push({ p: [ccx, 1.5, cz1 - 0.03], s: [cx1 - cx0, 0.07, 0.07], mode: 'extend-x', dir: 1, t0: 3.0, d: 0.8, color: '#bdbab2' })
  g.concrete.push({ p: [ccx, canopyY, ccz], s: [cx1 - cx0, 0.1, cz1 - cz0], mode: 'extend-x', dir: 1, t0: 3.15, d: 0.9, color: '#b4b1a9' })
  for (let j = 0; j < 18; j++) {
    const z = 0.56 + j * 0.163
    g.concrete.push({ p: [ccx + 0.05, 1.49, z], s: [cx1 - cx0 - 0.25, 0.065, 0.03], mode: 'extend-x', dir: 1, t0: 3.5 + j * 0.025, d: 0.55, color: '#a29f98' })
  }
  g.concrete.push({ p: [ccx, 1.67, cz1 - 0.08], s: [cx1 - cx0, 0.09, 0.14], mode: 'rise', t0: 3.95, d: 0.4, color: '#2e2f2c' })
  g.concrete.push({ p: [cx1 - 0.08, 1.67, ccz], s: [0.14, 0.09, cz1 - cz0], mode: 'rise', t0: 4.0, d: 0.4, color: '#2e2f2c' })
  footprints.push(() => rect(cx0, cz0, cx1, cz1))

  const shrub = (x: number, y: number, z: number, size: number, t0: number, flat = 0.75) =>
    g.foliage.push({
      p: [x, y + size * flat * 0.4, z],
      s: [size * (0.9 + r() * 0.3), size * flat, size * (0.9 + r() * 0.3)],
      mode: 'grow',
      t0,
      d: 0.7,
      rot: r() * Math.PI,
      color: pick(GREENS),
    })

  for (let i = 0; i < 40; i++) shrub(cx0 + 0.1 + r() * (cx1 - cx0 - 0.2), 1.7, cz1 - 0.08 + (r() - 0.5) * 0.12, 0.09 + r() * 0.1, 4.6 + r() * 1.1)
  for (let i = 0; i < 16; i++) shrub(cx1 - 0.08 + (r() - 0.5) * 0.1, 1.7, cz0 + r() * (cz1 - cz0), 0.09 + r() * 0.1, 4.7 + r() * 1.1)
  for (let i = 0; i < 26; i++) shrub(1.0 + r() * 5.2, 1.63, 0.7 + r() * 2.4, 0.14 + r() * 0.16, 4.8 + r() * 1.1, 0.55)
  // Trailing planting spilling over the canopy edge, in loose clusters.
  // Fine strands rather than thick tubes: thick ones read as plastic capsules.
  for (let c = 0; c < 11; c++) {
    const cx = cx0 + 0.35 + r() * 5.5
    for (let i = 0; i < 7; i++) {
      const len = 0.06 + r() * r() * 0.3
      g.vines.push({
        p: [cx + (r() - 0.5) * 0.26, 1.64 - len / 2, cz1 + 0.01 + r() * 0.03],
        s: [0.045 + r() * 0.028, len, 0.055],
        mode: 'hang',
        t0: 5.0 + r() * 0.9,
        d: 0.8,
        color: pick(GREENS),
      })
    }
  }

  /* ----------------------------------------------- lobby under the canopy */
  const lx0 = 0.9
  const lx1 = 5.4
  const lz0 = 0.5
  const lz1 = 2.75
  g.glass.push({ p: [(lx0 + lx1) / 2, 0.73, (lz0 + lz1) / 2], s: [lx1 - lx0, 1.42, lz1 - lz0], mode: 'rise', t0: 3.7, d: 0.7 })
  // Slender curtain-wall frames, entry doors and transom give the glass scale.
  for (let x = lx0; x <= lx1 + .001; x += (lx1 - lx0) / 12) {
    g.metal.push({ p: [x, .73, lz1 + .01], s: [.018, 1.42, .025], mode: 'rise', t0: 3.72 + (x-lx0)*.035, d: .55, color: '#777a78' })
  }
  for (const x of [lx0, lx1]) for (let i = 1; i <= 5; i++) {
    g.metal.push({ p: [x, .73, lz0 + i * (lz1-lz0)/6], s: [.026, 1.42, .018], mode: 'rise', t0: 3.85 + i*.035, d: .48, color: '#6d757a' })
  }
  g.metal.push({ p: [(lx0+lx1)/2, 1.1, lz1+.012], s: [lx1-lx0,.023,.022], mode: 'extend-x', t0: 4.1, d: .55, color: '#777c80' })
  // Paired entry handles and a recessed threshold.
  for (const x of [2.56, 2.71]) g.metal.push({ p: [x,.48,lz1+.035], s:[.018,.18,.018], mode:'rise', t0:4.45,d:.38,color:'#c0b6a6' })
  g.concrete.push({p:[2.63,.032,lz1+.06],s:[.75,.022,.22],mode:'plate',t0:3.5,d:.4,color:'#777773'})
  g.concrete.push({ p: [1.8, 0.72, 1.45], s: [1.8, 0.05, 1.8], mode: 'plate', t0: 3.2, d: 0.55, drop: 0.3, color: '#8a8883' })
  g.wood.push({
    p: [(lx0 + lx1) / 2, 0.7, lz0 + 0.06],
    s: [lx1 - lx0 - 0.1, 1.36, 0.02],
    mode: 'rise',
    t0: 3.35,
    d: 0.5,
    color: '#0f0b08',
    lit: { t0: 5.15, d: 0.9, color: '#3a2414' },
  })
  let wood = 0
  for (let x = lx0 + 0.1; x < lx1 - 0.08; x += 0.085) {
    g.wood.push({
      p: [x, 0.69, lz0 + 0.1],
      s: [0.034, 1.3, 0.034],
      mode: 'rise',
      t0: 3.4 + wood * 0.008,
      d: 0.45,
      color: '#17100a',
      lit: { t0: 5.2 + wood++ * 0.012, d: 0.6, color: '#b28d63', gain: 0.78 + r() * 0.26 },
    })
  }
  for (let i = 0; i < 46; i++) {
    const len = 0.14 + r() * 0.42
    g.interior.push({
      p: [lx0 + 0.25 + r() * (lx1 - lx0 - 0.5), 1.43 - len / 2, lz0 + 0.35 + r() * (lz1 - lz0 - 0.5)],
      s: [0.013, len, 0.013],
      mode: 'hang',
      t0: 3.9 + r() * 0.5,
      d: 0.5,
      color: '#16130f',
      lit: { t0: 5.45 + r() * 0.8, d: 0.35, color: '#ffd9a3', gain: 1.15 },
    })
  }
  g.interior.push({
    p: [(lx0 + lx1) / 2, 0.012, (lz0 + lz1) / 2],
    s: [lx1 - lx0 - 0.1, 0.008, lz1 - lz0 - 0.1],
    mode: 'rise',
    t0: 3.3,
    d: 0.3,
    color: '#0c0d10',
    lit: { t0: 5.25, d: 1.0, color: '#3d2c1d' },
  })
  footprints.push(() => rect(lx0, lz0, lx1, lz1))

  /* ----------------------------------------------------------------- trees */
  const tree = (x: number, z: number, trunk: number, crown: number, t0: number) => {
    g.columns.push({ p: [x, trunk / 2, z], s: [0.045, trunk, 0.045], mode: 'rise', t0, d: 0.5, color: '#2a241f' })
    // Branches, then many overlapping leaf clumps for a broken, airy silhouette.
    for (let i = 0; i < 3; i++) {
      const a = r() * Math.PI * 2
      g.columns.push({ p: [x + Math.cos(a) * crown * 0.12, trunk + crown * 0.05, z + Math.sin(a) * crown * 0.12], s: [0.022, crown * 0.45, 0.022], mode: 'rise', t0: t0 + 0.2, d: 0.5, color: '#2a241f' })
    }
    for (let i = 0; i < 16; i++) {
      const a = r() * Math.PI * 2
      const k = Math.sqrt(r()) * crown * 0.5
      shrub(x + Math.cos(a) * k, trunk - crown * 0.2 + r() * crown * 0.62, z + Math.sin(a) * k, crown * (0.32 + r() * 0.3), t0 + 0.5 + r() * 0.6, 0.85)
    }
  }
  tree(5.95, 3.0, 0.7, 0.62, 4.3)
  tree(4.75, 3.05, 0.62, 0.55, 4.4)
  tree(7.35, 3.3, 1.15, 0.95, 4.2)
  tree(-2.6, 3.2, 1.0, 0.85, 4.5)

  /* -------------------------------------------- stepped planted terraces */
  const terraces = [
    { x0: -1.95, x1: 0.55, z1: 2.95, y: 0.42, t0: 2.9 },
    { x0: -1.3, x1: 0.55, z1: 2.5, y: 0.84, t0: 3.05 },
    { x0: -0.55, x1: 0.55, z1: 2.1, y: 1.24, t0: 3.2 },
  ]
  const tz = tz1 + o + 0.02
  for (const t of terraces) {
    const w = t.x1 - t.x0
    const d = t.z1 - tz
    g.concrete.push({ p: [(t.x0 + t.x1) / 2, t.y, tz + d / 2], s: [w, 0.07, d], mode: 'plate', t0: t.t0, d: 0.6, drop: 0.3, color: '#b4b1a9' })
    g.concrete.push({ p: [(t.x0 + t.x1) / 2, t.y + 0.075, t.z1 - 0.06], s: [w, 0.08, 0.12], mode: 'rise', t0: t.t0 + 0.5, d: 0.35, color: '#2e2f2c' })
    for (const x of [t.x0 + 0.08, t.x1 - 0.08])
      g.columns.push({ p: [x, (t.y - 0.035) / 2, t.z1 - 0.08], s: [0.045, t.y - 0.035, 0.045], mode: 'rise', t0: t.t0 - 0.4, d: 0.45, color: '#cfccc4' })
    for (let i = 0; i < Math.round(w * 9); i++) shrub(t.x0 + 0.05 + r() * (w - 0.1), t.y + 0.1, t.z1 - 0.06 + (r() - 0.5) * 0.08, 0.08 + r() * 0.1, 4.75 + r() * 1.0)
    const railY = t.y + .23
    g.metal.push({ p: [(t.x0+t.x1)/2, railY, t.z1-.025], s: [w,.016,.018], mode: 'extend-x', t0: t.t0+.72, d: .55, color: '#8c959a' })
    const posts = Math.max(2, Math.ceil(w/.35))
    for (let j=0;j<=posts;j++) g.metal.push({ p: [t.x0+j*w/posts,t.y+.12,t.z1-.025], s:[.013,.22,.013], mode:'rise', t0:t.t0+.54+j*.025,d:.35,color:'#737e85' })
    footprints.push(() => rect(t.x0, tz, t.x1, t.z1))
  }

  /* ------------------------------------------------------- street context */
  g.concrete.push({ p: [2.5, 0.02, 4.25], s: [30, 0.04, 1.2], mode: 'none', t0: 0, d: 0, color: '#16171a' })
  for (const [x, z, w, h, d] of [
    [-6.8, -3.2, 2.6, 3.4, 2.4],
    [-10, 0.4, 2.4, 2.2, 3],
    [11.4, -3.6, 3, 2.6, 2.6],
    [-4.8, -8.5, 3.2, 5.2, 3],
    [10, -9, 3, 4.2, 3],
    [1.5, -9.5, 4, 3.4, 2.5],
  ])
    g.concrete.push({ p: [x, h / 2, z], s: [w, h, d], mode: 'none', t0: 0, d: 0, color: '#141519' })

  // Plaza paving joints and curb: quiet real-scale cues, not another effect.
  g.concrete.push({p:[2.25,.028,3.88],s:[10.8,.056,.11],mode:'rise',t0:1.1,d:.55,color:'#676967'})
  for(let i=0;i<24;i++) {
    const x=-2.5+i*.45
    g.concrete.push({p:[x,.007,3.66],s:[.008,.014,.37],mode:'rise',t0:1.25+i*.012,d:.3,color:'#232729'})
  }
  g.concrete.push({p:[2.5,.009,3.64],s:[10.5,.018,.009],mode:'extend-x',t0:1.35,d:.6,color:'#232729'})

  /* ------------------------------------------------------ drafting order */
  // Construction axes first, then footprints, then column marks.
  line(-4.2, sz1, 8.6, sz1)
  line(-4.2, sz0, 3.6, sz0)
  line(sx0, -3.6, sx0, 5.4)
  line(sx1, -3.6, sx1, 5.4)
  line(-3.2, cz1, 8.4, cz1)
  line(cx1, -1.2, cx1, 5.2)
  // Dimension line along the street front.
  line(sx0, 4.95, cx1, 4.95)
  for (const x of [sx0, sx1, cx1]) line(x, 4.85, x, 5.05)
  footprints.forEach((f) => f())
  marks.forEach((m) => m())

  return { groups: g, lines: new Float32Array(lines), guides: new Float32Array(guides) }
}

export type ItbaModel = ReturnType<typeof buildModel>
