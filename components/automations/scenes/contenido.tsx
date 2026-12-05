'use client'

import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { Bar, C, Label, Slab, arc, backOut, easeIn, easeInOut, easeOut, seg, useTimeline } from '../kit'
import type { SceneDefinition } from './types'

/*
 * Loose notes on a desk — an idea, an audience, a tone, a clipping — and an empty
 * proof sheet on a stand. Editorial guides draw onto the sheet, each note flies
 * over and becomes its typeset element, body copy sets line by line, the guides
 * retract and a warm "Para revisión" tab rises for a person to take over.
 * World frame: y up, floor at 0, camera in front (+z).
 */

const PAGE_W = 1.9
const PAGE_H = 2.55
const PAGE_POS = new THREE.Vector3(1.5, 1.52, -0.35)
const PAGE_ROT = new THREE.Euler(-0.1, -0.3, 0, 'YXZ')
const PAGE_QUAT = new THREE.Quaternion().setFromEuler(PAGE_ROT)
const PAGE_MATRIX = new THREE.Matrix4().compose(PAGE_POS, PAGE_QUAT, new THREE.Vector3(1, 1, 1))
const FACE = 0.02

type Fragment = {
  key: string
  head?: string
  text?: string
  w: number
  h: number
  desk: [number, number, number]
  target: [number, number]
}

const FRAGMENTS: Fragment[] = [
  { key: 'idea', head: 'Idea', text: 'Lanzamiento de otoño', w: 1.08, h: 0.58, desk: [-2.40, 0.62, 0.26], target: [-0.3, 0.98] },
  { key: 'publico', head: 'Público', text: 'Pymes que venden online', w: 1.12, h: 0.56, desk: [-1.15, 0.98, -0.16], target: [-0.3, 0.76] },
  { key: 'imagen', w: 0.82, h: 0.56, desk: [-1.90, -0.42, -0.38], target: [0, 0.3] },
  { key: 'estructura', head: 'Estructura', text: 'Tres partes', w: 0.92, h: 0.54, desk: [-0.55, -0.08, 0.3], target: [-0.3, -0.45] },
  { key: 'tono', head: 'Tono', text: 'Cercano, claro', w: 0.86, h: 0.52, desk: [-2.95, -0.35, -0.12], target: [1.12, 0.98] },
  { key: 'cta', head: 'Cierre', text: 'Escribinos', w: 0.8, h: 0.48, desk: [-0.25, 1.12, -0.48], target: [0.48, -1.1] },
]

const FLY_START = 1.35
const FLY_GAP = 0.46
const FLIGHT = 0.82
const flyAt = (i: number) => FLY_START + i * FLY_GAP
const landAt = (i: number) => flyAt(i) + FLIGHT
const landOf = (key: string) => landAt(FRAGMENTS.findIndex((f) => f.key === key))

const GUIDES_IN = 0.85
const GUIDES_OUT = 5.7
const SECTION_Y = [-0.2, -0.52, -0.84]
const BODY_START = landOf('estructura') + 0.35
const BODY_STEP = 0.17
const REVIEW = 6.05

const pageWorld = (x: number, y: number, z: number, out = new THREE.Vector3()) => out.set(x, y, z).applyMatrix4(PAGE_MATRIX)

/* ── Desk notes ────────────────────────────────────────────────────── */

function Note({ index }: { index: number }) {
  const ref = useRef<THREE.Group>(null)
  const f = FRAGMENTS[index]
  const v = useMemo(() => {
    const flat = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, f.desk[2]))
    return {
      home: new THREE.Vector3(f.desk[0], 0.012 + index * 0.004, f.desk[1]),
      target: pageWorld(f.target[0], f.target[1], FACE + 0.06),
      flat,
      tmp: new THREE.Vector3(),
    }
  }, [f, index])
  const at = flyAt(index)

  useTimeline((t) => {
    const g = ref.current
    if (!g) return
    const drop = seg(t, 0.05 + index * 0.08, 0.55)
    const k = seg(t, at, FLIGHT)
    if (k >= 1) {
      g.visible = false
      return
    }
    g.visible = drop > 0.001
    const e = easeInOut(k)
    arc(v.tmp, v.home, v.target, e, 1.1, 0.35)
    if (k <= 0) v.tmp.y += 0.45 * (1 - easeOut(drop))
    g.position.copy(v.tmp)
    g.quaternion.slerpQuaternions(v.flat, PAGE_QUAT, easeInOut(seg(k, 0.1, 0.7)))
    if (k <= 0) g.rotateZ(0.3 * (1 - easeOut(drop)) * (index % 2 ? 1 : -1))
    const s = 1 - 0.45 * easeIn(seg(k, 0.55, 0.45))
    g.scale.setScalar(Math.max(0.0001, s))
  })

  const isImage = f.key === 'imagen'
  return (
    <group ref={ref} visible={false}>
      {isImage ? (
        <Slab w={f.w} h={f.h} d={0.012} r={0.03} kind="paper">
          <Picture w={f.w - 0.08} h={f.h - 0.08} />
        </Slab>
      ) : (
        <Slab w={f.w} h={f.h} d={0.012} r={0.03} kind="paper" receiveShadow>
          <Label position={[-f.w / 2 + 0.08, f.h / 2 - 0.12, 0]} size={0.055} color={C.paperFaint} regular>
            {f.head ?? ''}
          </Label>
          <Label position={[-f.w / 2 + 0.08, -0.02, 0]} size={0.075} color={C.paperInk} maxWidth={f.w - 0.16}>
            {f.text ?? ''}
          </Label>
          <Bar w={f.w * 0.35} h={0.018} kind="paperFaint" position={[-f.w / 2 + 0.08 + f.w * 0.175, -f.h / 2 + 0.1, 0]} />
        </Slab>
      )}
    </group>
  )
}

