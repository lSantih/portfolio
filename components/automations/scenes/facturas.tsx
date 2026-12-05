'use client'

import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { Bar, C, Label, Slab, arc, backOut, easeIn, easeInOut, easeOut, lerp, seg, useTimeline } from '../kit'
import type { SceneDefinition } from './types'

/*
 * A careless pile of paper on the desk. One sheet at a time lifts onto a scan bed,
 * a gantry sweeps a sheet of light across it, the key fields peel off as glass
 * chips and fly into a ledger, and the paper is squared away into a neat archive
 * stack. Ends with every document filed and every record complete.
 * World frame: y up, floor at 0, camera in front (+z).
 */

const BED = new THREE.Vector3(-0.35, 0, 0.15)
const BED_TOP = 0.125
const PAPER_Y = BED_TOP + 0.016
const GANTRY_PARK = 1.08

const ARCHIVE = { x: -2.6, z: -1.5 }

type Doc = {
  kind: string
  w: number
  h: number
  values: [string, string, string]
  pile: { x: number; y: number; z: number; yaw: number; tx: number; tz: number }
}

const DOCS: Doc[] = [
  {
    kind: 'FACTURA A',
    w: 1.25,
    h: 1.62,
    values: ['Distribuidora Sur', '12/03/26', '$ 48.250'],
    pile: { x: -2.5, y: 0.05, z: 0.42, yaw: 0.34, tx: 0.03, tz: -0.025 },
  },
  {
    kind: 'FACTURA B',
    w: 1.25,
    h: 1.62,
    values: ['Papelera Norte', '13/03/26', '$ 112.700'],
    pile: { x: -2.85, y: 0.032, z: 0.05, yaw: -0.44, tx: -0.02, tz: 0.02 },
  },
  {
    kind: 'TICKET',
    w: 0.82,
    h: 1.5,
    values: ['Kiosco Centro', '14/03/26', '$ 3.900'],
    pile: { x: -2.25, y: 0.014, z: -0.12, yaw: 0.95, tx: 0.01, tz: 0.015 },
  },
]

const FIELD_LABELS = ['Proveedor', 'Fecha', 'Total'] as const

/** Field centres in page space (x across, y up the page). */
function fieldsOf(doc: Doc) {
  const top = doc.h / 2
  return [
    { x: 0, y: top - 0.4 },
    { x: 0, y: top - 0.64 },
    { x: 0, y: -top + 0.2 },
  ]
}

/** Doc i starts at START[i]: lift (0.6) → scan (0.7) → chips leave → archived. */
const START = [0.9, 2.6, 4.3]
const LIFT = 0.6
const SCAN = 0.7
const RETURN = 0.45
const LAUNCH = 1.2
const CHIP_STAGGER = 0.13
const CHIP_FLIGHT = 0.8
const ARCHIVE_AT = 1.58
const ARCHIVE_DUR = 0.62
const ROW_WARM = [6.62, 6.76, 6.9]
const DONE = 7.05

const launchAt = (i: number, j: number) => START[i] + LAUNCH + j * CHIP_STAGGER

