'use client'

import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { Bar, C, Label, Slab, arc, backOut, easeInOut, easeOut, lerp, seg, useTimeline } from '../kit'
import type { SceneDefinition } from './types'

/*
 * A sorting line. Tickets slide out of a messy inbox tray onto a moving belt,
 * pass under an overhead reader whose light cone flashes the category colour,
 * and are diverted into three priority lanes — urgent closest to the viewer.
 * Ends with every ticket queued in its lane and the urgent ones assigned.
 * World frame: y up, floor at 0, camera in front (+z), line runs along +x.
 */

type Priority = 0 | 1 | 2
const PRIORITY = [
  { name: 'Urgente', color: C.warm, kind: 'warm', deep: 'warmDeep', z: 0.95 },
  { name: 'Normal', color: C.cool, kind: 'cool', deep: 'coolDeep', z: 0.12 },
  { name: 'Baja', color: C.line, kind: 'line', deep: 'raised', z: -0.71 },
] as const

const TICKETS: { title: string; ref: string; priority: Priority }[] = [
  { title: 'No puedo entrar', ref: '#2481', priority: 0 },
  { title: 'Consulta de envío', ref: '#2482', priority: 1 },
  { title: 'Cambio de dato', ref: '#2483', priority: 2 },
  { title: 'Pago rechazado', ref: '#2484', priority: 0 },
  { title: '¿Horario de atención?', ref: '#2485', priority: 2 },
  { title: 'Factura duplicada', ref: '#2486', priority: 1 },
]

/** Queue slot inside its lane, in arrival order. */
const SLOTS_X = [2.95, 1.92]
const slotOf = TICKETS.map((tk, i) => TICKETS.slice(0, i).filter((o) => o.priority === tk.priority).length)

const TICKET_W = 0.9
const TICKET_H = 0.48

const TRAY = new THREE.Vector3(-3.25, 0, 0.18)
const TRAY_FLOOR = 0.07
const BELT_X0 = -2.35
const BELT_X1 = -0.35
const BELT_TOP = 0.2
const READER_X = -1.25
const PLATFORM_TOP = 0.085
const LANE_ENTRY_X = 0.42

/** Ticket i leaves the tray at START[i]. */
const START = TICKETS.map((_, i) => 0.7 + i * 0.62)
const HOP = 0.45
const RIDE = 1.15
const DIVERT = 0.45
const SETTLE = 0.6
const BELT_SPEED = (BELT_X1 - BELT_X0) / RIDE
const BELT_ON = 0.9
const BELT_OFF = START[START.length - 1] + HOP + RIDE
const passAt = (i: number) => START[i] + HOP + ((READER_X - BELT_X0) / (BELT_X1 - BELT_X0)) * RIDE
const enterAt = (i: number) => START[i] + HOP + RIDE + DIVERT * 0.75
const ASSIGN = [6.55, 6.75]
const LANE_GLOW = 6.4

const trayPose = TICKETS.map((_, i) => ({
  x: TRAY.x + Math.sin(i * 2.3) * 0.09,
  y: TRAY_FLOOR + 0.035 + (TICKETS.length - 1 - i) * 0.052,
  z: TRAY.z + Math.cos(i * 1.7) * 0.1,
  yaw: Math.sin(i * 3.1 + 0.4) * 0.34,
  tilt: Math.sin(i * 1.9) * 0.05,
}))

/* ── Gradient for the light cone ───────────────────────────────────── */

function useConeTexture() {
  return useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 4
    canvas.height = 128
    const ctx = canvas.getContext('2d')!
    const g = ctx.createLinearGradient(0, 0, 0, 128)
    g.addColorStop(0, 'rgba(255,255,255,0.0)')
    g.addColorStop(0.15, 'rgba(255,255,255,0.75)')
    g.addColorStop(1, 'rgba(255,255,255,0.05)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 4, 128)
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    return texture
  }, [])
}

/** Colour and strength of whatever the reader is classifying right now. */
function readerState(t: number, out: THREE.Color, colors: THREE.Color[]) {
  let best = 0
  for (let i = 0; i < TICKETS.length; i++) {
    const d = Math.abs(t - passAt(i))
    const k = Math.max(0, 1 - d / 0.28)
    if (k > best) {
      best = k
      out.copy(colors[TICKETS[i].priority])
    }
  }
  return easeOut(best)
}

/* ── Structure ─────────────────────────────────────────────────────── */

