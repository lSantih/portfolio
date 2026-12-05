'use client'

import { Component, Suspense, useEffect, useMemo, useRef, type ReactNode } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { ClockContext, Studio, easeInOut, seg } from './kit'
import { scenes } from './scenes'
import type { SceneDefinition } from './scenes/types'
import { sampleLoop } from './loop-timing'

type Props = {
  sceneId: string
  /** Changes every time the case is (re)selected; remounting on it restarts the timeline. */
  playKey: string
  /** Stage visible on screen and tab visible. */
  running: boolean
  reduced: boolean
  onReady: (key: string) => void
  onError: () => void
}

export default function AutomationCanvas({ sceneId, playKey, running, reduced, onReady, onError }: Props) {
  const definition = scenes[sceneId]
  return (
    <CanvasBoundary onError={onError}>
      <Canvas
        dpr={[1, 1.25]}
        frameloop={running && !reduced ? 'always' : 'demand'}
        shadows={false}
        camera={{ fov: 30, near: 0.1, far: 60, position: [0, 2, 10] }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping
          gl.toneMappingExposure = 1.05
          gl.domElement.addEventListener('webglcontextlost', onError, { once: true })
        }}
        style={{ pointerEvents: 'none' }}
      >
        <Studio />
        <Suspense fallback={null}>
          {definition && (
            <SceneRoot
              key={playKey}
              playKey={playKey}
              definition={definition}
              reduced={reduced}
              running={running}
              onReady={onReady}
            />
          )}
        </Suspense>
      </Canvas>
    </CanvasBoundary>
  )
}

function SceneRoot({
  playKey,
  definition,
  reduced,
  running,
  onReady,
}: {
  playKey: string
  definition: SceneDefinition
  reduced: boolean
  running: boolean
  onReady: (key: string) => void
}) {
  const invalidate = useThree((s) => s.invalidate)
  const clock = useMemo(() => ({ t: reduced ? definition.duration + 1 : 0, reduced }), [definition, reduced])
  const elapsed = useRef(0)
  const ready = useRef(false)
  const readyFrame = useRef<number | null>(null)
  // The first frame after a pause can carry the whole pause as delta; skip it.
  const resumed = useRef(true)
  const { from, to, target, aspect } = definition.camera
  const vectors = useMemo(
    () => ({
      from: new THREE.Vector3(...from),
      to: new THREE.Vector3(...to),
      target: new THREE.Vector3(...target),
      pos: new THREE.Vector3(),
    }),
    [from, to, target],
  )

  // Demand mode still renders the actual initial/final frame after the scene resolves.
  useEffect(() => {
    invalidate()
    return () => {
      if (readyFrame.current !== null) cancelAnimationFrame(readyFrame.current)
      readyFrame.current = null
    }
  }, [invalidate])

  useEffect(() => {
    elapsed.current = 0
  }, [reduced])

  useEffect(() => {
    resumed.current = true
    invalidate()
  }, [running, reduced, invalidate])

  useFrame(({ camera, size, gl }, delta) => {
    if (reduced) {
      clock.t = definition.duration + 1
      gl.domElement.style.opacity = '1'
    } else {
      if (running) {
        if (!resumed.current) elapsed.current += Math.min(delta, 0.25)
        resumed.current = false
      }
      const frame = sampleLoop(elapsed.current, definition.duration)
      clock.t = frame.t
      const opacity = frame.alpha.toFixed(3)
      if (gl.domElement.style.opacity !== opacity) gl.domElement.style.opacity = opacity
    }
    // Suspense has resolved and the scene's frame callbacks are registered.
    // Reveal on the next browser frame, after R3F has drawn this frame.
    if (!ready.current && readyFrame.current === null) {
      readyFrame.current = requestAnimationFrame(() => {
        readyFrame.current = null
        ready.current = true
        onReady(playKey)
      })
    }
    const k = easeInOut(seg(clock.t, 0, definition.duration))
    const fit = Math.min(1.9, Math.max(1, aspect / (size.width / Math.max(1, size.height))))
    vectors.pos.lerpVectors(vectors.from, vectors.to, k).sub(vectors.target).multiplyScalar(fit).add(vectors.target)
    camera.position.copy(vectors.pos)
    camera.lookAt(vectors.target)
  }, -1)

  return (
    <ClockContext.Provider value={clock}>
      <definition.Scene />
    </ClockContext.Provider>
  )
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
