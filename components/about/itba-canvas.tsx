'use client'

import { Component, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, Text } from '@react-three/drei'
import * as THREE from 'three'
import { FONT } from '@/components/automations/kit'
import { TIMING, TOWER, buildModel, type GroupId, type Part } from './itba-model'
import { grainTexture, leafCluster, timberMaterial } from './itba-detail'
import { glassMaterial, glowMaterial, groundMaterial, roomMaterial, surfaceMaterial } from './itba-materials'

type Clock = { t: number; idle: number }

type Props = {
  /** Assembly has been triggered and the stage is on screen. */
  running: boolean
  reduced: boolean
  onReady: () => void
  onError: () => void
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
const seg = (t: number, t0: number, d: number) => (d <= 0 ? 1 : clamp01((t - t0) / d))
const lerp = (a: number, b: number, k: number) => a + (b - a) * k
const easeOut = (x: number) => 1 - Math.pow(1 - x, 3)
const easeOutQuart = (x: number) => 1 - Math.pow(1 - x, 4)
const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)
const settle = (x: number) => {
  const c = 1.4
  return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2)
}

export default function ItbaCanvas({ running, reduced, onReady, onError }: Props) {
  const [finished, setFinished] = useState(false)
  return (
    <CanvasBoundary onError={onError}>
      <Canvas
        dpr={[1, 1.5]}
        frameloop={running && !reduced && !finished ? 'always' : 'demand'}
        shadows="percentage"
        camera={{ fov: 28, near: 0.1, far: 90, position: [2, 14, 7] }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          // AgX rolls warm highlights off gracefully instead of clipping them to yellow.
          gl.toneMapping = THREE.AgXToneMapping
          gl.toneMappingExposure = 1.35
          gl.domElement.addEventListener('webglcontextlost', onError, { once: true })
        }}
        style={{ pointerEvents: 'none' }}
        aria-hidden="true"
      >
        <Scene running={running} reduced={reduced} onReady={onReady} onSettled={() => setFinished(true)} />
      </Canvas>
    </CanvasBoundary>
  )
}