function InboxTray() {
  return (
    <group position={TRAY.toArray()}>
      <Slab w={1.25} h={1.15} d={0.07} r={0.12} kind="body" rotation-x={-Math.PI / 2} position-y={0.035} receiveShadow />
      <Slab w={1.07} h={0.97} d={0.012} r={0.08} kind="recess" rotation-x={-Math.PI / 2} position-y={TRAY_FLOOR} receiveShadow />
      <group position={[-0.58, 0.072, 0.68]} rotation-x={-Math.PI / 2}>
        <Label size={0.08} color={C.muted} regular>
          Bandeja de entrada
        </Label>
      </group>
    </group>
  )
}

function Belt() {
  const slats = useRef<THREE.Group>(null)
  const COUNT = 14
  const SPACING = (BELT_X1 - BELT_X0 + 0.5) / COUNT
  const span = BELT_X1 - BELT_X0 + 0.5

  useTimeline((t) => {
    const g = slats.current
    if (!g) return
    const run = Math.min(Math.max(t, BELT_ON), BELT_OFF) - BELT_ON
    const coast = 0.3 * (1 - Math.pow(1 - seg(t, BELT_OFF, 0.6), 2))
    const offset = BELT_SPEED * (run + coast)
    g.children.forEach((child, k) => {
      const x = ((k * SPACING + offset) % span) - span / 2
      child.position.x = x
      const edge = Math.min(1, (span / 2 - Math.abs(x)) / 0.12)
      child.scale.set(1, Math.max(0.0001, edge), 1)
    })
  })

  const cx = (BELT_X0 + BELT_X1) / 2
  return (
    <group position-x={cx}>
      <Slab w={span + 0.2} h={0.86} d={0.16} r={0.08} kind="body" rotation-x={-Math.PI / 2} position-y={0.08} receiveShadow />
      <Slab w={span} h={0.66} d={0.01} r={0.04} kind="recess" rotation-x={-Math.PI / 2} position-y={0.165} />
      <group ref={slats} position-y={0.172}>
        {Array.from({ length: COUNT }, (_, k) => (
          <group key={k}>
            <Slab w={0.05} h={0.62} d={0.012} r={0.012} kind="raised" rotation-x={-Math.PI / 2} />
          </group>
        ))}
      </group>
      {[-0.4, 0.4].map((z) => (
        <Slab key={z} w={span + 0.15} h={0.05} d={0.07} r={0.02} kind="raised" position={[0, 0.2, z]} />
      ))}
    </group>
  )
}

function Reader() {
  const cone = useRef<THREE.Mesh>(null)
  const lens = useRef<THREE.MeshBasicMaterial>(null)
  const light = useRef<THREE.PointLight>(null)
  const texture = useConeTexture()
  const colors = useMemo(() => PRIORITY.map((p) => new THREE.Color(p.color)), [])
  const color = useMemo(() => new THREE.Color(C.cool), [])
  const idle = useMemo(() => new THREE.Color(C.coolDeep), [])
  const mat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: texture,
        color: C.cool,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    [texture],
  )

  useTimeline((t) => {
    const k = readerState(t, color, colors)
    const awake = easeOut(seg(t, 0.4, 0.6)) * (1 - seg(t, BELT_OFF + 0.4, 0.8))
    const on = Math.max(k, 0.12 * awake)
    mat.color.copy(color)
    mat.opacity = 0.6 * on
    if (lens.current) lens.current.color.copy(idle).lerp(color, Math.max(k, 0.35 * awake))
    if (light.current) {
      light.current.color.copy(color)
      light.current.intensity = 3.2 * k
    }
    if (cone.current) cone.current.scale.set(0.9 + 0.1 * k, 1, 0.9 + 0.1 * k)
  })

  const HEAD_Y = 1.32
  return (
    <group position={[READER_X, 0, 0]}>
      <Slab w={0.16} h={HEAD_Y + 0.05} d={0.16} r={0.05} kind="body" position={[0, HEAD_Y / 2, -0.62]} />
      <Slab w={0.16} h={0.14} d={0.66} r={0.05} kind="body" position={[0, HEAD_Y + 0.02, -0.3]} />
      <mesh position={[0, HEAD_Y, 0]} castShadow>
        <cylinderGeometry args={[0.26, 0.3, 0.16, 40]} />
        <meshPhysicalMaterial color={C.body} roughness={0.28} metalness={0.65} clearcoat={0.6} envMapIntensity={1.3} />
      </mesh>
      <mesh position={[0, HEAD_Y - 0.083, 0]} rotation-x={Math.PI / 2}>
        <circleGeometry args={[0.2, 40]} />
        <meshBasicMaterial ref={lens} color={C.coolDeep} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={cone} material={mat} position={[0, (HEAD_Y - 0.09 + BELT_TOP) / 2, 0]}>
        <coneGeometry args={[0.52, HEAD_Y - 0.09 - BELT_TOP, 48, 1, true]} />
      </mesh>
      <pointLight ref={light} intensity={0} distance={2.4} decay={2} position={[0, HEAD_Y - 0.35, 0.05]} />
    </group>
  )
}