/** Inverse of easeInOut, for finding when the beam crosses a given line. */
function invEaseInOut(v: number) {
  let lo = 0
  let hi = 1
  for (let n = 0; n < 24; n++) {
    const mid = (lo + hi) / 2
    if (easeInOut(mid) < v) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}

/** Beam position in page space (+y = back of the bed) and its light intensity. */
function gantry(t: number) {
  for (let i = 0; i < START.length; i++) {
    const scanStart = START[i] + LIFT
    const k = seg(t, scanStart, SCAN)
    if (t >= scanStart && t < scanStart + SCAN) {
      return { y: lerp(GANTRY_PARK, -GANTRY_PARK, easeInOut(k)), light: Math.sin(Math.PI * Math.min(1, k * 1.05)) }
    }
    const back = seg(t, scanStart + SCAN, RETURN)
    if (t >= scanStart + SCAN && t < scanStart + SCAN + RETURN) {
      return { y: lerp(-GANTRY_PARK, GANTRY_PARK, easeInOut(back)), light: 0 }
    }
  }
  return { y: GANTRY_PARK, light: 0 }
}

/** When the beam passes a page-space line during doc i's scan. */
const passAt = (i: number, y: number) =>
  START[i] + LIFT + SCAN * invEaseInOut(THREE.MathUtils.clamp((GANTRY_PARK - y) / (2 * GANTRY_PARK), 0, 1))

/* ── Ledger frame (static once introduced, so targets can be precomputed) ── */

const LEDGER_POS = new THREE.Vector3(2.45, 1.04, -0.15)
const LEDGER_ROT = new THREE.Euler(-0.42, -0.34, 0, 'YXZ')
const LEDGER_W = 2.75
const LEDGER_H = 2.05
const LEDGER_MATRIX = new THREE.Matrix4().compose(
  LEDGER_POS,
  new THREE.Quaternion().setFromEuler(LEDGER_ROT),
  new THREE.Vector3(1, 1, 1),
)
const LEDGER_QUAT = new THREE.Quaternion().setFromEuler(LEDGER_ROT)
const FLAT_QUAT = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0))

const ROW_Y = [0.24, -0.12, -0.48]
const COL_X = [-1.17, 0.18, 1.17]
const COL_ANCHOR = ['left', 'left', 'right'] as const
const FACE = 0.05

function cellWorld(i: number, j: number, out: THREE.Vector3) {
  return out.set(COL_X[j] + (j === 2 ? -0.33 : 0.33), ROW_Y[i], FACE + 0.04).applyMatrix4(LEDGER_MATRIX)
}

/* ── Light texture ─────────────────────────────────────────────────── */

function useGradient(stops: [number, string][], vertical = true) {
  return useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = vertical ? 4 : 128
    canvas.height = vertical ? 128 : 4
    const ctx = canvas.getContext('2d')!
    const g = vertical ? ctx.createLinearGradient(0, 0, 0, canvas.height) : ctx.createLinearGradient(0, 0, canvas.width, 0)
    for (const [at, color] of stops) g.addColorStop(at, color)
    ctx.fillStyle = g
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    return texture
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
}

/* ── Scan bed + gantry ─────────────────────────────────────────────── */

function ScanBed() {
  const ref = useRef<THREE.Group>(null)
  useTimeline((t) => {
    const g = ref.current
    if (!g) return
    const k = easeOut(seg(t, 0.1, 0.9))
    g.position.set(BED.x, -0.06 * (1 - k), BED.z)
  })
  return (
    <group ref={ref} position={BED.toArray()}>
      <Slab w={2.05} h={2.35} d={0.12} r={0.14} kind="body" rotation-x={-Math.PI / 2} position-y={0.06} receiveShadow />
      <Slab w={1.72} h={2.02} d={0.01} r={0.08} kind="glass" rotation-x={-Math.PI / 2} position-y={BED_TOP} receiveShadow />
      {[-0.95, 0.95].map((x) => (
        <Slab key={x} w={0.07} h={2.2} d={0.04} r={0.02} kind="raised" rotation-x={-Math.PI / 2} position={[x, BED_TOP + 0.02, 0]} />
      ))}
      <Gantry />
    </group>
  )
}

