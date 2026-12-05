'use client'

import { createContext, useContext, useMemo, type ReactNode } from 'react'
import { useFrame, type ThreeElements } from '@react-three/fiber'
import { ContactShadows, Environment, Grid, Lightformer, Text } from '@react-three/drei'
import * as THREE from 'three'

/* ── Timing ─────────────────────────────────────────────────────────── */

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
/** Progress (0→1) of a segment that starts at `start` and lasts `dur` seconds. */
export const seg = (t: number, start: number, dur: number) => clamp01((t - start) / dur)
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k
export const easeOut = (x: number) => 1 - Math.pow(1 - x, 3)
export const easeIn = (x: number) => x * x * x
export const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)
export const backOut = (x: number) => {
  if (x <= 0) return 0
  if (x >= 1) return 1
  const c1 = 1.5
  const c3 = c1 + 1
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2)
}

/** Point along a lifted arc from a to b. */
export function arc(out: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3, k: number, lift = 0.5, toward = 0.4) {
  const hump = 4 * k * (1 - k)
  return out.lerpVectors(a, b, k).add(new THREE.Vector3(0, lift * hump, toward * hump))
}

type Clock = { t: number; reduced: boolean }
export const ClockContext = createContext<Clock>({ t: 0, reduced: false })
export const useClock = () => useContext(ClockContext)

/** Runs every rendered frame with the scene time in seconds. */
export function useTimeline(callback: (t: number, clock: Clock) => void) {
  const clock = useClock()
  useFrame(() => callback(clock.t, clock))
}

/* ── Palette (mirrors app/globals.css) ──────────────────────────────── */

export const C = {
  fog: '#0e1013',
  floor: '#0c0e11',
  body: '#16191e',
  glass: '#1d2027',
  raised: '#272b33',
  recess: '#121419',
  screen: '#0a0c0f',
  ink: '#eeede9',
  muted: '#8f939b',
  line: '#a7adb7',
  paper: '#e6e3dc',
  paperInk: '#33353a',
  paperFaint: '#b9b6ae',
  warm: '#f0b56f',
  warmDeep: '#3b2f22',
  cool: '#cfe0ff',
  coolDeep: '#232c39',
} as const

/* ── Geometry ───────────────────────────────────────────────────────── */

const slabCache = new Map<string, THREE.BufferGeometry>()

/** Rounded rectangle extruded with a soft bevel, centred on its own origin. Cached by size. */
export function slabGeometry(w: number, h: number, d: number, r: number) {
  const key = `${w}|${h}|${d}|${r}`
  const cached = slabCache.get(key)
  if (cached) return cached
  const bevel = Math.min(d * 0.35, r * 0.5, 0.025)
  const iw = w - bevel * 2
  const ih = h - bevel * 2
  const ir = Math.max(0.001, Math.min(r - bevel, iw / 2, ih / 2))
  const shape = new THREE.Shape()
  const x = -iw / 2
  const y = -ih / 2
  shape.moveTo(x + ir, y)
  shape.lineTo(x + iw - ir, y)
  shape.quadraticCurveTo(x + iw, y, x + iw, y + ir)
  shape.lineTo(x + iw, y + ih - ir)
  shape.quadraticCurveTo(x + iw, y + ih, x + iw - ir, y + ih)
  shape.lineTo(x + ir, y + ih)
  shape.quadraticCurveTo(x, y + ih, x, y + ih - ir)
  shape.lineTo(x, y + ir)
  shape.quadraticCurveTo(x, y, x + ir, y)
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.001, d - bevel * 2),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 6,
  })
  geometry.center()
  geometry.computeVertexNormals()
  slabCache.set(key, geometry)
  return geometry
}

/* ── Materials ──────────────────────────────────────────────────────── */

type MaterialKind =
  | 'glass'
  | 'body'
  | 'raised'
  | 'recess'
  | 'screen'
  | 'paper'
  | 'paperInk'
  | 'paperFaint'
  | 'line'
  | 'warm'
  | 'cool'
  | 'coolDeep'
  | 'warmDeep'

const materialCache = new Map<MaterialKind, THREE.Material>()

