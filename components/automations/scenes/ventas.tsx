'use client'

import { useMemo, useRef } from 'react'
import { Line } from '@react-three/drei'
import * as THREE from 'three'
import { Bar, C, Label, Slab, arc, backOut, easeIn, easeInOut, easeOut, seg, useTimeline } from '../kit'
import type { SceneDefinition } from './types'

const PHONE = new THREE.Vector3(0, 1.5, 0)
const BOARD = new THREE.Vector3(2.75, 1.38, -0.15)
const BOARD_YAW = -0.34

const CHIPS = [
  { title: 'Nueva consulta', sub: '¿Cuánto cuesta?', pos: [-2.6, 2.15, 0.25], rot: [0.04, 0.3, -0.05] },
  { title: 'Otro mensaje', sub: 'Quiero saber más', pos: [-2.8, 1.38, 0.55], rot: [0.02, 0.24, 0.04] },
  { title: 'Seguimiento', sub: '¿Están disponibles?', pos: [-2.5, 0.6, 0.38], rot: [-0.03, 0.32, -0.02] },
] as const

/** Message i lands at ARRIVE[i]; its automatic reply follows REPLY_DELAY later. */
const ARRIVE = [1.9, 2.55, 3.2]
const FLIGHT = 0.85
const REPLY_DELAY = 0.4
const BUBBLE_Y = [0.66, 0.36, 0.06, -0.24, -0.54, -0.84]

const ROWS = ['Contacto nuevo', 'Consulta recibida', 'Seguimiento']
const ROW_Y = [0.42, 0.02, -0.38, -0.78]
const SEND = [4.35, 4.8, 5.25]
const SEND_FLIGHT = 0.7
const READY = 6.2

function MessageChip({ index }: { index: number }) {
  const ref = useRef<THREE.Group>(null)
  const chip = CHIPS[index]
  const start = useMemo(() => new THREE.Vector3(...chip.pos), [chip])
  const target = useMemo(() => PHONE.clone().add(new THREE.Vector3(-0.17, BUBBLE_Y[index * 2], 0.1)), [index])
  const tmp = useMemo(() => new THREE.Vector3(), [])

  useTimeline((t) => {
    const g = ref.current
    if (!g) return
    const appear = backOut(seg(t, 0.15 + index * 0.18, 0.6))
    const k = seg(t, ARRIVE[index] - FLIGHT, FLIGHT)
    const fly = easeInOut(k)
    const bob = Math.sin(t * 1.4 + index * 1.7) * 0.035 * (1 - fly)
    arc(tmp, start, target, fly, 0.35, 0.5)
    g.position.set(tmp.x, tmp.y + bob, tmp.z)
    g.rotation.set(chip.rot[0] * (1 - fly), chip.rot[1] * (1 - fly), chip.rot[2] * (1 - fly) + Math.sin(t * 0.9 + index) * 0.02 * (1 - fly))
    const shrink = 1 - 0.62 * easeIn(clampK(fly))
    const vanish = 1 - easeIn(seg(k, 0.82, 0.18))
    g.scale.setScalar(Math.max(0.0001, appear * shrink * vanish))
  })

  return (
    <group ref={ref} scale={0.0001}>
      <Slab w={1.75} h={0.64} d={0.07} r={0.12} kind="glass">
        <Slab w={0.34} h={0.34} d={0.03} r={0.09} kind="raised" position={[-0.6, 0, 0]}>
          {[-0.07, 0, 0.07].map((x) => (
            <mesh key={x} position={[x, 0, 0]}>
              <sphereGeometry args={[0.018, 10, 8]} />
              <meshStandardMaterial color={C.ink} emissive={C.ink} emissiveIntensity={0.3} />
            </mesh>
          ))}
        </Slab>
        <Label position={[-0.34, 0.09, 0]} size={0.135}>
          {chip.title}
        </Label>
        <Label position={[-0.34, -0.11, 0]} size={0.1} color={C.muted} regular>
          {chip.sub}
        </Label>
      </Slab>
    </group>
  )
}