function Scene({ running, reduced, onReady, onSettled }: Omit<Props, 'onError'> & { onSettled: () => void }) {
  const model = useMemo(() => buildModel(), [])
  const clock = useRef<Clock>({ t: reduced ? TIMING.end : 0, idle: 0 }).current
  const warmA = useRef<THREE.PointLight>(null)
  const warmB = useRef<THREE.PointLight>(null)
  const warmC = useRef<THREE.PointLight>(null)
  const uplights = useRef<(THREE.SpotLight | null)[]>([])
  const ground = useMemo(() => groundMaterial(), [])
  useEffect(() => () => ground.dispose(), [ground])

  return (
    <>
      <fog attach="fog" args={['#0a0b0d', 27, 55]} />
      <hemisphereLight args={['#6f82a6', '#0b0a09', 0.22]} />
      <MoonKey />
      <directionalLight position={[10, 3, -7]} intensity={0.42} color="#8fa6cf" />
      {UPLIGHTS.map((u, i) => (
        <Uplight key={i} {...u} register={(l) => (uplights.current[i] = l)} />
      ))}
      <pointLight ref={warmA} position={[3.2, 1.1, 2.1]} color="#ffc48a" intensity={0} distance={7.5} decay={1.7} />
      <pointLight ref={warmB} position={[-0.4, 0.55, 2.6]} color="#ffc48a" intensity={0} distance={5} decay={1.7} />
      <pointLight ref={warmC} position={[1.2, 0.9, 4.3]} color="#ffb877" intensity={0} distance={6} decay={1.8} />

      {/* Night sky: dark zenith, a hazy sodium glow on the horizon and scattered city lights
          that give the glass and wet plaza something believable to reflect. */}
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={0.28} color="#3d4d6b" position={[0, 18, 0]} rotation-x={Math.PI / 2} scale={[40, 40, 1]} />
        <Lightformer form="rect" intensity={0.55} color="#4a5a78" position={[0, 7, -16]} scale={[48, 8, 1]} />
        <Lightformer form="rect" intensity={0.5} color="#7a6450" position={[0, 1.2, 16]} rotation-y={Math.PI} scale={[48, 2.4, 1]} />
        <Lightformer form="rect" intensity={0.42} color="#8a6a4c" position={[0, 1.0, -16]} scale={[48, 2, 1]} />
        <Lightformer form="rect" intensity={1.1} color="#d8e2f4" position={[-14, 8, 5]} rotation-y={Math.PI / 2} scale={[14, 4, 1]} />
        <Lightformer form="rect" intensity={0.6} color="#e7a565" position={[14, 2, 6]} rotation-y={-Math.PI / 2} scale={[14, 1.6, 1]} />
        {CITY_LIGHTS.map(([x, y, z, w, h, i, c], k) => (
          <Lightformer key={k} form="rect" intensity={i} color={c} position={[x, y, z]} scale={[w, h, 1]} target={[0, y, 0]} />
        ))}
      </Environment>

      <mesh rotation-x={-Math.PI / 2} position={[2, 0, 0]} material={ground} receiveShadow>
        <planeGeometry args={[80, 80]} />
      </mesh>

      <Group id="concrete" parts={model.groups.concrete} clock={clock} />
      <Group id="metal" parts={model.groups.metal} clock={clock} />
      <Group id="columns" parts={model.groups.columns} clock={clock} />
      <Group id="foliage" parts={model.groups.foliage} clock={clock} />
      <Group id="vines" parts={model.groups.vines} clock={clock} />
      <Group id="wood" parts={model.groups.wood} clock={clock} />
      <Group id="interior" parts={model.groups.interior} clock={clock} />
      <Group id="rooms" parts={model.groups.rooms} clock={clock} />
      <Group id="glass" parts={model.groups.glass} clock={clock} />

      <Drafting lines={model.lines} guides={model.guides} clock={clock} />
      <Suspense fallback={null}>
        <Logo clock={clock} />
      </Suspense>

      <Director clock={clock} running={running} reduced={reduced} onReady={onReady} onSettled={onSettled} lights={[warmA, warmB, warmC]} uplights={uplights} />
    </>
  )
}

/** Warm grazing floodlights set on the terraces, washing up the tower's louvered screen. */
const UPLIGHTS: { position: [number, number, number]; target: [number, number, number]; gain: number }[] = [
  { position: [-1.45, 0.92, 2.15], target: [-1.35, 6.2, 1.55], gain: 1 },
  { position: [0.05, 1.32, 1.98], target: [0.1, 6.4, 1.55], gain: 0.85 },
  { position: [1.35, 1.74, 1.98], target: [1.4, 6.4, 1.55], gain: 0.7 },
]

function Uplight({ position, target, register }: { position: [number, number, number]; target: [number, number, number]; register: (l: THREE.SpotLight | null) => void }) {
  const ref = useRef<THREE.SpotLight>(null)
  useLayoutEffect(() => {
    const light = ref.current
    if (!light) return
    light.target.position.set(...target)
    light.target.updateMatrixWorld()
    register(light)
    return () => register(null)
  }, [target, register])
  return <spotLight ref={ref} position={position} color="#ffcf9a" intensity={0} angle={0.3} penumbra={0.95} distance={7.5} decay={1.3} />
}

/** [x, y, z, width, height, intensity, color] — distant windows and street glow on the horizon. */
const CITY_LIGHTS: [number, number, number, number, number, number, string][] = (() => {
  const r = (() => {
    let s = 7
    return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
  })()
  const out: [number, number, number, number, number, number, string][] = []
  for (let i = 0; i < 22; i++) {
    const a = r() * Math.PI * 2
    const d = 15 + r() * 3
    out.push([Math.cos(a) * d, 0.6 + r() * 3.2, Math.sin(a) * d, 0.3 + r() * 1.4, 0.2 + r() * 0.9, 1.5 + r() * 3.5, r() < 0.75 ? '#ffcf96' : '#cfdcf5'])
  }
  return out
})()