/** A small "photograph": horizon, hills and a warm sun, built from slabs. */
function Picture({ w, h }: { w: number; h: number }) {
  return (
    <group>
      <Slab w={w} h={h} d={0.004} r={0.02} kind="coolDeep" />
      <Slab w={w} h={h * 0.42} d={0.006} r={0.02} kind="recess" position={[0, -h * 0.29, 0]} />
      <Slab w={w * 0.55} h={h * 0.3} d={0.008} r={h * 0.15} kind="raised" position={[-w * 0.18, -h * 0.17, 0]} />
      <mesh position={[w * 0.26, h * 0.16, 0.006]}>
        <circleGeometry args={[h * 0.13, 32]} />
        <meshBasicMaterial color={C.warm} toneMapped={false} />
      </mesh>
    </group>
  )
}

/* ── Proof sheet ───────────────────────────────────────────────────── */

function Pop({
  at,
  children,
  position,
  axis = 'all',
}: {
  at: number
  children: React.ReactNode
  position: [number, number, number]
  axis?: 'all' | 'x'
}) {
  const ref = useRef<THREE.Group>(null)
  useTimeline((t) => {
    const g = ref.current
    if (!g) return
    const k = axis === 'x' ? easeOut(seg(t, at, 0.28)) : backOut(seg(t, at, 0.42))
    if (axis === 'x') g.scale.set(Math.max(0.0001, k), 1, 1)
    else g.scale.setScalar(Math.max(0.0001, k))
  })
  return (
    <group ref={ref} position={position} scale={0.0001}>
      {children}
    </group>
  )
}

function Guides() {
  const ref = useRef<THREE.Group>(null)
  const mat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: C.cool, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }),
    [],
  )
  const lines = useMemo(
    () => [
      ...[-0.8, 0.8, 0].map((x) => ({ x, y: 0, w: 0.006, h: PAGE_H - 0.2, delay: 0 })),
      ...[1.12, 0.62, -0.04, -1.0].map((y, i) => ({ x: 0, y, w: PAGE_W - 0.2, h: 0.006, delay: 0.1 + i * 0.07 })),
    ],
    [],
  )
  useTimeline((t) => {
    const g = ref.current
    if (!g) return
    mat.opacity = 0.55 * easeOut(seg(t, GUIDES_IN, 0.3)) * (1 - easeIn(seg(t, GUIDES_OUT, 0.5)))
    g.children.forEach((child, i) => {
      const l = lines[i]
      const k = easeOut(seg(t, GUIDES_IN + l.delay, 0.55))
      const out = easeIn(seg(t, GUIDES_OUT + l.delay * 0.5, 0.5))
      if (l.w > l.h) child.scale.set(Math.max(0.0001, k * (1 - out)), 1, 1)
      else child.scale.set(1, Math.max(0.0001, k * (1 - out)), 1)
    })
  })
  return (
    <group ref={ref} position-z={FACE + 0.003}>
      {lines.map((l, i) => (
        <mesh key={i} material={mat} position={[l.x, l.y, 0]}>
          <planeGeometry args={[l.w, l.h]} />
        </mesh>
      ))}
    </group>
  )
}

