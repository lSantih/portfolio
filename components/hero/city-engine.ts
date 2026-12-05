import * as THREE from 'three'
import {
  CITY,
  CITY_ASPECT,
  CITY_LABELS,
  GROUND_SAMPLES,
  HUB,
  TRAIN_PATH,
  depthToZ,
  unproject,
} from '@/lib/city'

export type StageLayout = {
  w: number
  h: number
  /** CSS pixels per source image pixel. */
  scale: number
  left: number
  top: number
  compact: boolean
}

export type CityEngine = {
  resize: (layout: StageLayout) => void
  setRunning: (running: boolean) => void
  /** nx/ny in -1..1 across the viewport; u/v in image space for the soft light. */
  setPointer: (nx: number, ny: number, u: number, v: number, inside: boolean) => void
  dispose: () => void
}

const GRID_X = 200
const GRID_Y = 112
const DEPTH_W = 688
const DEPTH_H = 384

const clamp01 = (n: number) => Math.min(1, Math.max(0, n))

function morph(src: Float32Array, w: number, h: number, r: number, mode: 'max' | 'avg') {
  const tmp = new Float32Array(src.length)
  const out = new Float32Array(src.length)
  const span = 2 * r + 1
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let acc = 0
      for (let k = -r; k <= r; k++) {
        const value = src[y * w + Math.min(w - 1, Math.max(0, x + k))]
        acc = mode === 'max' ? Math.max(acc, value) : acc + value
      }
      tmp[y * w + x] = mode === 'max' ? acc : acc / span
    }
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let acc = 0
      for (let k = -r; k <= r; k++) {
        const value = tmp[Math.min(h - 1, Math.max(0, y + k)) * w + x]
        acc = mode === 'max' ? Math.max(acc, value) : acc + value
      }
      out[y * w + x] = mode === 'max' ? acc : acc / span
    }
  }
  return out
}

async function loadImage(src: string) {
  const img = new Image()
  img.crossOrigin = 'anonymous'
  img.src = src
  await img.decode()
  return img
}

async function loadDepth() {
  const img = await loadImage(CITY.depthSrc)
  const canvas = document.createElement('canvas')
  canvas.width = DEPTH_W
  canvas.height = DEPTH_H
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('2D canvas unavailable')
  ctx.drawImage(img, 0, 0, DEPTH_W, DEPTH_H)
  const px = ctx.getImageData(0, 0, DEPTH_W, DEPTH_H).data
  let depth = new Float32Array(DEPTH_W * DEPTH_H)
  for (let i = 0; i < depth.length; i++) depth[i] = px[i * 4] / 255

  // Grow near surfaces slightly so silhouettes keep their own pixels and the
  // unavoidable stretching lands on the darker background beside them, then
  // soften the steps so no single row of triangles takes the whole jump.
  depth = morph(depth, DEPTH_W, DEPTH_H, 2, 'max')
  depth = morph(depth, DEPTH_W, DEPTH_H, 2, 'avg')
  depth = morph(depth, DEPTH_W, DEPTH_H, 2, 'avg')

  return (u: number, v: number) => {
    const x = clamp01(u) * (DEPTH_W - 1)
    const y = clamp01(v) * (DEPTH_H - 1)
    const x0 = Math.floor(x)
    const y0 = Math.floor(y)
    const x1 = Math.min(DEPTH_W - 1, x0 + 1)
    const y1 = Math.min(DEPTH_H - 1, y0 + 1)
    const fx = x - x0
    const fy = y - y0
    const top = depth[y0 * DEPTH_W + x0] * (1 - fx) + depth[y0 * DEPTH_W + x1] * fx
    const bottom = depth[y1 * DEPTH_W + x0] * (1 - fx) + depth[y1 * DEPTH_W + x1] * fx
    return top * (1 - fy) + bottom * fy
  }
}

type DepthSampler = Awaited<ReturnType<typeof loadDepth>>

function pointAt(sample: DepthSampler, px: number, py: number) {
  const u = px / CITY.w
  const v = py / CITY.h
  const [x, y, z] = unproject(u, v, depthToZ(sample(u, v)))
  return new THREE.Vector3(x, y, z)
}