/** Cool moonlight from the front-left: the one shadow caster, frozen once the build settles. */
function MoonKey() {
  const ref = useRef<THREE.DirectionalLight>(null)
  useLayoutEffect(() => {
    const light = ref.current
    if (!light) return
    light.target.position.set(2.4, 0, 0)
    light.target.updateMatrixWorld()
    const cam = light.shadow.camera
    cam.left = -9
    cam.right = 9
    cam.top = 9
    cam.bottom = -9
    cam.near = 1
    cam.far = 40
    cam.updateProjectionMatrix()
    light.shadow.mapSize.set(2048, 2048)
    light.shadow.bias = -0.0004
    light.shadow.normalBias = 0.025
    light.shadow.radius = 3
  }, [])
  return <directionalLight ref={ref} position={[-7.5, 12, 9.5]} intensity={0.85} color="#c4d3ef" castShadow />
}

/* ------------------------------------------------------------------ groups */

function useGroupAssets(id: GroupId) {
  return useMemo(() => {
    switch (id) {
      case 'concrete': {
        const bump = grainTexture('concrete')
        const material = surfaceMaterial({ key: 'concrete', roughness: 0.82, metalness: 0.02, variation: 0.13, scale: 1.6, roughVar: 0.12, streaks: 0.12, envMapIntensity: 0.58, pieceVar: 0.12, dirt: 0.23 })
        material.bumpMap = bump
        material.bumpScale = .004
        material.addEventListener('dispose', () => bump.dispose())
        return {
          geometry: new THREE.BoxGeometry(1, 1, 1),
          material,
          shadow: true,
        }
      }
      case 'metal':
        return {
          geometry: new THREE.BoxGeometry(1, 1, 1),
          material: surfaceMaterial({ key: 'metal', roughness: 0.48, metalness: 0.72, variation: 0.09, scale: 3.2, roughVar: 0.18, envMapIntensity: 0.65, pieceVar: 0.13, dirt: 0.17 }),
          shadow: true,
        }
      case 'columns':
        return {
          geometry: new THREE.CylinderGeometry(0.5, 0.5, 1, 14),
          material: surfaceMaterial({ key: 'columns', roughness: 0.62, metalness: 0.08, variation: 0.1, scale: 2.4, roughVar: 0.1, envMapIntensity: 0.6 }),
          shadow: true,
        }
      case 'foliage':
      case 'vines':
        return { geometry: leafCluster(id === 'vines'), material: new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .86, metalness: 0, envMapIntensity: .68, emissive: '#273421', emissiveIntensity: .14 }), shadow: id === 'foliage' }
      case 'wood':
        return { geometry: new THREE.BoxGeometry(1,1,1), material: timberMaterial(), shadow: true }
      case 'interior':
        return { geometry: new THREE.BoxGeometry(1, 1, 1), material: new THREE.MeshBasicMaterial(), shadow: false }
      case 'rooms':
        return { geometry: new THREE.BoxGeometry(1, 1, 1), material: roomMaterial(), shadow: false }
      case 'glass':
        return { geometry: new THREE.BoxGeometry(1, 1, 1), material: glassMaterial(), shadow: false }
    }
  }, [id])
}

const m4 = new THREE.Matrix4()
const pos = new THREE.Vector3()
const scl = new THREE.Vector3()
const quat = new THREE.Quaternion()
const up = new THREE.Vector3(0, 1, 0)
const tmp = new THREE.Color()
const HIDDEN = 1e-5

