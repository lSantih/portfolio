'use client'

import { useEffect, useRef, useState } from 'react'
import { CITY } from '@/lib/city'
import { cn } from '@/lib/utils'
import type { CityEngine, StageLayout } from './city-engine'

/** Horizontal slice of the render that must stay visible, per breakpoint. */
const FOCUS = {
  wide: { u0: 0.085, u1: 0.93 },
  compact: { u0: 0.15, u1: 0.87 },
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))

function computeLayout(w: number, h: number): StageLayout {
  const compact = w < 640
  const { u1, u0 } = compact ? FOCUS.compact : FOCUS.wide
  const scale = Math.min(w / ((u1 - u0) * CITY.w), h / (0.9 * CITY.h))
  return {
    w,
    h,
    scale,
    left: w - scale * CITY.w * u1,
    top: (h - scale * CITY.h) / 2,
    compact,
  }
}

export function CityStage({ className }: { className?: string }) {
  const stageRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const imageRef = useRef<HTMLImageElement>(null)
  const fadeLeft = useRef<HTMLDivElement>(null)
  const fadeTop = useRef<HTMLDivElement>(null)
  const fadeBottom = useRef<HTMLDivElement>(null)
  const [placed, setPlaced] = useState(false)
  const [live, setLive] = useState(false)

  useEffect(() => {
    const stage = stageRef.current
    const canvas = canvasRef.current
    if (!stage || !canvas) return

    const heroSection = stage.closest('section') ?? stage

    let cancelled = false
    let engine: CityEngine | null = null
    let layout = computeLayout(stage.clientWidth, stage.clientHeight)
    let visible = true
    let contextLost = false

    const apply = () => {
      if (!stage.clientWidth || !stage.clientHeight) return
      layout = computeLayout(stage.clientWidth, stage.clientHeight)
      const imgW = layout.scale * CITY.w
      const imgH = layout.scale * CITY.h
      const focus = layout.compact ? FOCUS.compact : FOCUS.wide

      const image = imageRef.current
      if (image) {
        image.style.width = `${imgW}px`
        image.style.height = `${imgH}px`
        image.style.transform = `translate3d(${layout.left}px, ${layout.top}px, 0)`
      }

      const solid = Math.max(0, layout.left + (focus.u0 - 0.015) * imgW)
      const leftEnd = layout.left + (focus.u0 + 0.13) * imgW
      if (fadeLeft.current) {
        fadeLeft.current.style.width = `${Math.max(0, leftEnd)}px`
        fadeLeft.current.style.background = `linear-gradient(to right, var(--background) ${solid}px, transparent)`
      }
      const topEnd = layout.top + 0.13 * imgH
      if (fadeTop.current) {
        fadeTop.current.style.height = `${Math.max(0, topEnd)}px`
        fadeTop.current.style.background = `linear-gradient(to bottom, var(--background) ${Math.max(0, layout.top)}px, transparent)`
      }
      const bottomStart = layout.top + 0.8 * imgH
      if (fadeBottom.current) {
        const height = Math.max(0, layout.h - bottomStart)
        const reach = Math.min(height, 0.2 * imgH)
        fadeBottom.current.style.height = `${height}px`
        fadeBottom.current.style.background = `linear-gradient(to bottom, transparent, var(--background) ${reach}px)`
      }

      setPlaced(true)
      if (engine && !contextLost) engine.resize(layout)
    }

    const resizeObserver = new ResizeObserver(apply)
    resizeObserver.observe(stage)
    apply()

    const syncRunning = () => {
      const shouldRun = visible && !document.hidden && !contextLost
      engine?.setRunning(shouldRun)
    }

    // Pause the WebGL loop completely once the Hero leaves the viewport so GPU budget
    // is free for the Automations and ITBA 3D stages lower on the page.
    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting
        if (!visible) engine?.setPointer(0, 0, 0.5, 0.5, false)
        syncRunning()
      },
      { threshold: 0.01 },
    )
    io.observe(heroSection)

    document.addEventListener('visibilitychange', syncRunning)

    const onContextLost = (event: Event) => {
      event.preventDefault()
      contextLost = true
      syncRunning()
      setLive(false)
    }
    // Three restores its resources on context restore. Defer resize until its
    // listener has finished; until then the original artwork stays visible.
    const onContextRestored = () => {
      requestAnimationFrame(() => {
        if (cancelled || !engine) return
        contextLost = false
        engine.resize(layout)
        syncRunning()
        setLive(true)
      })
    }
    canvas.addEventListener('webglcontextlost', onContextLost)
    canvas.addEventListener('webglcontextrestored', onContextRestored)

    // Scoped to the Hero section so pointer events incur zero work elsewhere on the page.
    const onPointerMove = (event: PointerEvent) => {
      if (!engine || !visible || event.pointerType === 'touch') return
      const heroRect = heroSection.getBoundingClientRect()
      const stageRect = stage.getBoundingClientRect()
      if (heroRect.width <= 0 || heroRect.height <= 0) return

      const nx = clamp(((event.clientX - heroRect.left) / heroRect.width) * 2 - 1, -1, 1)
      const ny = clamp(1 - ((event.clientY - heroRect.top) / heroRect.height) * 2, -1, 1)

      const sx = event.clientX - stageRect.left
      const sy = event.clientY - stageRect.top
      const u = clamp((sx - layout.left) / Math.max(1, layout.scale * CITY.w), 0, 1)
      const v = clamp((sy - layout.top) / Math.max(1, layout.scale * CITY.h), 0, 1)

      engine.setPointer(nx, ny, u, v, true)
    }

    const resetPointer = () => {
      engine?.setPointer(0, 0, 0.5, 0.5, false)
    }

    heroSection.addEventListener('pointermove', onPointerMove, { passive: true })
    heroSection.addEventListener('pointerleave', resetPointer, { passive: true })
    window.addEventListener('blur', resetPointer)

    // Reduced motion keeps the static render; so does any WebGL failure.
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const background =
        getComputedStyle(document.documentElement).getPropertyValue('--background').trim() || '#0a0b0d'
      import('./city-engine')
        .then(({ createCityEngine }) => createCityEngine(canvas, background, undefined, () => cancelled))
        .then((created) => {
          if (!created) return
          if (cancelled) {
            created.dispose()
            return
          }
          engine = created
          engine.resize(layout)
          syncRunning()
          setLive(!contextLost)
        })
        .catch(() => {})
    }

    return () => {
      cancelled = true
      resizeObserver.disconnect()
      io.disconnect()
      document.removeEventListener('visibilitychange', syncRunning)
      canvas.removeEventListener('webglcontextlost', onContextLost)
      canvas.removeEventListener('webglcontextrestored', onContextRestored)
      heroSection.removeEventListener('pointermove', onPointerMove)
      heroSection.removeEventListener('pointerleave', resetPointer)
      window.removeEventListener('blur', resetPointer)
      engine?.dispose()
      engine = null
    }
  }, [])

  return (
    <div ref={stageRef} className={cn('relative overflow-hidden', className)}>
      <img
        ref={imageRef}
        src={CITY.src}
        alt="Maqueta nocturna de Buenos Aires: el edificio del ITBA iluminado, el Obelisco, un pabellón vidriado, una casa, una torre de servidores y un viaducto ferroviario."
        width={CITY.w}
        height={CITY.h}
        fetchPriority="high"
        decoding="async"
        className={cn(
          'absolute left-0 top-0 max-w-none origin-top-left select-none transition-opacity duration-700',
          placed && !live ? 'opacity-100' : 'opacity-0',
        )}
        draggable={false}
      />
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={cn(
          'absolute inset-0 size-full transition-opacity duration-700',
          live ? 'opacity-100' : 'opacity-0',
        )}
      />
      <div ref={fadeLeft} aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0" />
      <div ref={fadeTop} aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0" />
      <div ref={fadeBottom} aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0" />
    </div>
  )
}