function Lanes() {
  const glow = useRef<THREE.MeshBasicMaterial>(null)
  const pads = useRef<(THREE.MeshBasicMaterial | null)[]>([])
  const idle = useMemo(() => new THREE.Color(C.recess), [])
  const colors = useMemo(() => PRIORITY.map((p) => new THREE.Color(p.color)), [])

  useTimeline((t) => {
    if (glow.current) glow.current.opacity = 0.85 * easeOut(seg(t, LANE_GLOW, 0.6))
    PRIORITY.forEach((_, lane) => {
      const m = pads.current[lane]
      if (!m) return
      let k = 0
      TICKETS.forEach((tk, i) => {
        if (tk.priority !== lane) return
        const d = t - enterAt(i)
        if (d > -0.12) k = Math.max(k, Math.max(0, 1 - Math.abs(d) / 0.45))
      })
      const resting = lane === 0 ? 0.6 * easeOut(seg(t, LANE_GLOW, 0.6)) : 0
      m.color.copy(idle).lerp(colors[lane], Math.max(easeOut(k), resting))
    })
  })

  const LEN = 3.35
  const X0 = 0.05
  return (
    <group>
      <Slab
        w={LEN + 0.35}
        h={2.75}
        d={0.085}
        r={0.14}
        kind="body"
        rotation-x={-Math.PI / 2}
        position={[X0 + LEN / 2, 0.0425, 0.12]}
        receiveShadow
      />
      {PRIORITY.map((p, lane) => (
        <group key={p.name} position={[X0 + LEN / 2, PLATFORM_TOP, p.z]}>
          <Slab w={LEN} h={0.7} d={0.012} r={0.08} kind="recess" rotation-x={-Math.PI / 2} receiveShadow />
          <mesh position={[-LEN / 2 + 0.12, 0.008, 0]} rotation-x={-Math.PI / 2}>
            <planeGeometry args={[0.05, 0.5]} />
            <meshBasicMaterial
              ref={(m) => {
                pads.current[lane] = m
              }}
              color={C.recess}
              toneMapped={false}
            />
          </mesh>
          <group position={[-LEN / 2 + 0.26, 0.008, 0]} rotation-x={-Math.PI / 2}>
            <Label size={0.11} color={lane === 0 ? C.warm : lane === 1 ? C.cool : C.muted} regular={lane !== 0}>
              {p.name}
            </Label>
          </group>
        </group>
      ))}
      <mesh position={[X0 + LEN / 2, PLATFORM_TOP + 0.009, PRIORITY[0].z + 0.36]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[LEN - 0.1, 0.014]} />
        <meshBasicMaterial ref={glow} color={C.warm} transparent opacity={0} toneMapped={false} depthWrite={false} />
      </mesh>
      {/* Hand-off ramp between the belt and the lanes. */}
      <Slab w={0.42} h={2.4} d={0.05} r={0.06} kind="recess" rotation-x={-Math.PI / 2} position={[-0.2, 0.15, 0.12]} />
    </group>
  )
}

/* ── Tickets ───────────────────────────────────────────────────────── */

