'use client'

import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { Bar, C, Label, Slab, arc, backOut, easeIn, easeInOut, easeOut, seg, useTimeline } from '../kit'
import type { SceneDefinition } from './types'

/*
 * A packing counter and a stock shelf. Each order slip that arrives draws a
 * thread of light to its product bay; the bay count flips, the real boxes leave
 * the shelf and land in the order's carton, which folds shut. The bay that runs
 * low raises "Reponer pronto". Ends with every order packed and stock in sync.
 * World frame: y up, floor at 0, camera in front (+z).
 */

const COUNTER = { x: -1.72, top: 0.14, w: 3.55, d: 1.65, z: 0.15 }
const PLINTH = { x: 1.95, top: 0.24, w: 3.05, d: 1.1, z: -0.15 }
const STACK_Z = -0.2
const PLATE_Z = PLINTH.z + PLINTH.d / 2 + 0.012

const SKUS = [
  { name: 'Taza', count: 4, w: 0.4, h: 0.37, d: 0.4, x: 1.0 },
  { name: 'Remera', count: 5, w: 0.64, h: 0.15, d: 0.5, x: 1.95 },
  { name: 'Libreta', count: 2, w: 0.42, h: 0.28, d: 0.54, x: 2.9 },
]

const ORDERS = [
  { id: 'Pedido #1042', sku: 0, qty: 2 },
  { id: 'Pedido #1043', sku: 1, qty: 2 },
  { id: 'Pedido #1044', sku: 2, qty: 1 },
]
const ORDER_X = [-2.9, -1.72, -0.54]
const CARTON_Z = -0.22
const SLIP_Z = 0.62

/** Order k starts at START[k]. */
const START = [0.95, 2.7, 4.45]
const THREAD_AT = 0.45
const THREAD_DUR = 0.5
const FLIP_AT = 0.88
const BOX_AT = 0.95
const BOX_GAP = 0.26
const BOX_FLIGHT = 0.72
const CLOSE_AT = 1.95
const TAG_AT = 2.1
const THREAD_FADE = 2.05
const WARN_AT = START[2] + FLIP_AT + 0.15
const IN_SYNC = 7.0

const remaining = SKUS.map((sku, i) => sku.count - ORDERS.filter((o) => o.sku === i).reduce((n, o) => n + o.qty, 0))

/** Order that takes box q (counted from the top of the stack) of a SKU, if any. */
function takerOf(skuIndex: number, fromTop: number) {
  let taken = 0
  for (let k = 0; k < ORDERS.length; k++) {
    const o = ORDERS[k]
    if (o.sku !== skuIndex) continue
    if (fromTop < taken + o.qty) return { order: k, slot: fromTop - taken }
    taken += o.qty
  }
  return null
}

function boxSlot(order: number, slot: number) {
  const sku = SKUS[ORDERS[order].sku]
  const floor = COUNTER.top + 0.03
  if (ORDERS[order].qty === 2 && sku.h > 0.2) {
    return new THREE.Vector3(ORDER_X[order] + (slot === 0 ? -0.215 : 0.215), floor + sku.h / 2, CARTON_Z)
  }
  return new THREE.Vector3(ORDER_X[order], floor + sku.h / 2 + slot * (sku.h + 0.004), CARTON_Z)
}

/* ── Shelf ─────────────────────────────────────────────────────────── */

function Shelf() {
  const tagOut = useRef<THREE.Group>(null)
  const tagIn = useRef<THREE.Group>(null)
  useTimeline((t) => {
    const k = backOut(seg(t, IN_SYNC, 0.55))
    if (tagIn.current) tagIn.current.scale.setScalar(Math.max(0.0001, k))
    if (tagOut.current) tagOut.current.scale.setScalar(Math.max(0.0001, 1 - easeOut(seg(t, IN_SYNC - 0.2, 0.25))))
  })

  return (
    <group>
      <Slab
        w={PLINTH.w}
        h={PLINTH.d}
        d={PLINTH.top}
        r={0.1}
        kind="body"
        rotation-x={-Math.PI / 2}
        position={[PLINTH.x, PLINTH.top / 2, PLINTH.z]}
        receiveShadow
      />
      <Slab w={PLINTH.w} h={2.15} d={0.08} r={0.12} kind="glass" position={[PLINTH.x, PLINTH.top + 1.04, PLINTH.z - PLINTH.d / 2 + 0.02]}>
        <Label position={[-1.38, 0.88, 0]} size={0.14}>
          Inventario
        </Label>
        <group ref={tagOut} position={[1.38, 0.88, 0]}>
          <Label size={0.08} color={C.muted} anchorX="right" regular>
            Sincronizando
          </Label>
        </group>
        <group ref={tagIn} position={[0.78, 0.88, 0.01]} scale={0.0001}>
          <Slab w={1.2} h={0.24} d={0.03} r={0.1} kind="warmDeep">
            <mesh position={[-0.46, 0, 0.02]}>
              <sphereGeometry args={[0.035, 14, 10]} />
              <meshStandardMaterial color={C.warm} emissive={C.warm} emissiveIntensity={0.95} />
            </mesh>
            <Label position={[-0.37, 0, 0]} size={0.088} color={C.warm}>
              Inventario al día
            </Label>
          </Slab>
        </group>
        <Bar w={2.8} h={0.006} kind="raised" position={[0, 0.72, 0]} />
      </Slab>
      {[1.47, 2.43].map((x) => (
        <Slab key={x} w={0.03} h={1.2} d={0.012} r={0.01} kind="raised" position={[x, PLINTH.top + 0.6, PLINTH.z - PLINTH.d / 2 + 0.07]} />
      ))}
      {SKUS.map((_, i) => (
        <Plate key={i} index={i} />
      ))}
    </group>
  )
}