const clampK = (x: number) => Math.min(1, Math.max(0, x))

function Bubble({ index }: { index: number }) {
  const ref = useRef<THREE.Group>(null)
  const incoming = index % 2 === 0
  const message = Math.floor(index / 2)
  const at = ARRIVE[message] - (incoming ? FLIGHT * 0.12 : -REPLY_DELAY)

  useTimeline((t) => {
    const g = ref.current
    if (!g) return
    const k = backOut(seg(t, at, 0.4))
    g.scale.setScalar(Math.max(0.0001, k))
  })

  return (
    <group ref={ref} position={[incoming ? -0.17 : 0.17, BUBBLE_Y[index], 0.004]} scale={0.0001}>
      <Slab w={0.7} h={0.21} d={0.02} r={0.08} kind={incoming ? 'raised' : 'coolDeep'}>
        <Bar w={incoming ? 0.42 : 0.36} position={[incoming ? -0.06 : 0.07, 0.025, 0]} kind={incoming ? 'line' : 'cool'} />
        <Bar w={incoming ? 0.26 : 0.22} h={0.028} position={[incoming ? -0.14 : 0.14, -0.04, 0]} kind="recess" />
      </Slab>
    </group>
  )
}

function Phone() {
  const ref = useRef<THREE.Group>(null)

  useTimeline((t) => {
    const g = ref.current
    if (!g) return
    const intro = easeOut(seg(t, 0, 1.1))
    const turn = easeInOut(seg(t, 3.9, 1.2))
    g.position.set(PHONE.x, PHONE.y - 0.25 * (1 - intro), PHONE.z)
    g.rotation.set(0.02, -0.18 * (1 - intro) + 0.12 * turn - 0.04, 0)
  })

  return (
    <group ref={ref} position={PHONE.toArray()}>
      <Slab w={1.34} h={2.68} d={0.13} r={0.2} kind="body">
        <Slab w={1.2} h={2.52} d={0.012} r={0.14} kind="screen">
          <Slab w={0.34} h={0.07} d={0.01} r={0.035} kind="recess" position={[0, 1.14, 0]} />
          <Label position={[-0.47, 0.98, 0.004]} size={0.13}>
            Mensajes
          </Label>
          <Bar w={1.0} h={0.006} kind="raised" position={[0, 0.86, 0]} />
          {BUBBLE_Y.map((_, i) => (
            <Bubble key={i} index={i} />
          ))}
          <Bar w={0.4} h={0.022} kind="line" position={[0, -1.15, 0]} />
        </Slab>
      </Slab>
    </group>
  )
}

function BoardRow({ index }: { index: number }) {
  const ref = useRef<THREE.Group>(null)
  const ready = index === 3
  const at = ready ? READY : SEND[index] + SEND_FLIGHT * 0.9

  useTimeline((t) => {
    const g = ref.current
    if (!g) return
    const k = backOut(seg(t, at, 0.45))
    g.scale.set(Math.max(0.0001, 0.6 + 0.4 * k), Math.max(0.0001, k), 1)
  })

  return (
    <group position={[0, ROW_Y[index], 0]}>
      <Slab w={1.62} h={0.31} d={0.012} r={0.08} kind="recess" />
      <group ref={ref} scale={0.0001} position-z={0.02}>
        <Slab w={1.62} h={0.31} d={0.03} r={0.08} kind={ready ? 'warmDeep' : 'raised'}>
          <Label position={[-0.66, 0, 0]} size={0.105} color={ready ? C.warm : C.ink}>
            {ready ? 'Listo para revisar' : ROWS[index]}
          </Label>
          <mesh position={[0.66, 0, 0.01]}>
            <sphereGeometry args={[0.038, 14, 10]} />
            <meshStandardMaterial
              color={ready ? C.warm : C.cool}
              emissive={ready ? C.warm : C.cool}
              emissiveIntensity={ready ? 0.9 : 0.4}
            />
          </mesh>
        </Slab>
      </group>
    </group>
  )
}