export function material(kind: MaterialKind): THREE.Material {
  const cached = materialCache.get(kind)
  if (cached) return cached
  let m: THREE.Material
  switch (kind) {
    case 'glass':
      m = new THREE.MeshPhysicalMaterial({
        color: C.glass,
        roughness: 0.34,
        metalness: 0.2,
        clearcoat: 1,
        clearcoatRoughness: 0.22,
        envMapIntensity: 1.1,
      })
      break
    case 'body':
      m = new THREE.MeshPhysicalMaterial({
        color: C.body,
        roughness: 0.28,
        metalness: 0.65,
        clearcoat: 0.6,
        clearcoatRoughness: 0.3,
        envMapIntensity: 1.3,
      })
      break
    case 'raised':
      m = new THREE.MeshStandardMaterial({ color: C.raised, roughness: 0.5, metalness: 0.15, envMapIntensity: 0.9 })
      break
    case 'recess':
      m = new THREE.MeshStandardMaterial({ color: C.recess, roughness: 0.7, metalness: 0.1, envMapIntensity: 0.6 })
      break
    case 'screen':
      m = new THREE.MeshPhysicalMaterial({
        color: C.screen,
        roughness: 0.15,
        metalness: 0.1,
        clearcoat: 1,
        clearcoatRoughness: 0.05,
        envMapIntensity: 0.8,
      })
      break
    case 'paper':
      m = new THREE.MeshStandardMaterial({ color: C.paper, roughness: 0.92, metalness: 0, envMapIntensity: 0.5 })
      break
    case 'paperInk':
      m = new THREE.MeshStandardMaterial({ color: C.paperInk, roughness: 0.85, metalness: 0, envMapIntensity: 0.4 })
      break
    case 'paperFaint':
      m = new THREE.MeshStandardMaterial({ color: C.paperFaint, roughness: 0.9, metalness: 0, envMapIntensity: 0.4 })
      break
    case 'line':
      m = new THREE.MeshStandardMaterial({ color: C.line, roughness: 0.6, emissive: C.line, emissiveIntensity: 0.12 })
      break
    case 'warm':
      m = new THREE.MeshStandardMaterial({ color: C.warm, roughness: 0.45, emissive: C.warm, emissiveIntensity: 0.45 })
      break
    case 'cool':
      m = new THREE.MeshStandardMaterial({ color: C.cool, roughness: 0.45, emissive: C.cool, emissiveIntensity: 0.3 })
      break
    case 'coolDeep':
      m = new THREE.MeshStandardMaterial({ color: C.coolDeep, roughness: 0.45, metalness: 0.15, envMapIntensity: 0.9 })
      break
    case 'warmDeep':
      m = new THREE.MeshStandardMaterial({ color: C.warmDeep, roughness: 0.45, metalness: 0.15, envMapIntensity: 0.9 })
      break
  }
  materialCache.set(kind, m)
  return m
}

type MeshProps = Omit<ThreeElements['mesh'], 'geometry' | 'material'>

/** A rounded slab. Children are placed on its front face. */
export function Slab({
  w,
  h,
  d = 0.06,
  r = 0.08,
  kind = 'glass',
  mat,
  children,
  ...props
}: MeshProps & { w: number; h: number; d?: number; r?: number; kind?: MaterialKind; mat?: THREE.Material; children?: ReactNode }) {
  const geometry = useMemo(() => slabGeometry(w, h, d, r), [w, h, d, r])
  return (
    <mesh geometry={geometry} material={mat ?? material(kind)} castShadow {...props}>
      {children && <group position-z={d / 2 + 0.003}>{children}</group>}
    </mesh>
  )
}

/** Thin bar used as a "line of text" placeholder. */
export function Bar({ w, h = 0.035, kind = 'line', ...props }: MeshProps & { w: number; h?: number; kind?: MaterialKind }) {
  return <Slab w={w} h={h} d={0.008} r={h / 2} kind={kind} {...props} />
}

export const FONT = '/fonts/Geist-Medium.ttf'
export const FONT_REGULAR = '/fonts/Geist-Regular.ttf'

export function Label({
  children,
  size = 0.12,
  color = C.ink,
  regular,
  anchorX = 'left',
  ...props
}: {
  children: string
  size?: number
  color?: string
  regular?: boolean
  anchorX?: 'left' | 'center' | 'right'
  position?: [number, number, number]
  maxWidth?: number
  letterSpacing?: number
}) {
  return (
    <Text
      font={regular ? FONT_REGULAR : FONT}
      fontSize={size}
      color={color}
      anchorX={anchorX}
      anchorY="middle"
      letterSpacing={-0.01}
      {...props}
    >
      {children}
    </Text>
  )
}

/* ── Studio: light, reflections, floor ─────────────────────────────── */

export function Studio({ shadowScale = 16 }: { shadowScale?: number }) {
  return (
    <>
      <fog attach="fog" args={[C.fog, 11, 24]} />
      <ambientLight intensity={0.35} />
      <directionalLight position={[-4, 7, 6]} intensity={1.5} color="#fff4e6" />
      <directionalLight position={[6, 3, -5]} intensity={1.1} color={C.cool} />
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={1.6} position={[0, 5, 6]} scale={[12, 2.5, 1]} />
        <Lightformer form="rect" intensity={0.9} color={C.cool} position={[-7, 2, 0]} rotation-y={Math.PI / 2} scale={[9, 3, 1]} />
        <Lightformer form="rect" intensity={0.6} color={C.warm} position={[7, 1.5, 2]} rotation-y={-Math.PI / 2} scale={[6, 2, 1]} />
        <Lightformer form="ring" intensity={1.2} position={[0, 7, -1]} rotation-x={Math.PI / 2} scale={4} />
      </Environment>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[60, 60]} />
        <meshStandardMaterial color={C.floor} roughness={0.8} metalness={0.15} />
      </mesh>
      <Grid
        position-y={0.002}
        args={[40, 40]}
        cellSize={0.5}
        cellThickness={0.6}
        cellColor="#1a1e25"
        sectionSize={2}
        sectionThickness={0.9}
        sectionColor="#252a33"
        fadeDistance={15}
        fadeStrength={1.6}
        infiniteGrid
      />
      <ContactShadows position-y={0.004} opacity={0.7} scale={shadowScale} blur={2.4} far={5} resolution={128} color="#000000" />
    </>
  )
}