function Gantry() {
  const ref = useRef<THREE.Group>(null)
  const light = useRef<THREE.PointLight>(null)
  const sheetTex = useGradient([
    [0, 'rgba(255,255,255,0)'],
    [0.75, 'rgba(255,255,255,0.35)'],
    [1, 'rgba(255,255,255,1)'],
  ])
  const glowTex = useGradient(
    [
      [0, 'rgba(255,255,255,0)'],
      [0.5, 'rgba(255,255,255,1)'],
      [1, 'rgba(255,255,255,0)'],
    ],
    true,
  )
  const mats = useMemo(() => {
    const base = { color: C.cool, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }
    return {
      strip: new THREE.MeshBasicMaterial({ ...base, opacity: 0 }),
      sheet: new THREE.MeshBasicMaterial({ ...base, map: sheetTex, opacity: 0, side: THREE.DoubleSide }),
      line: new THREE.MeshBasicMaterial({ ...base, opacity: 0 }),
      glow: new THREE.MeshBasicMaterial({ ...base, map: glowTex, opacity: 0 }),
    }
  }, [sheetTex, glowTex])

  useTimeline((t) => {
    const g = ref.current
    if (!g) return
    const { y, light: on } = gantry(t)
    g.position.z = -y
    mats.strip.opacity = 0.25 + 0.75 * on
    mats.sheet.opacity = 0.5 * on
    mats.line.opacity = 0.95 * on
    mats.glow.opacity = 0.32 * on
    if (light.current) light.current.intensity = 2.6 * on
  })

  return (
    <group ref={ref} position-z={-GANTRY_PARK}>
      {[-0.95, 0.95].map((x) => (
        <Slab key={x} w={0.16} h={0.3} d={0.22} r={0.04} kind="body" position={[x, BED_TOP + 0.17, 0]} />
      ))}
      <Slab w={2.12} h={0.12} d={0.18} r={0.05} kind="body" position-y={BED_TOP + 0.36} />
      <mesh material={mats.strip} position-y={BED_TOP + 0.296} rotation-x={Math.PI / 2}>
        <planeGeometry args={[1.84, 0.035]} />
      </mesh>
      <mesh material={mats.sheet} position-y={BED_TOP + 0.16}>
        <planeGeometry args={[1.84, 0.27]} />
      </mesh>
      <mesh material={mats.line} position-y={PAPER_Y + 0.004} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[1.84, 0.018]} />
      </mesh>
      <mesh material={mats.glow} position-y={PAPER_Y + 0.003} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[1.9, 0.34]} />
      </mesh>
      <pointLight ref={light} color={C.cool} intensity={0} distance={2.2} decay={2} position-y={BED_TOP + 0.22} />
    </group>
  )
}

/* ── Paper ─────────────────────────────────────────────────────────── */

