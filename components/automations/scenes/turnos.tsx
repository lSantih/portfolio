'use client'

import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { Bar, C, Label, Slab, backOut, easeIn, easeInOut, easeOut, lerp, seg, useTimeline } from '../kit'
import type { SceneDefinition } from './types'

/*
 * A week laid flat like a desk planner, seen from above. Requests hover over it,
 * a cool availability band sweeps the days, and each request settles into a free
 * slot. A reschedule lifts an existing booking and slides it to a new day.
 * Everything below lives in the board's frame: x across, y toward the back, z up.
 */

const DAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie']
const TIMES = ['09:00', '10:00', '11:30', '15:30']
const colX = (i: number) => -1.9 + i * 1.1
const rowY = (j: number) => 0.85 - j * 0.7
const SURFACE = 0.143
const CELL_W = 1.0
const CELL_H = 0.6

const BUSY: [number, number][] = [
  [1, 0],
  [3, 2],
  [0, 3],
]

const REQUESTS = [
  { text: 'Pedido de turno', pos: [-2.15, 1.15, 1.35], tilt: [0.7, 0.1, 0.07], cell: [0, 1], land: 2.05 },
  { text: '¿Hay lugar el martes?', pos: [0.35, 1.45, 1.6], tilt: [0.82, -0.06, -0.05], cell: [1, 3], land: 3.25 },
  { text: 'Reprogramar', pos: [2.45, 1.1, 1.3], tilt: [0.74, -0.12, 0.08], cell: [2, 2], land: 4.3 },
] as const
const FLIGHT = 0.8

/** Reschedule: the Mié booking lifts, slides to Jue 09:00 and settles. */
const MOVE = { from: [2, 2] as const, to: [3, 0] as const, lift: 4.38, slide: 4.62, drop: 5.12 }
const CONFIRM = [5.5, 5.7, 5.9]
const SUMMARY = 6.15

/** Availability band: [time, column] keyframes. */
const SWEEP: [number, number][] = [
  [1.1, 3.4],
  [1.85, 0],
  [2.55, 0],
  [3.05, 1],
  [3.75, 1],
  [4.2, 2],
  [4.6, 2],
  [5.1, 3],
]

function sweepColumn(t: number) {
  if (t <= SWEEP[0][0]) return SWEEP[0][1]
  for (let i = 0; i < SWEEP.length - 1; i++) {
    const [ta, ca] = SWEEP[i]
    const [tb, cb] = SWEEP[i + 1]
    if (t < tb) return lerp(ca, cb, easeInOut((t - ta) / (tb - ta)))
  }
  return SWEEP[SWEEP.length - 1][1]
}

function Board() {
  return (
    <>
      <Slab w={6.5} h={3.95} d={0.14} r={0.16} kind="body" position-z={0.07} receiveShadow />
      <group position-z={SURFACE}>
        <Label position={[-3.0, 1.5, 0]} size={0.12} color={C.muted}>
          Agenda
        </Label>
        {DAYS.map((day, i) => (
          <Label key={day} position={[colX(i), 1.5, 0]} size={0.15} anchorX="center">
            {day}
          </Label>
        ))}
        <Bar w={6.0} h={0.008} kind="raised" position={[0.05, 1.27, 0]} />
        {TIMES.map((time, j) => (
          <Label key={time} position={[-3.0, rowY(j), 0]} size={0.11} color={C.muted} regular>
            {time}
          </Label>
        ))}
        {DAYS.map((_, i) =>
          TIMES.map((__, j) => (
            <Slab key={`${i}-${j}`} w={CELL_W} h={CELL_H} d={0.012} r={0.07} kind="recess" position={[colX(i), rowY(j), 0]} />
          )),
        )}
        {BUSY.map(([i, j]) => (
          <Slab key={`busy-${i}-${j}`} w={0.96} h={0.56} d={0.035} r={0.07} kind="raised" position={[colX(i), rowY(j), 0.02]}>
            <Bar w={0.5} h={0.03} kind="recess" position={[-0.17, 0.08, 0]} />
            <Bar w={0.3} h={0.026} kind="recess" position={[-0.27, -0.06, 0]} />
          </Slab>
        ))}
      </group>
    </>
  )
}

