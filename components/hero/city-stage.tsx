'use client'

import { useEffect, useRef, useState } from 'react'
import { CITY, CITY_LABELS, type LabelDir } from '@/lib/city'
import { cn } from '@/lib/utils'
import type { CityEngine, StageLayout } from './city-engine'

/** Horizontal slice of the render that must stay visible, per breakpoint. */
const FOCUS = {
  wide: { u0: 0.085, u1: 0.93 },
  compact: { u0: 0.15, u1: 0.87 },
}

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

const stem: Record<LabelDir, string> = {
  up: 'bottom-0 left-0 h-(--len) w-px -translate-x-1/2 bg-linear-to-t from-cool/80 to-foreground/25',
  right: 'left-0 top-0 h-px w-(--len) -translate-y-1/2 bg-linear-to-r from-cool/80 to-foreground/25',
  left: 'right-0 top-0 h-px w-(--len) -translate-y-1/2 bg-linear-to-l from-cool/80 to-foreground/25',
}

const card: Record<LabelDir, string> = {
  up: 'bottom-(--len) -left-6',
  right: 'left-(--len) top-0 -translate-y-1/2',
  left: 'right-(--len) top-0 -translate-y-1/2',
}

const compactCard: Record<LabelDir, string> = {
  up: 'bottom-(--len) left-0 -translate-x-1/2',
  right: 'left-(--len) top-0 -translate-y-1/2',
  left: 'right-(--len) top-0 -translate-y-1/2',
}

export function CityStage({ className }: { className?: string }) {
  const stageRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const imageRef = useRef<HTMLImageElement>(null)
  const fadeLeft = useRef<HTMLDivElement>(null)
  const fadeTop = useRef<HTMLDivElement>(null)
  const fadeBottom = useRef<HTMLDivElement>(null)
  const labelRefs = useRef<(HTMLAnchorElement | null)[]>([])
  const labelPositions = useRef<{ x: number; y: number }[]>([])
  const [compact, setCompact] = useState(false)
  const [placed, setPlaced] = useState(false)
  const [live, setLive] = useState(false)

  useEffect(() => {
    const stage = stageRef.current
    const canvas = canvasRef.current
    if (!stage || !canvas) return

    let cancelled = false
    let engine: CityEngine | null = null
    let layout = computeLayout(stage.clientWidth, stage.clientHeight)
    let visible = true
    let contextLost = false

    const placeLabels = (points: { x: number; y: number }[]) => {
      points.forEach((p, i) => {
        const el = labelRefs.current[i]
        const previous = labelPositions.current[i]
        if (previous && Math.abs(previous.x - p.x) < 0.3 && Math.abs(previous.y - p.y) < 0.3) return
        labelPositions.current[i] = { x: p.x, y: p.y }
        if (el) el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0)`
      })
    }

    const placeFlat = () =>
      placeLabels(
        CITY_LABELS.map((label) => ({
          x: layout.left + label.anchor[0] * layout.scale,
          y: layout.top + label.anchor[1] * layout.scale,
        })),
      )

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

      setCompact(layout.compact)
      setPlaced(true)
      if (engine && !contextLost) engine.resize(layout)
      else placeFlat()
    }

    const observer = new ResizeObserver(apply)
    observer.observe(stage)
    apply()

    const syncRunning = () => engine?.setRunning(visible && !document.hidden && !contextLost)

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting
        syncRunning()
      },
      { threshold: 0.05 },
    )
    io.observe(stage)
    document.addEventListener('visibilitychange', syncRunning)
    const onContextLost = () => {
      contextLost = true
      syncRunning()
      setLive(false)
      placeFlat()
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

    const onPointer = (event: PointerEvent) => {
      if (!engine || event.pointerType === 'touch') return
      const rect = stage.getBoundingClientRect()
      const x = event.clientX - rect.left
      const y = event.clientY - rect.top
      engine.setPointer(
        (event.clientX / window.innerWidth) * 2 - 1,
        1 - (event.clientY / window.innerHeight) * 2,
        (x - layout.left) / (layout.scale * CITY.w),
        (y - layout.top) / (layout.scale * CITY.h),
        x >= 0 && y >= 0 && x <= rect.width && y <= rect.height,
      )
    }
    window.addEventListener('pointermove', onPointer, { passive: true })

    // Reduced motion keeps the static render; so does any WebGL failure.
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const background =
        getComputedStyle(document.documentElement).getPropertyValue('--background').trim() || '#0a0b0d'
      import('./city-engine')
        .then(({ createCityEngine }) => createCityEngine(canvas, background, placeLabels, () => cancelled))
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
      observer.disconnect()
      io.disconnect()
      document.removeEventListener('visibilitychange', syncRunning)
      canvas.removeEventListener('webglcontextlost', onContextLost)
      canvas.removeEventListener('webglcontextrestored', onContextRestored)
      window.removeEventListener('pointermove', onPointer)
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
          'absolute inset-0 size-full transition-opacity duration-1000',
          live ? 'opacity-100' : 'opacity-0',
        )}
      />
      <div ref={fadeLeft} aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0" />
      <div ref={fadeTop} aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0" />
      <div ref={fadeBottom} aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0" />

      {placed &&
        CITY_LABELS.map((label, i) => {
          const dir = compact ? label.compactDir : label.dir
          return (
            <a
              key={label.id}
              ref={(el) => {
                labelRefs.current[i] = el
                const point = labelPositions.current[i]
                if (el && point) el.style.transform = `translate3d(${point.x.toFixed(1)}px, ${point.y.toFixed(1)}px, 0)`
              }}
              href={label.href}
              className="group label-in absolute left-0 top-0 z-10 block size-0 outline-none"
              style={
                {
                  '--len': `${compact ? 16 : label.len}px`,
                  animationDelay: `${700 + i * 140}ms`,
                } as React.CSSProperties
              }
            >
              <span
                aria-hidden="true"
                className="absolute -left-[3px] -top-[3px] size-1.5 rounded-full bg-cool shadow-[0_0_12px_3px_rgb(207_224_255/0.55)]"
              />
              <span aria-hidden="true" className={cn('absolute', stem[dir])} />
              <span
                className={cn(
                  'absolute flex flex-col whitespace-nowrap rounded-xl border border-foreground/15 bg-background/95 shadow-[0_12px_32px_-12px_rgb(0_0_0/0.9)] transition-colors duration-300 group-hover:border-foreground/45 group-focus-visible:border-cool',
                  compact ? 'px-2.5 py-1.5' : 'gap-1 px-4 py-3',
                  compact ? compactCard[dir] : card[dir],
                )}
              >
                <span className={cn('eyebrow text-[0.625rem]', compact && 'sr-only')}>{label.caption}</span>
                <span className={cn('font-medium text-foreground', compact ? 'text-[0.6875rem]' : 'text-sm')}>
                  {compact ? label.short : label.title}
                </span>
              </span>
            </a>
          )
        })}
    </div>
  )
}