function Ticket({ index }: { index: number }) {
  const ref = useRef<THREE.Group>(null)
  const stripe = useRef<THREE.Group>(null)
  const tag = useRef<THREE.Group>(null)
  const badge = useRef<THREE.Group>(null)
  const refText = useRef<THREE.Group>(null)
  const tk = TICKETS[index]
  const p = PRIORITY[tk.priority]
  const pose = trayPose[index]
  const s = START[index]
  const assignAt = tk.priority === 0 ? ASSIGN[slotOf[index]] : null
  const v = useMemo(
    () => ({
      tray: new THREE.Vector3(pose.x, pose.y, pose.z),
      belt0: new THREE.Vector3(BELT_X0, BELT_TOP + 0.03, 0),
      belt1: new THREE.Vector3(BELT_X1, BELT_TOP + 0.03, 0),
      entry: new THREE.Vector3(LANE_ENTRY_X + 0.35, PLATFORM_TOP + 0.035, p.z),
      slot: new THREE.Vector3(SLOTS_X[slotOf[index]], PLATFORM_TOP + 0.035, p.z),
      tmp: new THREE.Vector3(),
    }),
    [pose, p, index],
  )

  useTimeline((t) => {
    const g = ref.current
    if (!g) return
    const appear = easeOut(seg(t, 0.05 + index * 0.05, 0.5))
    const hop = easeInOut(seg(t, s, HOP))
    const ride = seg(t, s + HOP, RIDE)
    const divert = seg(t, s + HOP + RIDE, DIVERT)
    const settle = seg(t, s + HOP + RIDE + DIVERT, SETTLE)
    let yaw = 0
    let tilt = 0
    if (settle > 0) {
      const e = easeOut(settle)
      v.tmp.lerpVectors(v.entry, v.slot, e)
      v.tmp.y += 0.025 * Math.sin(Math.PI * seg(settle, 0.75, 0.25))
    } else if (divert > 0) {
      const ex = divert
      const ez = easeInOut(divert)
      v.tmp.set(lerp(v.belt1.x, v.entry.x, ex), lerp(v.belt1.y, v.entry.y, ez), lerp(0, v.entry.z, ez))
      v.tmp.y += 0.06 * Math.sin(Math.PI * divert)
      yaw = -Math.sign(p.z) * 0.32 * Math.sin(Math.PI * divert) * Math.min(1, Math.abs(p.z) * 1.4)
    } else if (ride > 0) {
      v.tmp.lerpVectors(v.belt0, v.belt1, ride)
    } else {
      arc(v.tmp, v.tray, v.belt0, hop, 0.38, 0)
      v.tmp.y += 0.3 * (1 - appear)
      yaw = lerp(pose.yaw, 0, hop)
      tilt = lerp(pose.tilt, 0, hop) + 0.1 * Math.sin(Math.PI * hop)
    }
    g.position.copy(v.tmp)
    g.rotation.set(0, yaw, tilt)
    g.visible = appear > 0.001

    const classified = easeOut(seg(t, passAt(index) - 0.04, 0.3))
    if (stripe.current) stripe.current.scale.set(1, Math.max(0.0001, classified), 1)
    if (tag.current) tag.current.scale.setScalar(Math.max(0.0001, backOut(seg(t, passAt(index) + 0.05, 0.4))))
    if (assignAt !== null) {
      const a = seg(t, assignAt, 0.45)
      if (badge.current) badge.current.scale.setScalar(Math.max(0.0001, backOut(a)))
      if (refText.current) refText.current.scale.setScalar(Math.max(0.0001, 1 - easeOut(Math.min(1, a * 2))))
    }
  })

  return (
    <group ref={ref} visible={false}>
      <group rotation-x={-Math.PI / 2}>
        <Slab w={TICKET_W} h={TICKET_H} d={0.05} r={0.09} kind="raised">
          <group ref={stripe} position={[-TICKET_W / 2 + 0.06, 0, 0]} scale-y={0.0001}>
            <Bar w={0.032} h={0.34} kind={p.kind} />
          </group>
          <Label position={[-0.32, 0.08, 0]} size={0.066} maxWidth={0.78}>
            {tk.title}
          </Label>
          <group ref={refText}>
            <Label position={[-0.32, -0.1, 0]} size={0.046} color={C.muted} regular>
              {tk.ref}
            </Label>
          </group>
          <group ref={tag} position={[0.27, -0.1, 0.004]} scale={0.0001}>
            <Slab w={0.28} h={0.1} d={0.014} r={0.05} kind={p.deep}>
              <Label position={[0, 0, 0]} size={0.045} color={p.color} anchorX="center">
                {p.name}
              </Label>
            </Slab>
          </group>
          {assignAt !== null && (
            <group ref={badge} position={[-0.16, -0.1, 0.012]} scale={0.0001}>
              <Slab w={0.5} h={0.15} d={0.03} r={0.075} kind="warmDeep">
                <mesh position={[-0.17, 0, 0.018]}>
                  <circleGeometry args={[0.045, 24]} />
                  <meshBasicMaterial color={C.warm} toneMapped={false} />
                </mesh>
                <Label position={[-0.1, 0, 0.004]} size={0.055} color={C.warm}>
                  Asignado
                </Label>
              </Slab>
            </group>
          )}
        </Slab>
      </group>
    </group>
  )
}

function TicketsScene() {
  return (
    <group>
      <directionalLight position={[1.5, 7, 3]} intensity={0.9} color="#f4f1ea" />
      <InboxTray />
      <Belt />
      <Reader />
      <Lanes />
      {TICKETS.map((tk, i) => (
        <Ticket key={tk.ref} index={i} />
      ))}
    </group>
  )
}

export const tickets: SceneDefinition = {
  Scene: TicketsScene,
  duration: 7.3,
  camera: {
    from: [0.55, 8.1, 7.6],
    to: [0.05, 7.45, 6.95],
    target: [-0.1, 0.1, 0.2],
    aspect: 1.6,
  },
}