function place(part: Part, t: number) {
  const [px, py, pz] = part.p
  const [sx, sy, sz] = part.s
  const k = seg(t, part.t0, part.d)
  pos.set(px, py, pz)
  scl.set(sx, sy, sz)
  if (part.mode !== 'none' && k <= 0) {
    scl.setScalar(HIDDEN)
    return
  }
  switch (part.mode) {
    case 'rise': {
      const e = easeOut(k)
      scl.y = Math.max(HIDDEN, sy * e)
      pos.y = py - sy / 2 + scl.y / 2
      break
    }
    case 'hang': {
      const e = easeOut(k)
      scl.y = Math.max(HIDDEN, sy * e)
      pos.y = py + sy / 2 - scl.y / 2
      break
    }
    case 'plate': {
      const e = easeOutQuart(k)
      const spread = lerp(0.55, 1, e)
      scl.x = sx * spread
      scl.z = sz * spread
      pos.y = py + (part.drop ?? 0.3) * (1 - e)
      break
    }
    case 'extend-x': {
      const e = easeOut(k)
      scl.x = Math.max(HIDDEN, sx * e)
      pos.x = px + (part.dir ?? 1) * (-sx / 2 + scl.x / 2)
      break
    }
    case 'extend-z': {
      const e = easeOut(k)
      scl.z = Math.max(HIDDEN, sz * e)
      pos.z = pz + (part.dir ?? 1) * (-sz / 2 + scl.z / 2)
      break
    }
    case 'grow': {
      const e = Math.max(HIDDEN, settle(k))
      scl.multiplyScalar(e)
      break
    }
  }
}

function Group({ id, parts, clock }: { id: GroupId; parts: Part[]; clock: Clock }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const { geometry, material, shadow } = useGroupAssets(id)
  const colors = useMemo(
    () =>
      parts.map((p) => ({
        base: new THREE.Color(p.color ?? '#ffffff'),
        lit: p.lit ? new THREE.Color(p.lit.color).multiplyScalar(p.lit.gain ?? 1) : null,
      })),
    [parts],
  )
  const hasLight = useMemo(() => colors.some((c) => c.lit), [colors])
  const settled = useRef(false)

  const apply = (t: number) => {
    const mesh = ref.current
    if (!mesh) return
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i]
      place(part, t)
      quat.setFromAxisAngle(up, part.rot ?? 0)
      m4.compose(pos, quat, scl)
      mesh.setMatrixAt(i, m4)
      const c = colors[i]
      if (c.lit && part.lit) tmp.copy(c.base).lerp(c.lit, easeInOut(seg(t, part.lit.t0, part.lit.d)))
      else tmp.copy(c.base)
      mesh.setColorAt(i, tmp)
    }
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }

  useLayoutEffect(() => {
    settled.current = false
    apply(clock.t)
    // Colors only need one upload unless they animate.
    if (!hasLight && ref.current?.instanceColor) ref.current.instanceColor.needsUpdate = true
  })

  useEffect(
    () => () => {
      geometry.dispose()
      material.dispose()
    },
    [geometry, material],
  )

  useFrame(() => {
    if (settled.current) return
    apply(clock.t)
    if (clock.t >= TIMING.end) settled.current = true
  })

  return (
    <instancedMesh
      ref={ref}
      args={[geometry, material, parts.length]}
      frustumCulled={false}
      castShadow={shadow}
      receiveShadow={shadow}
      renderOrder={id === 'glass' ? 2 : 0}
    />
  )
}

/* ---------------------------------------------------------------- drafting */

function Drafting({ lines, guides, clock }: { lines: Float32Array; guides: Float32Array; clock: Clock }) {
  const planRef = useRef<THREE.LineSegments>(null)
  const guideRef = useRef<THREE.LineSegments>(null)
  const plan = useMemo(() => {
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(lines, 3))
    return geo
  }, [lines])
  const guide = useMemo(() => {
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(guides, 3))
    return geo
  }, [guides])
  const planMat = useMemo(
    () => new THREE.LineBasicMaterial({ color: '#cfe0ff', transparent: true, opacity: 0.6, depthWrite: false }),
    [],
  )
  const guideMat = useMemo(
    () => new THREE.LineBasicMaterial({ color: '#cfe0ff', transparent: true, opacity: 0.35, depthWrite: false }),
    [],
  )
  const segments = lines.length / 6

  useEffect(
    () => () => {
      plan.dispose()
      guide.dispose()
      planMat.dispose()
      guideMat.dispose()
    },
    [plan, guide, planMat, guideMat],
  )

  useFrame(() => {
    const t = clock.t
    const { draft, guides: g } = TIMING
    const drawn = Math.ceil(segments * easeInOut(seg(t, draft.t0, draft.d)))
    plan.setDrawRange(0, drawn * 2)
    // The plan stays on the ground as a faint trace of where the building came from.
    planMat.opacity = lerp(0.62, 0.13, easeInOut(seg(t, 3.4, 2.6)))
    const rise = easeOut(seg(t, g.t0, g.d))
    if (guideRef.current) {
      guideRef.current.scale.y = Math.max(HIDDEN, rise)
      guideRef.current.visible = rise > 0
    }
    guideMat.opacity = 0.38 * (1 - easeInOut(seg(t, g.fade0, g.fade1 - g.fade0)))
  })

  return (
    <>
      <lineSegments ref={planRef} geometry={plan} material={planMat} renderOrder={1} />
      <lineSegments ref={guideRef} geometry={guide} material={guideMat} renderOrder={1} />
    </>
  )
}