function Plate({ index }: { index: number }) {
  const sku = SKUS[index]
  const order = ORDERS.findIndex((o) => o.sku === index)
  const flipAt = START[order] + FLIP_AT
  const before = useRef<THREE.Group>(null)
  const after = useRef<THREE.Group>(null)
  const flash = useRef<THREE.MeshBasicMaterial>(null)
  const warn = index === 2

  useTimeline((t) => {
    const k = seg(t, flipAt, 0.36)
    if (before.current) before.current.scale.y = Math.max(0.0001, 1 - easeIn(Math.min(1, k * 2)))
    if (after.current) after.current.scale.y = Math.max(0.0001, easeOut(Math.max(0, k * 2 - 1)))
    if (flash.current) flash.current.opacity = 0.5 * Math.max(0, 1 - Math.abs(t - flipAt - 0.1) / 0.35)
  })

  return (
    <group position={[sku.x, PLINTH.top * 0.5, PLATE_Z]}>
      <Slab w={0.86} h={0.17} d={0.014} r={0.05} kind="recess">
        <Label position={[-0.36, 0, 0]} size={0.075}>
          {sku.name}
        </Label>
        <group ref={before}>
          <Label position={[0.36, 0, 0]} size={0.075} color={C.muted} anchorX="right" regular>
            {`${sku.count} u.`}
          </Label>
        </group>
        <group ref={after} scale-y={0.0001}>
          <Label position={[0.36, 0, 0]} size={0.075} color={warn ? C.warm : C.ink} anchorX="right">
            {`${remaining[index]} u.`}
          </Label>
        </group>
        <mesh position-z={0.004}>
          <planeGeometry args={[0.84, 0.15]} />
          <meshBasicMaterial ref={flash} color={C.cool} transparent opacity={0} toneMapped={false} depthWrite={false} />
        </mesh>
      </Slab>
    </group>
  )
}

function ProductBox({ skuIndex, q }: { skuIndex: number; q: number }) {
  const ref = useRef<THREE.Group>(null)
  const sku = SKUS[skuIndex]
  const fromTop = sku.count - 1 - q
  const taker = takerOf(skuIndex, fromTop)
  const v = useMemo(() => {
    const home = new THREE.Vector3(sku.x, PLINTH.top + sku.h / 2 + q * (sku.h + 0.006), STACK_Z)
    return {
      home,
      target: taker ? boxSlot(taker.order, taker.slot) : home.clone(),
      tmp: new THREE.Vector3(),
    }
  }, [sku, q, taker])
  const flyAt = taker ? START[taker.order] + BOX_AT + taker.slot * BOX_GAP : Infinity
  const spin = (q % 2 ? 1 : -1) * 0.35

  useTimeline((t) => {
    const g = ref.current
    if (!g) return
    const drop = seg(t, 0.05 + skuIndex * 0.12 + q * 0.07, 0.5)
    const k = easeInOut(seg(t, flyAt, BOX_FLIGHT))
    if (k > 0) {
      arc(v.tmp, v.home, v.target, k, 1.05, 0.15)
      g.position.copy(v.tmp)
      g.rotation.set(0.12 * Math.sin(Math.PI * k), spin * Math.sin(Math.PI * k), 0)
    } else {
      g.position.copy(v.home)
      g.position.y += 0.7 * (1 - easeIn(drop)) + 0.03 * Math.sin(Math.PI * seg(drop, 0.85, 0.15))
      g.rotation.set(0, (1 - drop) * 0.2 * spin, 0)
    }
    g.visible = drop > 0.001
  })

  return (
    <group ref={ref} visible={false}>
      <Slab w={sku.w} h={sku.h} d={sku.d} r={0.03} kind="paper" receiveShadow>
        <Bar w={sku.w * 0.55} h={Math.min(0.03, sku.h * 0.2)} kind="paperFaint" position={[0, sku.h * 0.12, 0]} />
        <Bar w={sku.w * 0.3} h={Math.min(0.022, sku.h * 0.15)} kind="paperInk" position={[-sku.w * 0.12, -sku.h * 0.18, 0]} />
      </Slab>
    </group>
  )
}

