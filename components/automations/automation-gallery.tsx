'use client'

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import dynamic from 'next/dynamic'
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react'
import type { Automation } from '@/lib/site'
import { setInterest } from '@/lib/interest-store'
import { cn } from '@/lib/utils'
import { Poster } from './poster'

const AutomationCanvas = dynamic(() => import('./automation-canvas'), { ssr: false })

/** Time for the outgoing scene to fade and the track to settle before the next scene mounts. */
const SWAP_DELAY = 440
const SWIPE_MIN = 48

const pad = (n: number) => String(n).padStart(2, '0')

function supportsWebGL() {
  try {
    const canvas = document.createElement('canvas')
    // three r163+ renders only through WebGL2.
    const gl = canvas.getContext('webgl2')
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return !!gl
  } catch {
    return false
  }
}

/** Share of the stage (or of the viewport, when the stage is taller) that must be visible to play / to keep playing. */
const PLAY_FROM = 0.35
const PAUSE_BELOW = 0.15
const STAGE_THRESHOLDS = Array.from({ length: 21 }, (_, i) => i / 20)

export function AutomationGallery({ automations }: { automations: Automation[] }) {
  // `gen` increments on every selection so returning to a case always replays it from the start.
  const [selection, setSelection] = useState({ index: 0, gen: 0 })
  const [shown, setShown] = useState({ id: automations[0].id, gen: 0 })
  const [readyKey, setReadyKey] = useState<string | null>(null)
  const [mounted, setMounted] = useState(false)
  const [stageVisible, setStageVisible] = useState(false)
  const [stageEl, setStageEl] = useState<HTMLDivElement | null>(null)
  const [tabVisible, setTabVisible] = useState(true)
  const [webgl, setWebgl] = useState<boolean | null>(null)
  const [reduced, setReduced] = useState(false)
  const [offset, setOffset] = useState(0)
  const [slot, setSlot] = useState({ w: 0, h: 0 })

  const rootRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLUListElement>(null)
  const activeRef = useRef(0)
  const swipe = useRef<{ id: number; x: number; y: number } | null>(null)
  const last = automations.length - 1
  const active = selection.index
  const current = automations[active]
  const shownKey = `${shown.id}:${shown.gen}`
  const shownIndex = Math.max(0, automations.findIndex((a) => a.id === shown.id))
  const live = webgl === true && readyKey === shownKey && shown.id === current.id && shown.gen === selection.gen

  const go = useCallback(
    (index: number) => {
      const next = Math.min(last, Math.max(0, index))
      if (next === activeRef.current) return
      activeRef.current = next
      setSelection((s) => ({ index: next, gen: s.gen + 1 }))
    },
    [last],
  )

  // Environment: WebGL, reduced motion, tab visibility.
  useEffect(() => {
    setWebgl(supportsWebGL())
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const syncMotion = () => setReduced(media.matches)
    const syncTab = () => setTabVisible(!document.hidden)
    syncMotion()
    syncTab()
    media.addEventListener('change', syncMotion)
    document.addEventListener('visibilitychange', syncTab)
    return () => {
      media.removeEventListener('change', syncMotion)
      document.removeEventListener('visibilitychange', syncTab)
    }
  }, [])

  // Load the 3D chunk shortly before the section arrives.
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const near = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setMounted(true)
          near.disconnect()
        }
      },
      { rootMargin: '400px 0px' },
    )
    near.observe(root)
    return () => near.disconnect()
  }, [])

  // The scene clock only advances while the stage itself is properly in view, so the
  // timeline is not spent while the visual is still below the fold. Hysteresis avoids
  // stuttering at the threshold while scrolling.
  useEffect(() => {
    if (!stageEl) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        const span = Math.min(entry.boundingClientRect.height, window.innerHeight)
        const visible = span > 0 ? entry.intersectionRect.height / span : 0
        if (visible >= PLAY_FROM) setStageVisible(true)
        else if (visible < PAUSE_BELOW) setStageVisible(false)
      },
      { threshold: STAGE_THRESHOLDS },
    )
    observer.observe(stageEl)
    return () => {
      observer.disconnect()
      setStageVisible(false)
    }
  }, [stageEl])

  // Track offset follows the active card; the canvas overlay matches the visual slot.
  useLayoutEffect(() => {
    const track = trackRef.current
    if (!track) return
    const measure = () => {
      const card = track.children[activeRef.current] as HTMLElement | undefined
      const visual = card?.querySelector<HTMLElement>('[data-visual]')
      if (card) setOffset(card.offsetLeft)
      if (visual) setSlot({ w: visual.offsetWidth, h: visual.offsetHeight })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(track)
    const visual = (track.children[active] as HTMLElement | undefined)?.querySelector<HTMLElement>('[data-visual]')
    if (visual) observer.observe(visual)
    return () => observer.disconnect()
  }, [active])

  // Swap the scene once the outgoing one has faded and the track has moved.
  useEffect(() => {
    if (selection.gen === shown.gen) return
    const id = automations[selection.index].id
    const timer = window.setTimeout(() => setShown({ id, gen: selection.gen }), SWAP_DELAY)
    return () => window.clearTimeout(timer)
  }, [selection, automations, shown.gen])

  // Sideways trackpad gestures move one case; vertical scrolling is untouched.
  useEffect(() => {
    const root = trackRef.current
    if (!root) return
    let travelled = 0
    let lockedUntil = 0
    let lastEvent = 0
    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return
      event.preventDefault()
      const now = performance.now()
      if (now - lastEvent > 160) travelled = 0
      lastEvent = now
      if (now < lockedUntil) {
        lockedUntil = Math.max(lockedUntil, now + 140)
        return
      }
      travelled += event.deltaX
      if (Math.abs(travelled) > 50) {
        go(activeRef.current + Math.sign(travelled))
        travelled = 0
        lockedUntil = now + 700
      }
    }
    root.addEventListener('wheel', onWheel, { passive: false })
    return () => root.removeEventListener('wheel', onWheel)
  }, [go])

  const onReady = useCallback((key: string) => setReadyKey(key), [])
  const onError = useCallback(() => setWebgl(false), [])

  function onPointerDown(event: PointerEvent<HTMLUListElement>) {
    if (event.pointerType === 'mouse') return
    swipe.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
  }

  function onPointerUp(event: PointerEvent<HTMLUListElement>) {
    const start = swipe.current
    swipe.current = null
    if (!start || start.id !== event.pointerId) return
    const dx = event.clientX - start.x
    const dy = event.clientY - start.y
    if (Math.abs(dx) > SWIPE_MIN && Math.abs(dx) > Math.abs(dy) * 1.3) go(activeRef.current - Math.sign(dx))
  }

  function onKeyDown(event: React.KeyboardEvent) {
    const target =
      event.key === 'ArrowRight'
        ? active + 1
        : event.key === 'ArrowLeft'
          ? active - 1
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? last
              : null
    if (target === null) return
    event.preventDefault()
    go(target)
  }

  return (
    <div
      ref={rootRef}
      role="group"
      aria-roledescription="carrusel"
      aria-label="Ejemplos de automatización"
      onKeyDown={onKeyDown}
      className="container-x flex flex-col gap-6"
    >
      <div className="flex items-center justify-between gap-6">
        <p className="flex items-center gap-4 text-sm">
          <span className="font-mono tabular-nums">
            <span className="text-base text-foreground">{pad(active + 1)}</span>
            <span className="text-muted-foreground"> / {pad(automations.length)}</span>
          </span>
          <span aria-hidden="true" className="h-4 w-px bg-border" />
          <span key={current.id} className="label-in text-foreground/90">
            {current.name}
          </span>
        </p>
        <div className="flex items-center gap-2">
          <ArrowButton label="Caso anterior" disabled={active === 0} onClick={() => go(active - 1)}>
            <ArrowLeft className="size-4" aria-hidden="true" />
          </ArrowButton>
          <ArrowButton label="Caso siguiente" disabled={active === last} onClick={() => go(active + 1)}>
            <ArrowRight className="size-4" aria-hidden="true" />
          </ArrowButton>
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {`Caso ${active + 1} de ${automations.length}: ${current.name}. ${current.title}`}
      </p>

      <div data-motion="0.08@1 0.5@0.48" className="aperture relative">
        <ul
          ref={trackRef}
          className="automation-track flex gap-4 lg:gap-5"
          style={{ transform: `translate3d(${-offset}px, 0, 0)` }}
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerCancel={() => {
            swipe.current = null
          }}
        >
          {automations.map((item, index) => {
            const isActive = index === active
            return (
              <li
                key={item.id}
                aria-hidden={isActive ? undefined : true}
                onClick={isActive ? undefined : () => go(index)}
                className={cn(
                  'automation-card grid shrink-0 overflow-hidden rounded-2xl border bg-card transition-[opacity,border-color] duration-700 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]',
                  isActive ? 'border-foreground/14' : 'cursor-pointer border-foreground/8 opacity-40 hover:opacity-60',
                )}
              >
                <div data-visual className="relative aspect-[5/4] sm:aspect-[16/10] lg:aspect-auto lg:min-h-[28rem]">
                  {/* Never show an unrelated illustration during normal loading or scene changes. */}
                  {webgl === false && isActive ? (
                    <Poster automation={item} />
                  ) : (
                    <div aria-hidden="true" className="automation-backdrop absolute inset-0" />
                  )}
                  <VisualLabels automation={item} index={index} hidden={isActive && live} />
                </div>
                <div className="flex flex-col justify-center gap-4 border-t border-border p-6 sm:p-8 lg:border-l lg:border-t-0 lg:p-10">
                  <p className="eyebrow">{item.area} · Ejemplo</p>
                  <h3 className="display text-[clamp(1.75rem,3.2vw,2.75rem)]">{item.title}</h3>
                  <p className="max-w-sm text-base leading-relaxed text-muted-foreground text-pretty">{item.description}</p>
                  <a
                    href="#contacto"
                    tabIndex={isActive ? 0 : -1}
                    onClick={() => setInterest(`Automatización: ${item.name}`)}
                    className="mt-2 inline-flex w-fit items-center gap-1 border-b border-foreground/40 pb-0.5 text-sm font-medium transition-colors hover:border-foreground"
                  >
                    Consultar esta solución
                    <ArrowUpRight className="size-3.5" aria-hidden="true" />
                  </a>
                </div>
              </li>
            )
          })}
        </ul>

        {webgl && mounted && slot.w > 0 && (
          <div
            ref={setStageEl}
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute left-0 top-0 overflow-hidden rounded-tl-2xl transition-opacity duration-200 max-lg:rounded-tr-2xl lg:rounded-bl-2xl',
              live ? 'opacity-100' : 'opacity-0',
            )}
            style={{ width: slot.w, height: slot.h }}
          >
            <AutomationCanvas
              sceneId={shown.id}
              playKey={shownKey}
              running={stageVisible && tabVisible && live}
              reduced={reduced}
              onReady={onReady}
              onError={onError}
            />
            <VisualLabels automation={automations[shownIndex]} index={shownIndex} />
          </div>
        )}
      </div>

      <div className="flex flex-col gap-4 pt-2 sm:flex-row sm:items-center sm:justify-between">
        <ol className="flex items-center gap-1.5">
          {automations.map((item, index) => {
            const isActive = index === active
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => go(index)}
                  aria-current={isActive ? 'true' : undefined}
                  aria-label={`Caso ${index + 1} de ${automations.length}: ${item.name}`}
                  className="group/dot block py-3"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      'block h-0.5 rounded-full transition-all duration-500',
                      isActive ? 'w-12 bg-foreground' : 'w-7 bg-foreground/20 group-hover/dot:bg-foreground/50 sm:w-10',
                    )}
                  />
                </button>
              </li>
            )
          })}
        </ol>
        <p className="text-sm text-muted-foreground">Ejemplos ilustrativos, no casos de clientes.</p>
      </div>
    </div>
  )
}

function VisualLabels({ automation, index, hidden }: { automation: Automation; index: number; hidden?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={cn('pointer-events-none absolute inset-0 flex flex-col justify-between p-5 sm:p-6', hidden && 'invisible')}
    >
      <p className="eyebrow text-[0.625rem] text-foreground/70">
        {pad(index + 1)} / {automation.area}
      </p>
      <p className="flex items-center gap-4 font-mono text-[0.625rem] uppercase tracking-[0.16em] text-muted-foreground">
        <span className="shrink-0">{automation.before}</span>
        <span className="h-px flex-1 bg-foreground/15" />
        <span className="shrink-0 text-foreground/80">{automation.after}</span>
      </p>
    </div>
  )
}

function ArrowButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string
  disabled: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-disabled={disabled}
      onClick={disabled ? undefined : onClick}
      className={cn(
        'inline-flex size-11 items-center justify-center rounded-full border transition-colors',
        disabled
          ? 'cursor-default border-foreground/10 text-muted-foreground/40'
          : 'border-foreground/20 hover:border-foreground/60',
      )}
    >
      {children}
    </button>
  )
}