function AvailabilityBand() {
  const ref = useRef<THREE.Mesh>(null)
  const mat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: C.cool, transparent: true, opacity: 0, depthWrite: false }),
    [],
  )
  useTimeline((t) => {
    const m = ref.current
    if (!m) return
    m.position.x = colX(sweepColumn(t))
    mat.opacity = 0.1 * easeOut(seg(t, 1.1, 0.4)) * (1 - seg(t, 5.2, 0.5))
    m.visible = mat.opacity > 0.001
  })
  return (
    <mesh ref={ref} material={mat} position={[0, -0.2, SURFACE + 0.015]} visible={false}>
      <planeGeometry args={[1.06, 2.95]} />
    </mesh>
  )
}

function Ripple({ cell, at }: { cell: readonly [number, number]; at: number }) {
  const ref = useRef<THREE.Mesh>(null)
  const mat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: C.cool, transparent: true, opacity: 0, depthWrite: false }),
    [],
  )
  useTimeline((t) => {
    const m = ref.current
    if (!m) return
    const k = seg(t, at, 0.7)
    m.visible = k > 0 && k < 1
    m.scale.setScalar(0.35 + 1.1 * easeOut(k))
    mat.opacity = 0.55 * (1 - k)
  })
  return (
    <mesh ref={ref} material={mat} position={[colX(cell[0]), rowY(cell[1]), SURFACE + 0.02]} visible={false}>
      <ringGeometry args={[0.46, 0.5, 48]} />
    </mesh>
  )
}

function Request({ index }: { index: number }) {
  const ref = useRef<THREE.Group>(null)
  const req = REQUESTS[index]
  const start = useMemo(() => new THREE.Vector3(...req.pos), [req])
  const end = useMemo(() => new THREE.Vector3(colX(req.cell[0]), rowY(req.cell[1]), SURFACE + 0.09), [req])

  useTimeline((t) => {
    const g = ref.current
    if (!g) return
    const appear = backOut(seg(t, 0.25 + index * 0.22, 0.6))
    const k = seg(t, req.land - FLIGHT, FLIGHT)
    const e = easeInOut(k)
    const idle = 1 - e
    g.position.lerpVectors(start, end, e)
    g.position.z += Math.sin(Math.PI * e) * 0.35 + Math.sin(t * 1.3 + index * 2.1) * 0.04 * idle
    g.rotation.set(req.tilt[0] * idle, req.tilt[1] * idle, req.tilt[2] * idle + Math.sin(t * 0.8 + index) * 0.02 * idle)
    const fit = lerp(1, 0.58, easeIn(k))
    const gone = k >= 1 ? 0 : 1
    g.scale.setScalar(Math.max(0.0001, appear * fit * gone))
  })

  return (
    <group ref={ref} scale={0.0001}>
      <Slab w={1.75} h={0.5} d={0.07} r={0.12} kind="glass">
        <Slab w={0.3} h={0.3} d={0.03} r={0.07} kind="raised" position={[-0.65, 0, 0]}>
          <Bar w={0.18} h={0.028} kind="line" position={[0, 0.05, 0]} />
          <Bar w={0.18} h={0.028} kind="recess" position={[0, -0.04, 0]} />
        </Slab>
        <Label position={[-0.42, 0, 0]} size={0.12} maxWidth={1.2}>
          {req.text}
        </Label>
      </Slab>
    </group>
  )
}

function BlockFace({ label, warm }: { label: string; warm?: boolean }) {
  return (
    <Slab w={0.96} h={0.56} d={0.05} r={0.08} kind={warm ? 'warmDeep' : 'coolDeep'}>
      <Label position={[-0.38, 0.09, 0]} size={0.14} color={warm ? C.warm : C.ink}>
        {label}
      </Label>
      {warm ? (
        <Label position={[-0.38, -0.12, 0]} size={0.085} color={C.warm} regular>
          Confirmado
        </Label>
      ) : (
        <Bar w={0.36} h={0.03} kind="cool" position={[-0.2, -0.12, 0]} />
      )}
    </Slab>
  )
}