function Board({ boardRef }: { boardRef: React.RefObject<THREE.Group | null> }) {
  useTimeline((t) => {
    const g = boardRef.current
    if (!g) return
    const intro = easeOut(seg(t, 0.3, 1.2))
    g.position.set(BOARD.x + 0.3 * (1 - intro), BOARD.y, BOARD.z)
    g.rotation.set(0, BOARD_YAW - 0.15 * (1 - intro), 0)
    g.scale.setScalar(Math.max(0.0001, 0.85 + 0.15 * intro))
  })

  return (
    <group ref={boardRef} position={BOARD.toArray()} rotation-y={BOARD_YAW}>
      <Slab w={1.95} h={2.2} d={0.09} r={0.12} kind="glass">
        <Label position={[-0.8, 0.86, 0]} size={0.145}>
          Oportunidades
        </Label>
        <Bar w={1.62} h={0.006} kind="raised" position={[0, 0.7, 0]} />
        {ROW_Y.map((_, i) => (
          <BoardRow key={i} index={i} />
        ))}
      </Slab>
    </group>
  )
}

function Lead({ index, boardRef }: { index: number; boardRef: React.RefObject<THREE.Group | null> }) {
  const ref = useRef<THREE.Group>(null)
  const from = useMemo(() => PHONE.clone().add(new THREE.Vector3(0.55, BUBBLE_Y[index * 2 + 1], 0.12)), [index])
  const to = useMemo(() => new THREE.Vector3(), [])
  const tmp = useMemo(() => new THREE.Vector3(), [])

  useTimeline((t) => {
    const g = ref.current
    const board = boardRef.current
    if (!g || !board) return
    const k = seg(t, SEND[index], SEND_FLIGHT)
    if (k <= 0 || k >= 1) {
      g.visible = false
      return
    }
    g.visible = true
    board.updateMatrixWorld()
    board.localToWorld(to.set(0, ROW_Y[index], 0.08))
    const e = easeInOut(k)
    arc(tmp, from, to, e, 0.3, 0.25)
    g.position.copy(tmp)
    g.rotation.y = BOARD_YAW * e
    const s = Math.sin(Math.PI * Math.min(1, k * 1.15))
    g.scale.set(0.35 + 0.65 * e, Math.max(0.0001, 0.6 + 0.4 * s), 1)
  })

  return (
    <group ref={ref} visible={false}>
      <Slab w={0.9} h={0.24} d={0.03} r={0.08} kind="coolDeep">
        <Bar w={0.5} kind="cool" />
      </Slab>
    </group>
  )
}

function Connector() {
  const ref = useRef<THREE.Group>(null)
  const points = useMemo(
    () => [
      [0.78, 1.55, 0.1],
      [1.35, 1.62, 0.05],
      [1.82, 1.5, 0],
    ] as [number, number, number][],
    [],
  )
  useTimeline((t) => {
    const g = ref.current
    if (!g) return
    g.scale.x = Math.max(0.0001, easeOut(seg(t, 3.9, 0.6)))
  })
  return (
    <group ref={ref} position={[0.78, 0, 0]} scale-x={0.0001}>
      <group position={[-0.78, 0, 0]}>
        <Line points={points} color={C.muted} lineWidth={1} dashed dashSize={0.06} gapSize={0.07} transparent opacity={0.6} />
      </group>
    </group>
  )
}

function VentasScene() {
  const boardRef = useRef<THREE.Group>(null)
  return (
    <group position-y={0.02}>
      {CHIPS.map((_, i) => (
        <MessageChip key={i} index={i} />
      ))}
      <Phone />
      <Connector />
      <Board boardRef={boardRef} />
      {ROWS.map((_, i) => (
        <Lead key={i} index={i} boardRef={boardRef} />
      ))}
    </group>
  )
}

export const ventas: SceneDefinition = {
  Scene: VentasScene,
  duration: 7,
  camera: {
    from: [1.2, 2.5, 10.6],
    to: [0.25, 2.05, 9.1],
    target: [0.05, 1.32, 0],
    aspect: 1.6,
  },
}
