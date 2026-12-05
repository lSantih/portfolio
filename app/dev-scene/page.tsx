'use client'

import { Suspense, use } from 'react'
import { notFound } from 'next/navigation'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { ClockContext, Studio, easeInOut, seg } from '@/components/automations/kit'
import { scenes } from '@/components/automations/scenes'
import type { SceneDefinition } from '@/components/automations/scenes/types'

function Cam({ def, t }: { def: SceneDefinition; t: number }) {
  useFrame(({ camera, size }) => {
    const { from, to, target, aspect } = def.camera
    const k = easeInOut(seg(t, 0, def.duration))
    const fit = Math.min(1.9, Math.max(1, aspect / (size.width / size.height)))
    const p = new THREE.Vector3(...from).lerp(new THREE.Vector3(...to), k)
    const tg = new THREE.Vector3(...target)
    camera.position.copy(p.sub(tg).multiplyScalar(fit).add(tg))
    camera.lookAt(tg)
  }, -1)
  return null
}

export default function Page({ searchParams }: { searchParams: Promise<{ id?: string; t?: string; w?: string }> }) {
  // Frame-inspection tool for scene work; not part of the public site.
  if (process.env.NODE_ENV === 'production') notFound()
  const params = use(searchParams)
  const def = scenes[params.id ?? 'ventas']
  const t = Number(params.t ?? 99)
  const w = Number(params.w ?? 960)
  return (
    <div style={{ width: w, height: w / 1.6, background: '#111317' }}>
      <Canvas dpr={1} camera={{ fov: 30, near: 0.1, far: 60 }} gl={{ antialias: true }} onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping
        gl.toneMappingExposure = 1.05
      }}>
        <Studio />
        <Cam def={def} t={t} />
        <Suspense fallback={null}>
          <ClockContext.Provider value={{ t, reduced: false }}>
            <def.Scene />
          </ClockContext.Provider>
        </Suspense>
      </Canvas>
    </div>
  )
}