/** A booking that pops into its cell, optionally moves, and finally turns warm. */
function Booking({
  cell,
  label,
  popAt,
  confirmAt,
  move,
}: {
  cell: readonly [number, number]
  label: string
  popAt: number
  confirmAt: number
  move?: { to: readonly [number, number]; label: string }
}) {
  const ref = useRef<THREE.Group>(null)
  const warmRef = useRef<THREE.Group>(null)
  const oldLabel = useRef<THREE.Group>(null)
  const newLabel = useRef<THREE.Group>(null)

  useTimeline((t) => {
    const g = ref.current
    if (!g) return
    const pop = backOut(seg(t, popAt, 0.45))
    let x = colX(cell[0])
    let y = rowY(cell[1])
    let z = SURFACE + 0.03
    if (move) {
      const lift = easeOut(seg(t, MOVE.lift, 0.24))
      const slide = easeInOut(seg(t, MOVE.slide, MOVE.drop - MOVE.slide))
      const drop = easeIn(seg(t, MOVE.drop, 0.22))
      x = lerp(colX(cell[0]), colX(move.to[0]), slide)
      y = lerp(rowY(cell[1]), rowY(move.to[1]), slide)
      z += 0.38 * lift * (1 - drop)
      g.rotation.set(-0.12 * lift * (1 - drop), 0, 0.05 * Math.sin(Math.PI * slide))
      const swap = seg(t, MOVE.slide + 0.12, 0.3)
      if (oldLabel.current) oldLabel.current.scale.y = Math.max(0.0001, 1 - easeIn(Math.min(1, swap * 2)))
      if (newLabel.current) newLabel.current.scale.y = Math.max(0.0001, easeOut(Math.max(0, swap * 2 - 1)))
    }
    g.position.set(x, y, z)
    g.scale.set(Math.max(0.0001, 0.7 + 0.3 * pop), Math.max(0.0001, pop), Math.max(0.0001, pop))
    const w = warmRef.current
    if (w) {
      const k = backOut(seg(t, confirmAt, 0.45))
      w.scale.set(Math.max(0.0001, k), Math.max(0.0001, k), 1)
    }
  })

  return (
    <group ref={ref} scale={0.0001}>
      {move ? (
        <>
          <group ref={oldLabel}>
            <BlockFace label={label} />
          </group>
          <group ref={newLabel} scale-y={0.0001}>
            <BlockFace label={move.label} />
          </group>
        </>
      ) : (
        <BlockFace label={label} />
      )}
      <group ref={warmRef} position-z={0.012} scale={0.0001}>
        <BlockFace label={move ? move.label : label} warm />
      </group>
    </group>
  )
}

function Summary() {
  const ref = useRef<THREE.Group>(null)
  useTimeline((t) => {
    const g = ref.current
    if (!g) return
    const k = backOut(seg(t, SUMMARY, 0.6))
    g.scale.setScalar(Math.max(0.0001, k))
    g.rotation.x = 1.0 - 0.15 * (1 - easeOut(seg(t, SUMMARY, 0.9)))
  })
  return (
    <group position={[colX(4) + 0.2, -1.0, SURFACE]}>
      <group ref={ref} rotation-x={1.0} scale={0.0001}>
        <Slab w={1.4} h={0.62} d={0.07} r={0.14} kind="glass" position-y={0.34}>
          <mesh position={[-0.47, 0.08, 0.01]}>
            <sphereGeometry args={[0.05, 16, 12]} />
            <meshStandardMaterial color={C.warm} emissive={C.warm} emissiveIntensity={0.9} />
          </mesh>
          <Label position={[-0.35, 0.08, 0]} size={0.15} color={C.warm}>
            Confirmado
          </Label>
          <Label position={[-0.53, -0.13, 0]} size={0.09} color={C.muted} regular>
            3 turnos coordinados
          </Label>
        </Slab>
      </group>
    </group>
  )
}

function TurnosScene() {
  return (
    <group rotation-x={-Math.PI / 2}>
      <Board />
      <AvailabilityBand />
      {REQUESTS.map((_, i) => (
        <Request key={i} index={i} />
      ))}
      <Booking cell={[0, 1]} label="Lun 10:00" popAt={REQUESTS[0].land - 0.02} confirmAt={CONFIRM[0]} />
      <Booking cell={[1, 3]} label="Mar 15:30" popAt={REQUESTS[1].land - 0.02} confirmAt={CONFIRM[1]} />
      <Booking cell={MOVE.from} label="Mié 11:30" popAt={0.7} confirmAt={CONFIRM[2]} move={{ to: MOVE.to, label: 'Jue 09:00' }} />
      <Ripple cell={REQUESTS[0].cell} at={REQUESTS[0].land} />
      <Ripple cell={REQUESTS[1].cell} at={REQUESTS[1].land} />
      <Ripple cell={REQUESTS[2].cell} at={REQUESTS[2].land} />
      <Ripple cell={MOVE.to} at={MOVE.drop + 0.2} />
      <Summary />
    </group>
  )
}

export const turnos: SceneDefinition = {
  Scene: TurnosScene,
  duration: 7.2,
  camera: {
    from: [1.0, 7.9, 7.6],
    to: [0.35, 7.2, 7.0],
    target: [0.25, 0.2, 0.2],
    aspect: 1.6,
  },
}