function buildCityGeometry(sample: DepthSampler) {
  const cols = GRID_X + 1
  const rows = GRID_Y + 1
  const positions = new Float32Array(cols * rows * 3)
  const uvs = new Float32Array(cols * rows * 2)
  for (let j = 0; j < rows; j++) {
    const v = j / GRID_Y
    for (let i = 0; i < cols; i++) {
      const u = i / GRID_X
      const [x, y, z] = unproject(u, v, depthToZ(sample(u, v)))
      const n = j * cols + i
      positions[n * 3] = x
      positions[n * 3 + 1] = y
      positions[n * 3 + 2] = z
      uvs[n * 2] = u
      uvs[n * 2 + 1] = 1 - v
    }
  }
  const indices = new Uint16Array(GRID_X * GRID_Y * 6)
  let k = 0
  for (let j = 0; j < GRID_Y; j++) {
    for (let i = 0; i < GRID_X; i++) {
      const a = j * cols + i
      const b = a + 1
      const c = a + cols
      const d = c + 1
      indices[k++] = a
      indices[k++] = c
      indices[k++] = b
      indices[k++] = b
      indices[k++] = c
      indices[k++] = d
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2))
  geometry.setIndex(new THREE.BufferAttribute(indices, 1))
  geometry.computeBoundingSphere()
  return geometry
}

/** Least-squares plane through the street samples; returns its normal facing the camera. */
function groundNormal(sample: DepthSampler) {
  const pts = GROUND_SAMPLES.map(([px, py]) => pointAt(sample, px, py))
  const c = pts.reduce((acc, p) => acc.add(p), new THREE.Vector3()).multiplyScalar(1 / pts.length)
  let sxx = 0
  let sxy = 0
  let syy = 0
  let sxz = 0
  let syz = 0
  for (const p of pts) {
    const x = p.x - c.x
    const y = p.y - c.y
    const z = p.z - c.z
    sxx += x * x
    sxy += x * y
    syy += y * y
    sxz += x * z
    syz += y * z
  }
  const det = sxx * syy - sxy * sxy
  if (Math.abs(det) < 1e-9) return new THREE.Vector3(0, 0.8, 0.6)
  const a = (sxz * syy - syz * sxy) / det
  const b = (syz * sxx - sxz * sxy) / det
  const n = new THREE.Vector3(a, b, -1).normalize()
  if (n.dot(c) > 0) n.negate()
  return n
}

const VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vPos;
  void main() {
    vUv = uv;
    vPos = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const FRAGMENT = /* glsl */ `
  precision highp float;
  uniform sampler2D uMap;
  uniform sampler2D uLightMask;
  uniform float uTime;
  uniform vec3 uHub;
  uniform vec2 uPointer;
  uniform float uPointerAmt;
  varying vec2 vUv;
  varying vec3 vPos;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

  void main() {
    vec3 c = texture2D(uMap, vUv).rgb;
    // RGB channels contain the street mask, soft halo and warm-window mask.
    // Precomputed once from the source image; two texture reads per fragment.
    vec3 lightMask = texture2D(uLightMask, vUv).rgb;

    // Pulses leave the server tower and are only visible where they cross a
    // lit line, so they read as light travelling along the streets.
    float dist = length(vPos - uHub);
    float phase = fract(uTime * 0.105 - dist * 0.15);
    float pulse = exp(-phase * 7.5) * smoothstep(0.0, 0.035, phase);
    float reach = 1.0 - smoothstep(1.0, 12.0, dist);
    c += vec3(0.7, 0.83, 1.0) * (lightMask.r * 0.85 + lightMask.g * 0.9) * pulse * reach;

    // Lit windows breathe independently, a few at a time.
    float warm = lightMask.b;
    float seed = hash(floor(vUv * vec2(118.0, 66.0)));
    c *= mix(1.0, 1.0 + 0.17 * sin(uTime * (0.35 + seed * 0.8) + seed * 47.0), warm);

    vec2 d = (vUv - uPointer) * vec2(${CITY_ASPECT.toFixed(4)}, 1.0);
    c *= 1.0 + 0.3 * uPointerAmt * exp(-dot(d, d) * 16.0);

    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
  }
`

function canvasTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (ctx) draw(ctx)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

const CAR = { width: 0.2, height: 0.19, length: 0.84, gap: 0.05, count: 4 }
const TRAIN_CYCLE = 27
const TRAIN_RUN = 18

function buildTrain(sample: DepthSampler, up: THREE.Vector3) {
  const raw = TRAIN_PATH.map(([px, py]) => {
    const u = px / CITY.w
    const v = py / CITY.h
    return { u, v, z: depthToZ(sample(u, v)) }
  })
  const points = raw.map((p, i) => {
    const prev = raw[Math.max(0, i - 1)].z
    const next = raw[Math.min(raw.length - 1, i + 1)].z
    const [x, y, z] = unproject(p.u, p.v, (prev + 2 * p.z + next) / 4)
    return new THREE.Vector3(x, y, z).addScaledVector(up, CAR.height / 2 + 0.05)
  })
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal')
  const length = curve.getLength()

  const sideMap = canvasTexture(256, 64, (ctx) => {
    ctx.fillStyle = '#0c0e12'
    ctx.fillRect(0, 0, 256, 64)
    ctx.fillStyle = '#191c22'
    ctx.fillRect(0, 44, 256, 3)
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = i === 4 ? '#3a2c1a' : '#ffd092'
      ctx.fillRect(12 + i * 26.5, 14, 19, 20)
    }
  })
  const frontMap = canvasTexture(64, 64, (ctx) => {
    ctx.fillStyle = '#0c0e12'
    ctx.fillRect(0, 0, 64, 64)
    ctx.fillStyle = '#fff1d6'
    ctx.fillRect(10, 36, 12, 8)
    ctx.fillRect(42, 36, 12, 8)
    ctx.fillStyle = '#ffd092'
    ctx.fillRect(14, 12, 36, 14)
  })
  const glowMap = canvasTexture(64, 64, (ctx) => {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, 'rgba(255,238,205,0.95)')
    g.addColorStop(0.35, 'rgba(255,214,150,0.35)')
    g.addColorStop(1, 'rgba(255,214,150,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 64, 64)
  })

  const geometry = new THREE.BoxGeometry(CAR.width, CAR.height, CAR.length)
  const group = new THREE.Group()
  const cars: { mesh: THREE.Mesh; materials: THREE.MeshBasicMaterial[] }[] = []
  for (let i = 0; i < CAR.count; i++) {
    const side = new THREE.MeshBasicMaterial({ map: sideMap, transparent: true })
    const top = new THREE.MeshBasicMaterial({ color: '#1d2026', transparent: true })
    const end = new THREE.MeshBasicMaterial(
      i === 0 ? { map: frontMap, transparent: true } : { color: '#0c0e12', transparent: true },
    )
    const mesh = new THREE.Mesh(geometry, [side, side, top, top, end, end])
    mesh.matrixAutoUpdate = false
    group.add(mesh)
    cars.push({ mesh, materials: [side, top, end] })
  }
  const glowMaterial = new THREE.SpriteMaterial({
    map: glowMap,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
  })
  const glow = new THREE.Sprite(glowMaterial)
  glow.scale.setScalar(0.5)
  group.add(glow)

  const position = new THREE.Vector3()
  const forward = new THREE.Vector3()
  const side = new THREE.Vector3()
  const lift = new THREE.Vector3()
  const basis = new THREE.Matrix4()
  const step = CAR.length + CAR.gap
  const total = CAR.count * step

  const update = (time: number) => {
    const run = (time % TRAIN_CYCLE) / TRAIN_RUN
    group.visible = run < 1
    if (!group.visible) return
    const head = run * (length + total)
    glow.visible = false
    cars.forEach((car, i) => {
      const at = head - i * step - CAR.length / 2
      const t = at / length
      car.mesh.visible = t > 0 && t < 1
      if (!car.mesh.visible) return
      curve.getPointAt(t, position)
      curve.getTangentAt(t, forward)
      side.crossVectors(up, forward).normalize()
      lift.crossVectors(forward, side)
      basis.makeBasis(side, lift, forward).setPosition(position)
      car.mesh.matrix.copy(basis)
      car.mesh.matrixWorldNeedsUpdate = true
      // Dims into the haze of the far city and fades out before the track ends.
      const fade = Math.min(1, t / 0.04) * Math.min(1, (1 - t) / 0.1)
      const shade = 1 - 0.5 * t
      for (const material of car.materials) {
        material.opacity = fade
        material.color.setScalar(shade)
      }
      if (i === 0) {
        glow.visible = true
        glow.position.copy(position).addScaledVector(forward, CAR.length / 2 + 0.02)
        glowMaterial.opacity = fade * 0.9
      }
    })
  }

  const dispose = () => {
    geometry.dispose()
    sideMap.dispose()
    frontMap.dispose()
    glowMap.dispose()
    glowMaterial.dispose()
    cars.forEach((car) => car.materials.forEach((m) => m.dispose()))
  }

  return { group, update, dispose }
}