/* -------------------------------------------------------------------- logo */

type TroikaText = THREE.Mesh & { fillOpacity: number }

/** Backlit channel letters: an emissive face plus a soft halo washing onto the screen behind. */
function Logo({ clock }: { clock: Clock }) {
  const ref = useRef<TroikaText>(null)
  const halo = useRef<TroikaText>(null)
  const face = useMemo(() => glowMaterial(), [])
  const haloMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: '#ffe7c4', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }),
    [],
  )
  useEffect(
    () => () => {
      face.dispose()
      haloMat.dispose()
    },
    [face, haloMat],
  )
  const z = TOWER.d / 2 + TOWER.screen + 0.075
  const y = TOWER.floors * TOWER.h - 0.12
  useFrame(() => {
    const text = ref.current
    if (!text) return
    const k = easeInOut(seg(clock.t, TIMING.logo.t0, TIMING.logo.d))
    text.fillOpacity = k
    text.position.y = y - (1 - k) * 0.08
    text.visible = k > 0
    if (halo.current) {
      halo.current.fillOpacity = k * k * 0.2
      halo.current.position.y = text.position.y
      halo.current.visible = k > 0
    }
  })
  const common = {
    font: FONT,
    fontSize: 0.78,
    letterSpacing: -0.045,
    anchorX: 'left' as const,
    anchorY: 'top' as const,
    fillOpacity: 0,
  }
  return (
    <>
      <Text ref={halo} {...common} position={[-TOWER.w / 2 + 0.14, y, z - 0.01]} material={haloMat} outlineWidth={0.045} outlineBlur={0.13} outlineColor="#ffd9a6" outlineOpacity={0.2}>
        ITBA
      </Text>
      <Text ref={ref} {...common} position={[-TOWER.w / 2 + 0.14, y, z]} material={face} color="#fff3e2">
        ITBA
      </Text>
    </>
  )
}

/* ---------------------------------------------------------------- director */

const CAM = {
  from: { target: new THREE.Vector3(1.9, 0, 0.4), radius: 15.5, phi: 0.34, theta: -0.42 },
  // Pulled back with the tower shifted right of the stage's left fade, so the logo reads
  // in full and the crown has sky above it.
  to: { target: new THREE.Vector3(2.25, 2.55, 0.65), radius: 16.0, phi: 1.51, theta: 0.44 },
}

/** Keep the principal tower, mid volume, canopy and terraces inside the stage safe area.
 * Exact perspective fit against the known local architectural extents. */
function fitCampus(aspect: number) {
  const { target, radius, phi, theta } = CAM.to
  const direction = new THREE.Vector3().setFromSphericalCoords(1, phi, theta)
  const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0), direction).normalize()
  const vertical = new THREE.Vector3().crossVectors(direction, right).normalize()
  const tangent = Math.tan(THREE.MathUtils.degToRad(28 / 2))
  const boxes = [
    [-1.95, 1.95, 0, 5.45, -1.75, 1.75], // tower
    [0.40, 6.70, 0, 1.92, 0.35, 3.55], // canopy
    [1.8, 5.0, 0, 2.82, -1.95, .35], // mid volume
    // The distant context tower may extend outside the scene, as in an architectural photograph.
    [-2.1, .6, 0, 1.5, 1.6, 3.05], // terraces
  ]
  const q = new THREE.Vector3()
  let result = radius
  for (const [x0,x1,y0,y1,z0,z1] of boxes) {
    for (const x of [x0,x1]) for (const y of [y0,y1]) for (const z of [z0,z1]) {
      q.set(x,y,z).sub(target)
      const depth = q.dot(direction)
      result = Math.max(result, depth + Math.abs(q.dot(right)) / (tangent * Math.max(.35, aspect) * .86), depth + Math.abs(q.dot(vertical)) / (tangent * .86))
    }
  }
  return result
}