function Paper({ doc, index }: { doc: Doc; index: number }) {
  const ref = useRef<THREE.Group>(null)
  const fields = useMemo(() => fieldsOf(doc), [doc])
  const highlight = useMemo(
    () =>
      fields.map(
        () => new THREE.MeshBasicMaterial({ color: C.cool, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }),
      ),
    [fields],
  )
  const pass = useMemo(() => fields.map((f) => passAt(index, f.y)), [fields, index])
  const v = useMemo(
    () => ({
      pile: new THREE.Vector3(doc.pile.x, doc.pile.y, doc.pile.z),
      bed: new THREE.Vector3(BED.x, PAPER_Y, BED.z),
      archive: new THREE.Vector3(ARCHIVE.x, 0.012 + index * 0.017, ARCHIVE.z),
      tmp: new THREE.Vector3(),
    }),
    [doc, index],
  )
  const s = START[index]
  const archiveYaw = 0.05 - index * 0.035

  useTimeline((t) => {
    const g = ref.current
    if (!g) return
    const drop = easeOut(seg(t, 0.05 + (2 - index) * 0.12, 0.7))
    const toBed = easeInOut(seg(t, s, LIFT))
    const toArchive = easeInOut(seg(t, s + ARCHIVE_AT, ARCHIVE_DUR))
    const p = doc.pile
    let yaw: number
    let tx: number
    let tz: number
    if (toArchive > 0) {
      arc(v.tmp, v.bed, v.archive, toArchive, 0.5, 0)
      yaw = lerp(0, archiveYaw, toArchive)
      tx = -0.1 * Math.sin(Math.PI * toArchive)
      tz = 0.06 * Math.sin(Math.PI * toArchive)
    } else if (toBed > 0) {
      arc(v.tmp, v.pile, v.bed, toBed, 0.62, 0)
      yaw = lerp(p.yaw, 0, toBed)
      tx = lerp(p.tx, 0, toBed) + 0.08 * Math.sin(Math.PI * toBed)
      tz = lerp(p.tz, 0, toBed) - 0.05 * Math.sin(Math.PI * toBed)
    } else {
      v.tmp.copy(v.pile)
      v.tmp.y += 0.5 * (1 - drop)
      yaw = p.yaw + 0.25 * (1 - drop)
      tx = p.tx
      tz = p.tz + 0.12 * (1 - drop) * Math.sin(index * 2 + 1)
    }
    g.position.copy(v.tmp)
    g.rotation.set(tx, yaw, tz)
    g.visible = drop > 0.001

    for (let j = 0; j < 3; j++) {
      const on = easeOut(seg(t, pass[j], 0.18))
      const fade = seg(t, launchAt(index, j) + 0.25, 0.5)
      highlight[j].opacity = 0.32 * on * (1 - 0.55 * fade)
    }
  })

  const top = doc.h / 2
  const left = -doc.w / 2 + 0.1
  const right = doc.w / 2 - 0.1
  const lines = doc.kind === 'TICKET' ? [0.5, 0.42, 0.55, 0.36, 0.48] : [0.62, 0.48, 0.7, 0.4]

  return (
    <group ref={ref} visible={false}>
      <group rotation-x={-Math.PI / 2}>
        <Slab w={doc.w} h={doc.h} d={0.012} r={0.025} kind="paper" receiveShadow>
          <Label position={[left, top - 0.14, 0]} size={0.075} color={C.paperInk}>
            {doc.kind}
          </Label>
          <Slab w={0.15} h={0.15} d={0.004} r={0.03} kind="paperFaint" position={[right - 0.075, top - 0.14, 0]} />
          {fields.slice(0, 2).map((f, j) => (
            <group key={j} position={[0, f.y, 0]}>
              <mesh material={highlight[j]} position-z={0.0015}>
                <planeGeometry args={[doc.w - 0.12, 0.2]} />
              </mesh>
              <Label position={[left, 0.045, 0.003]} size={0.042} color={C.paperFaint} regular>
                {j === 0 && doc.kind === 'TICKET' ? 'Comercio' : FIELD_LABELS[j]}
              </Label>
              <Label position={[left, -0.035, 0.003]} size={0.062} color={C.paperInk} maxWidth={doc.w - 0.2}>
                {doc.values[j]}
              </Label>
            </group>
          ))}
          {lines.map((w, k) => (
            <group key={k} position-y={top - 0.88 - k * 0.12}>
              <Bar w={w * (doc.w - 0.2)} h={0.022} kind="paperFaint" position={[left + (w * (doc.w - 0.2)) / 2, 0, 0]} />
              <Bar w={0.16} h={0.022} kind="paperFaint" position={[right - 0.08, 0, 0]} />
            </group>
          ))}
          <Bar w={doc.w - 0.2} h={0.006} kind="paperFaint" position={[0, -top + 0.34, 0]} />
          <group position={[0, fields[2].y, 0]}>
            <mesh material={highlight[2]} position-z={0.0015}>
              <planeGeometry args={[doc.w - 0.12, 0.2]} />
            </mesh>
            <Label position={[left, 0, 0.003]} size={0.055} color={C.paperInk} regular>
              Total
            </Label>
            <Label position={[right, 0, 0.003]} size={0.07} color={C.paperInk} anchorX="right">
              {doc.values[2]}
            </Label>
          </group>
        </Slab>
      </group>
    </group>
  )
}

/* ── Extracted chips ───────────────────────────────────────────────── */