function Page() {
  const stand = useRef<THREE.Group>(null)
  const sheet = useRef<THREE.Group>(null)
  const review = useRef<THREE.Group>(null)
  const light = useRef<THREE.PointLight>(null)

  useTimeline((t) => {
    const k = easeOut(seg(t, 0.15, 0.9))
    if (sheet.current) {
      sheet.current.position.set(PAGE_POS.x + 0.25 * (1 - k), PAGE_POS.y - 0.3 * (1 - k), PAGE_POS.z)
      sheet.current.scale.setScalar(Math.max(0.0001, 0.92 + 0.08 * k))
    }
    if (stand.current) stand.current.position.y = -0.2 * (1 - k)
    const r = easeOut(seg(t, REVIEW, 0.6))
    if (review.current) {
      review.current.position.set(-0.42, PAGE_H / 2 - 0.12 + 0.3 * r, -0.03 + 0.06 * seg(t, REVIEW + 0.25, 0.2))
      review.current.visible = r > 0.001
    }
    if (light.current) light.current.intensity = 1.6 * easeOut(seg(t, REVIEW + 0.2, 0.8))
  })

  let bodyLine = 0
  const nextBody = () => BODY_START + bodyLine++ * BODY_STEP

  return (
    <>
      <group ref={stand}>
        <Slab w={2.3} h={0.8} d={0.16} r={0.12} kind="body" rotation={[-Math.PI / 2, 0, PAGE_ROT.y]} position={[PAGE_POS.x, 0.08, PAGE_POS.z + 0.05]} receiveShadow />
      </group>
      <group ref={sheet} position={PAGE_POS.toArray()} rotation={PAGE_ROT}>
        <Slab w={0.5} h={1.7} d={0.06} r={0.04} kind="body" position={[0, -0.25, -0.22]} rotation-x={-0.18} />
        <group ref={review} visible={false}>
          <Slab w={1.0} h={0.34} d={0.03} r={0.1} kind="warmDeep">
            <mesh position={[-0.37, 0.03, 0.02]}>
              <circleGeometry args={[0.055, 28]} />
              <meshBasicMaterial color={C.warm} toneMapped={false} />
            </mesh>
            <Label position={[-0.28, 0.03, 0]} size={0.085} color={C.warm}>
              Para revisión
            </Label>
          </Slab>
        </group>
        <Slab w={PAGE_W} h={PAGE_H} d={0.03} r={0.03} kind="paper" receiveShadow>
          <Guides />
          <group position-z={0.006}>
            <Label position={[-0.8, 1.16, 0]} size={0.045} color={C.paperFaint} regular>
              Borrador · v1
            </Label>

            <Pop at={landOf('idea')} position={[-0.8, 0.98, 0]}>
              <Label size={0.17} color={C.paperInk} letterSpacing={-0.03}>
                Otoño, sin vueltas
              </Label>
            </Pop>
            <Pop at={landOf('publico')} position={[-0.8, 0.76, 0]}>
              <Label size={0.068} color={C.paperInk} regular>
                Para pymes que venden online.
              </Label>
            </Pop>
            <Pop at={landOf('imagen')} position={[0, 0.3, 0]}>
              <Picture w={1.6} h={0.62} />
            </Pop>
            {SECTION_Y.map((y, i) => (
              <group key={y} position={[0, y, 0]}>
                <Pop at={landOf('estructura') + i * 0.12} position={[-0.8, 0.07, 0]}>
                  <Label size={0.062} color={C.paperInk}>
                    {['Qué cambia', 'Cómo empezar', 'Qué esperar'][i]}
                  </Label>
                </Pop>
                {[0.98, 0.72].map((w, j) => (
                  <Pop key={j} at={nextBody()} position={[-0.8, -0.05 - j * 0.085, 0]} axis="x">
                    <Bar w={1.6 * w} h={0.026} kind="paperFaint" position={[0.8 * w, 0, 0]} />
                  </Pop>
                ))}
              </group>
            ))}
            <Pop at={landOf('cta')} position={[0.5, -1.1, 0]}>
              <Slab w={0.6} h={0.16} d={0.012} r={0.08} kind="paperInk">
                <Label position={[0, 0, 0]} size={0.055} color={C.paper} anchorX="center">
                  Escribinos
                </Label>
              </Slab>
            </Pop>
          </group>
          <Pop at={landOf('tono')} position={[PAGE_W / 2 + 0.25, 0.98, -0.005]}>
            <Slab w={0.62} h={0.18} d={0.02} r={0.08} kind="coolDeep">
              <Label position={[-0.24, 0, 0]} size={0.055} color={C.cool}>
                Tono: cercano
              </Label>
            </Slab>
          </Pop>
        </Slab>
        <pointLight ref={light} color={C.warm} intensity={0} distance={3.2} decay={2} position={[-0.3, 0.6, 0.9]} />
      </group>
    </>
  )
}

function ContenidoScene() {
  return (
    <group>
      <directionalLight position={[-3, 6, 5]} intensity={0.35} color="#f4f1ea" />
      <Page />
      {FRAGMENTS.map((f, i) => (
        <Note key={f.key} index={i} />
      ))}
    </group>
  )
}

export const contenido: SceneDefinition = {
  Scene: ContenidoScene,
  duration: 7.0,
  camera: {
    from: [-0.4, 3.4, 9.2],
    to: [0.4, 2.85, 8.3],
    target: [0.4, 1.05, -0.1],
    aspect: 1.6,
  },
}