function ReorderFlag() {
  const ref = useRef<THREE.Group>(null)
  const sku = SKUS[2]
  useTimeline((t) => {
    const g = ref.current
    if (!g) return
    const k = backOut(seg(t, WARN_AT, 0.55))
    g.scale.setScalar(Math.max(0.0001, k))
    g.position.y = PLINTH.top + remaining[2] * sku.h + 0.36 + 0.05 * (1 - easeOut(seg(t, WARN_AT, 0.8)))
  })
  return (
    <group ref={ref} position={[sku.x, 1, STACK_Z + 0.12]} scale={0.0001}>
      <Slab w={1.12} h={0.22} d={0.03} r={0.1} kind="warmDeep">
        <mesh position={[-0.43, 0, 0.02]}>
          <sphereGeometry args={[0.032, 14, 10]} />
          <meshStandardMaterial color={C.warm} emissive={C.warm} emissiveIntensity={0.95} />
        </mesh>
        <Label position={[-0.35, 0, 0]} size={0.085} color={C.warm}>
          Reponer pronto
        </Label>
      </Slab>
    </group>
  )
}

/* ── Packing counter ───────────────────────────────────────────────── */

function Counter() {
  return (
    <group>
      <Slab
        w={COUNTER.w}
        h={COUNTER.d}
        d={COUNTER.top}
        r={0.12}
        kind="body"
        rotation-x={-Math.PI / 2}
        position={[COUNTER.x, COUNTER.top / 2, COUNTER.z]}
        receiveShadow
      />
      <group position={[COUNTER.x - COUNTER.w / 2 + 0.14, COUNTER.top + 0.002, COUNTER.z + COUNTER.d / 2 - 0.1]} rotation-x={-Math.PI / 2}>
        <Label size={0.075} color={C.muted} regular>
          Pedidos
        </Label>
      </group>
    </group>
  )
}

function Carton({ order }: { order: number }) {
  const ref = useRef<THREE.Group>(null)
  const back = useRef<THREE.Group>(null)
  const front = useRef<THREE.Group>(null)
  const s = START[order]
  const W = 0.95
  const D = 0.7
  const H = 0.46
  const T = 0.03

  useTimeline((t) => {
    const g = ref.current
    if (!g) return
    const pop = backOut(seg(t, s + 0.15, 0.45))
    g.scale.set(Math.max(0.0001, pop), Math.max(0.0001, pop), Math.max(0.0001, pop))
    const cb = easeInOut(seg(t, s + CLOSE_AT, 0.32))
    const cf = easeInOut(seg(t, s + CLOSE_AT + 0.14, 0.32))
    if (back.current) back.current.rotation.x = -2.05 * (1 - cb)
    if (front.current) front.current.rotation.x = 2.05 * (1 - cf)
  })

  return (
    <group ref={ref} position={[ORDER_X[order], COUNTER.top, CARTON_Z]} scale={0.0001}>
      <Slab w={W} h={D} d={T} r={0.02} kind="warmDeep" rotation-x={-Math.PI / 2} position-y={T / 2} receiveShadow />
      {[-1, 1].map((side) => (
        <Slab key={`z${side}`} w={W} h={H} d={T} r={0.015} kind="warmDeep" position={[0, H / 2, side * (D / 2 - T / 2)]} />
      ))}
      {[-1, 1].map((side) => (
        <Slab
          key={`x${side}`}
          w={D - T * 2}
          h={H}
          d={T}
          r={0.015}
          kind="warmDeep"
          rotation-y={Math.PI / 2}
          position={[side * (W / 2 - T / 2), H / 2, 0]}
        />
      ))}
      <group ref={back} position={[0, H, -D / 2 + T / 2]} rotation-x={-2.05}>
        <Slab w={W - 0.01} h={D / 2} d={T * 0.8} r={0.015} kind="warmDeep" rotation-x={-Math.PI / 2} position={[0, 0.004, D / 4]} />
      </group>
      <group ref={front} position={[0, H, D / 2 - T / 2]} rotation-x={2.05}>
        <Slab w={W - 0.01} h={D / 2} d={T * 0.8} r={0.015} kind="warmDeep" rotation-x={-Math.PI / 2} position={[0, 0.012, -D / 4]} />
      </group>
    </group>
  )
}