function Chip({ doc, index, field }: { doc: Doc; index: number; field: number }) {
  const ref = useRef<THREE.Group>(null)
  const f = fieldsOf(doc)[field]
  const v = useMemo(
    () => ({
      from: new THREE.Vector3(BED.x + f.x, PAPER_Y + 0.03, BED.z - f.y),
      to: cellWorld(index, field, new THREE.Vector3()),
      tmp: new THREE.Vector3(),
      q: new THREE.Quaternion(),
    }),
    [f, index, field],
  )
  const at = launchAt(index, field)

  useTimeline((t) => {
    const g = ref.current
    if (!g) return
    const k = seg(t, at, CHIP_FLIGHT)
    if (k <= 0 || k >= 1) {
      g.visible = false
      return
    }
    g.visible = true
    const e = easeInOut(k)
    arc(v.tmp, v.from, v.to, e, 0.95, 0.2)
    g.position.copy(v.tmp)
    g.quaternion.slerpQuaternions(FLAT_QUAT, LEDGER_QUAT, easeInOut(seg(k, 0.05, 0.75)))
    const peel = easeOut(seg(k, 0, 0.22))
    const land = 1 - 0.15 * easeIn(seg(k, 0.8, 0.2))
    g.scale.set(Math.max(0.0001, (0.5 + 0.5 * peel) * land), Math.max(0.0001, peel * land), 1)
  })

  return (
    <group ref={ref} visible={false}>
      <Slab w={0.74} h={0.2} d={0.035} r={0.07} kind="coolDeep">
        <Label position={[0, 0, 0]} size={0.078} anchorX="center" maxWidth={0.7}>
          {doc.values[field]}
        </Label>
      </Slab>
    </group>
  )
}

/* ── Ledger ────────────────────────────────────────────────────────── */

function Cell({ row, col, text }: { row: number; col: number; text: string }) {
  const ref = useRef<THREE.Group>(null)
  const at = launchAt(row, col) + CHIP_FLIGHT - 0.06
  useTimeline((t) => {
    const g = ref.current
    if (!g) return
    const k = backOut(seg(t, at, 0.32))
    g.scale.setScalar(Math.max(0.0001, k))
  })
  return (
    <group ref={ref} position={[COL_X[col], 0, 0.012]} scale={0.0001}>
      <Label size={0.092} anchorX={COL_ANCHOR[col]} color={C.ink} maxWidth={1.25}>
        {text}
      </Label>
    </group>
  )
}

function LedgerRow({ index }: { index: number }) {
  const fill = useRef<THREE.Group>(null)
  const warm = useRef<THREE.Group>(null)
  const dot = useRef<THREE.MeshStandardMaterial>(null)
  const fillAt = launchAt(index, 0) + CHIP_FLIGHT - 0.15
  const warmColor = useMemo(() => new THREE.Color(C.warm), [])
  const coolColor = useMemo(() => new THREE.Color(C.cool), [])

  useTimeline((t) => {
    const k = backOut(seg(t, fillAt, 0.4))
    if (fill.current) fill.current.scale.set(Math.max(0.0001, 0.7 + 0.3 * k), Math.max(0.0001, k), 1)
    const w = easeOut(seg(t, ROW_WARM[index], 0.35))
    if (warm.current) warm.current.scale.set(1, Math.max(0.0001, w), 1)
    if (dot.current) {
      dot.current.color.copy(coolColor).lerp(warmColor, w)
      dot.current.emissive.copy(dot.current.color)
      dot.current.emissiveIntensity = 0.45 + 0.5 * w
    }
  })

  return (
    <group position={[0, ROW_Y[index], 0]}>
      <Slab w={2.5} h={0.3} d={0.012} r={0.08} kind="recess" />
      <group ref={fill} scale={0.0001}>
        <Slab w={2.5} h={0.3} d={0.026} r={0.08} kind="raised" position-z={0.01} />
        <group ref={warm} scale-y={0.0001}>
          <Slab w={2.5} h={0.3} d={0.026} r={0.08} kind="warmDeep" position-z={0.014} />
        </group>
        <mesh position={[-1.3 + 0.01, 0, 0.03]}>
          <sphereGeometry args={[0.032, 14, 10]} />
          <meshStandardMaterial ref={dot} color={C.cool} emissive={C.cool} emissiveIntensity={0.45} />
        </mesh>
        <group position-z={0.016}>
          {DOCS[index].values.map((value, col) => (
            <Cell key={col} row={index} col={col} text={value} />
          ))}
        </group>
      </group>
    </group>
  )
}