export async function createCityEngine(
  canvas: HTMLCanvasElement,
  background: string,
  placeLabels: (points: { x: number; y: number }[]) => void,
  isCancelled: () => boolean,
): Promise<CityEngine | null> {
  const [sample, image, lightImage] = await Promise.all([
    loadDepth(), loadImage(CITY.src), loadImage('/city/city-light-mask.png'),
  ])
  if (isCancelled()) return null

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' })
  renderer.setClearColor(new THREE.Color(background), 1)

  const map = new THREE.Texture(image)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = Math.min(2, renderer.capabilities.getMaxAnisotropy())
  map.needsUpdate = true

  const lightMask = new THREE.Texture(lightImage)
  lightMask.colorSpace = THREE.NoColorSpace
  lightMask.needsUpdate = true

  const hub = pointAt(sample, HUB[0], HUB[1])
  const uniforms = {
    uMap: { value: map },
    uLightMask: { value: lightMask },
    uTime: { value: 0 },
    uHub: { value: hub },
    uPointer: { value: new THREE.Vector2(0.5, 0.5) },
    uPointerAmt: { value: 0 },
  }
  const geometry = buildCityGeometry(sample)
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT })
  const scene = new THREE.Scene()
  scene.add(new THREE.Mesh(geometry, material))

  const train = buildTrain(sample, groundNormal(sample))
  scene.add(train.group)

  const camera = new THREE.PerspectiveCamera(CITY.fovY, CITY_ASPECT, 0.5, 80)
  const pivot = new THREE.Vector3(0, 0, -CITY.pivot)
  const anchors = CITY_LABELS.map((label) => pointAt(sample, label.anchor[0], label.anchor[1]))
  const projected = anchors.map(() => ({ x: 0, y: 0 }))
  const scratch = new THREE.Vector3()

  let layout: StageLayout | null = null
  let running = false
  let raf = 0
  let last = 0
  let time = 0
  let yaw = 0
  let pitch = 0
  let quality = 1.25
  let frameTotal = 0
  let frameCount = 0
  let warmupUntil = 0
  // Dynamic resolution follows sustained frame cadence, not isolated spikes.
  const applyQuality = (ratio: number) => {
    quality = ratio
    renderer.setPixelRatio(quality)
  }
  const pointer = { nx: 0, ny: 0, amt: 0, target: 0 }

  const render = () => {
    if (!layout) return
    const cy = Math.cos(yaw)
    const sy = Math.sin(yaw)
    const cp = Math.cos(pitch)
    const sp = Math.sin(pitch)
    camera.position.set(CITY.pivot * sy * cp, CITY.pivot * sp, -CITY.pivot + CITY.pivot * cy * cp)
    camera.lookAt(pivot)
    camera.updateMatrixWorld()
    renderer.render(scene, camera)
    anchors.forEach((anchor, i) => {
      scratch.copy(anchor).project(camera)
      projected[i].x = (scratch.x * 0.5 + 0.5) * layout!.w
      projected[i].y = (-scratch.y * 0.5 + 0.5) * layout!.h
    })
    placeLabels(projected)
  }

  const frame = (now: number) => {
    if (!running) return
    raf = requestAnimationFrame(frame)
    const elapsed = last ? (now - last) / 1000 : 0
    last = now
    // Do not run the motion in slow motion when the GPU drops frames.
    const dt = Math.min(0.25, elapsed)
    time += dt
    if (now > warmupUntil && elapsed > 0 && elapsed < 0.5) {
      frameTotal += elapsed
      frameCount++
      if (frameTotal >= 1.2) {
        if (frameTotal / frameCount > 0.023 && quality > 0.7) {
          applyQuality(Math.max(0.7, quality * 0.82))
          warmupUntil = now + 650
        }
        frameCount = 0
        frameTotal = 0
      }
    }

    const RAD = Math.PI / 180
    const targetYaw = (pointer.nx * 1.9 + Math.sin(time * 0.21) * 0.34 + Math.sin(time * 0.13 + 1.7) * 0.16) * RAD
    const targetPitch = (pointer.ny * 1.0 + Math.sin(time * 0.17 + 0.6) * 0.2) * RAD
    const ease = 1 - Math.exp(-dt * 3)
    yaw += (targetYaw - yaw) * ease
    pitch += (targetPitch - pitch) * ease
    pointer.amt += (pointer.target - pointer.amt) * (1 - Math.exp(-dt * 4))

    uniforms.uTime.value = time
    uniforms.uPointerAmt.value = pointer.amt
    train.update(time)
    render()
  }

  return {
    resize(next) {
      layout = next
      const cap = Math.min(window.devicePixelRatio || 1, next.compact ? 1 : 1.25)
      applyQuality(Math.min(quality, cap))
      renderer.setSize(next.w, next.h, false)
      camera.setViewOffset(next.scale * CITY.w, next.scale * CITY.h, -next.left, -next.top, next.w, next.h)
      render()
    },
    setRunning(next) {
      if (next === running) return
      running = next
      cancelAnimationFrame(raf)
      if (running) {
        last = 0
        frameTotal = 0
        frameCount = 0
        warmupUntil = performance.now() + 1000
        raf = requestAnimationFrame(frame)
      }
    },
    setPointer(nx, ny, u, v, inside) {
      pointer.nx = nx
      pointer.ny = ny
      pointer.target = inside ? 1 : 0
      uniforms.uPointer.value.set(u, 1 - v)
    },
    dispose() {
      cancelAnimationFrame(raf)
      running = false
      train.dispose()
      geometry.dispose()
      material.dispose()
      map.dispose()
      lightMask.dispose()
      renderer.dispose()
    },
  }
}