function Director({
  clock,
  running,
  reduced,
  onReady,
  onSettled,
  lights,
  uplights,
}: {
  clock: Clock
  running: boolean
  reduced: boolean
  onReady: () => void
  onSettled: () => void
  lights: React.RefObject<THREE.PointLight | null>[]
  uplights: React.RefObject<(THREE.SpotLight | null)[]>
}) {
  const invalidate = useThree((s) => s.invalidate)
  const target = useMemo(() => new THREE.Vector3(), [])
  const aspect = useThree(s => Math.max(.35, s.size.width / Math.max(1, s.size.height)))
  const fittedRadius = useMemo(() => fitCampus(aspect), [aspect])
  const ready = useRef(false)
  const resumed = useRef(true)
  const settledFrames = useRef(0)
  const finishedReported = useRef(false)

  useEffect(() => {
    resumed.current = true
    invalidate()
  }, [running, reduced, invalidate])

  // Demand mode: give late-loading pieces (font, environment) a few frames to land.
  useEffect(() => {
    const ids = [120, 600, 1400].map((ms) => window.setTimeout(() => invalidate(), ms))
    return () => ids.forEach(clearTimeout)
  }, [invalidate])

  useFrame(({ camera, gl }, delta) => {
    if (reduced) clock.t = TIMING.end
    else if (running) {
      if (!resumed.current) {
        const dt = Math.min(delta, 1 / 20)
        if (clock.t < TIMING.end) clock.t = Math.min(TIMING.end, clock.t + dt)
        else clock.idle = Math.min(3, clock.idle + dt)
      }
      resumed.current = false
    }

    const k = easeInOut(seg(clock.t, TIMING.camera.t0, TIMING.camera.d))
    const { from, to } = CAM
    target.lerpVectors(from.target, to.target, k)
    const drift = clock.idle
    const radius = lerp(Math.max(from.radius, from.radius * .93 / aspect), fittedRadius, k)
    const phi = lerp(from.phi, to.phi, k) + Math.sin(drift * 0.17) * 0.006
    const theta = lerp(from.theta, to.theta, k) + Math.sin(drift * 0.11) * 0.018
    camera.position.setFromSphericalCoords(radius, phi, theta).add(target)
    camera.lookAt(target)

    const glow = easeInOut(seg(clock.t, TIMING.lights.t0, TIMING.lights.d))
    if (lights[0].current) lights[0].current.intensity = glow * 4.2
    if (lights[1].current) lights[1].current.intensity = glow * 2.0
    if (lights[2]?.current) lights[2].current.intensity = glow * 1.6
    uplights.current.forEach((l, i) => {
      if (l) l.intensity = glow * 6.5 * UPLIGHTS[i].gain
    })

    // The geometry stops moving once assembled; only re-render the shadow map while it does.
    settledFrames.current = clock.t >= TIMING.end ? settledFrames.current + 1 : 0
    gl.shadowMap.autoUpdate = settledFrames.current < 4
    // Stop real-time drawing after three seconds of subtle final camera drift.
    // Resizes and late-loading resources can still invalidate a demand frame.
    if (!finishedReported.current && clock.t >= TIMING.end && (reduced || clock.idle >= 3)) {
      finishedReported.current = true
      onSettled()
    }

    if (!ready.current) {
      ready.current = true
      requestAnimationFrame(() => onReady())
    }
  }, -1)

  return null
}

class CanvasBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    this.props.onError()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}