function Ledger() {
  const ref = useRef<THREE.Group>(null)
  const done = useRef<THREE.Group>(null)
  useTimeline((t) => {
    const g = ref.current
    if (!g) return
    const k = easeOut(seg(t, 0.35, 1.0))
    g.position.set(LEDGER_POS.x + 0.35 * (1 - k), LEDGER_POS.y - 0.12 * (1 - k), LEDGER_POS.z)
    g.scale.setScalar(Math.max(0.0001, 0.9 + 0.1 * k))
    const d = backOut(seg(t, DONE, 0.55))
    if (done.current) done.current.scale.setScalar(Math.max(0.0001, d))
  })

  return (
    <>
      <Slab
        w={LEDGER_W + 0.1}
        h={0.62}
        d={0.06}
        r={0.12}
        kind="body"
        rotation={[-Math.PI / 2, 0, LEDGER_ROT.y]}
        position={[LEDGER_POS.x - 0.06, 0.03, LEDGER_POS.z + 0.22]}
      />
      <group ref={ref} position={LEDGER_POS.toArray()} rotation={LEDGER_ROT}>
        <Slab w={LEDGER_W} h={LEDGER_H} d={0.1} r={0.14} kind="glass">
          <Label position={[-1.2, 0.8, 0]} size={0.14}>
            Registros
          </Label>
          <Label position={[1.22, 0.8, 0]} size={0.075} color={C.muted} anchorX="right" regular>
            Compras · marzo
          </Label>
          <Bar w={2.5} h={0.006} kind="raised" position={[0, 0.66, 0]} />
          {FIELD_LABELS.map((label, col) => (
            <Label
              key={label}
              position={[COL_X[col], 0.52, 0]}
              size={0.07}
              color={C.line}
              anchorX={COL_ANCHOR[col]}
              regular
            >
              {label}
            </Label>
          ))}
          {ROW_Y.map((_, i) => (
            <LedgerRow key={i} index={i} />
          ))}
          <group ref={done} position={[-0.6, -0.8, 0.01]} scale={0.0001}>
            <Slab w={1.2} h={0.24} d={0.03} r={0.1} kind="warmDeep">
              <mesh position={[-0.46, 0, 0.02]}>
                <sphereGeometry args={[0.035, 14, 10]} />
                <meshStandardMaterial color={C.warm} emissive={C.warm} emissiveIntensity={0.95} />
              </mesh>
              <Label position={[-0.37, 0, 0]} size={0.092} color={C.warm}>
                Registro listo
              </Label>
            </Slab>
          </group>
          <Label position={[1.22, -0.8, 0]} size={0.075} color={C.muted} anchorX="right" regular>
            3 documentos
          </Label>
        </Slab>
      </group>
    </>
  )
}

function FacturasScene() {
  return (
    <group>
      <ScanBed />
      {DOCS.map((doc, i) => (
        <Paper key={doc.kind} doc={doc} index={i} />
      ))}
      {DOCS.map((doc, i) => [0, 1, 2].map((j) => <Chip key={`${i}-${j}`} doc={doc} index={i} field={j} />))}
      <Ledger />
    </group>
  )
}

export const facturas: SceneDefinition = {
  Scene: FacturasScene,
  duration: 7.6,
  camera: {
    from: [-0.4, 3.9, 9.2],
    to: [0.3, 3.45, 8.4],
    target: [0.35, 0.72, -0.4],
    aspect: 1.6,
  },
}