function Slip({ order }: { order: number }) {
  const ref = useRef<THREE.Group>(null)
  const tag = useRef<THREE.Group>(null)
  const o = ORDERS[order]
  const s = START[order]
  useTimeline((t) => {
    const g = ref.current
    if (!g) return
    const k = easeOut(seg(t, s, 0.55))
    g.position.set(ORDER_X[order] - 1.2 * (1 - k), COUNTER.top + 0.11 + 0.25 * (1 - k), SLIP_Z)
    g.rotation.set(-Math.PI / 2 + 0.38, 0.25 * (1 - k), 0)
    g.scale.setScalar(Math.max(0.0001, k))
    if (tag.current) tag.current.scale.setScalar(Math.max(0.0001, backOut(seg(t, s + TAG_AT, 0.4))))
  })
  return (
    <group ref={ref} scale={0.0001}>
      <Slab w={1.02} h={0.48} d={0.04} r={0.08} kind="glass">
        <Label position={[-0.43, 0.11, 0]} size={0.08}>
          {o.id}
        </Label>
        <Label position={[-0.43, -0.04, 0]} size={0.062} color={C.muted} regular>
          {`${o.qty} × ${SKUS[o.sku].name}`}
        </Label>
        <group ref={tag} position={[-0.13, -0.15, 0.004]} scale={0.0001}>
          <Slab w={0.62} h={0.11} d={0.014} r={0.05} kind="coolDeep">
            <Label position={[0, 0, 0]} size={0.05} color={C.cool} anchorX="center">
              Stock descontado
            </Label>
          </Slab>
        </group>
      </Slab>
    </group>
  )
}

/* ── Sync thread: slip → product bay ───────────────────────────────── */

function Thread({ order }: { order: number }) {
  const mesh = useRef<THREE.Mesh>(null)
  const pulse = useRef<THREE.Mesh>(null)
  const o = ORDERS[order]
  const s = START[order]
  const { geometry, curve, total } = useMemo(() => {
    const sku = SKUS[o.sku]
    const a = new THREE.Vector3(ORDER_X[order] + 0.5, COUNTER.top + 0.2, SLIP_Z - 0.05)
    const b = new THREE.Vector3(sku.x - 0.43, PLINTH.top * 0.5, PLATE_Z + 0.03)
    const mid = a.clone().lerp(b, 0.5)
    mid.y += 0.75 + 0.15 * order
    mid.z += 0.35
    const c = new THREE.CatmullRomCurve3([a, a.clone().lerp(mid, 0.5).add(new THREE.Vector3(0, 0.25, 0)), mid, b])
    const SEGMENTS = 96
    const RADIAL = 6
    const g = new THREE.TubeGeometry(c, SEGMENTS, 0.009, RADIAL, false)
    return { geometry: g, curve: c, total: SEGMENTS * RADIAL * 6 }
  }, [o, order])
  const mat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: C.cool,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    [],
  )

  useTimeline((t) => {
    const k = easeInOut(seg(t, s + THREAD_AT, THREAD_DUR))
    const fade = 1 - seg(t, s + THREAD_FADE, 0.45)
    geometry.setDrawRange(0, Math.floor((k * total) / 36) * 36)
    mat.opacity = 0.85 * fade
    if (mesh.current) mesh.current.visible = k > 0 && fade > 0
    const p = pulse.current
    if (p) {
      const travel = seg(t, s + THREAD_AT + 0.05, THREAD_DUR * 0.9)
      p.visible = travel > 0 && travel < 1
      if (p.visible) curve.getPointAt(easeInOut(travel), p.position)
    }
  })

  return (
    <>
      <mesh ref={mesh} geometry={geometry} material={mat} visible={false} />
      <mesh ref={pulse} visible={false}>
        <sphereGeometry args={[0.035, 16, 12]} />
        <meshBasicMaterial color={C.cool} toneMapped={false} />
      </mesh>
    </>
  )
}

function StockScene() {
  const boxes = useMemo(() => SKUS.flatMap((sku, i) => Array.from({ length: sku.count }, (_, q) => ({ i, q }))), [])
  return (
    <group>
      <directionalLight position={[-2, 6, 4]} intensity={0.55} color="#f4f1ea" />
      <Counter />
      <Shelf />
      {boxes.map(({ i, q }) => (
        <ProductBox key={`${i}-${q}`} skuIndex={i} q={q} />
      ))}
      <ReorderFlag />
      {ORDERS.map((o, k) => (
        <group key={o.id}>
          <Carton order={k} />
          <Slip order={k} />
          <Thread order={k} />
        </group>
      ))}
    </group>
  )
}

export const stock: SceneDefinition = {
  Scene: StockScene,
  duration: 7.6,
  camera: {
    from: [-0.45, 4.5, 9.9],
    to: [0.05, 3.95, 9.15],
    target: [0.0, 0.95, -0.15],
    aspect: 1.6,
  },
}
