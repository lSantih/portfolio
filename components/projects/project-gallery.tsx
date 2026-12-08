'use client'

import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, Maximize2, MoveHorizontal } from 'lucide-react'
import type { Project } from '@/lib/site'
import { cn } from '@/lib/utils'
import { BrowserFrame } from './browser-frame'
import { ProjectPreview } from './previews'
import { ProjectCaseModal } from './project-case-modal'

/** Distance between neighbouring cards as a share of card width. Mirrors .gallery-card in globals.css. */
const CARD_STEP = 0.84
const DRAG_THRESHOLD = 8

type Drag = {
  pointerId: number
  startX: number
  lastX: number
  lastTime: number
  velocity: number
  step: number
  position: number
  moved: boolean
}

const pad = (n: number) => String(n).padStart(2, '0')

export function ProjectGallery({ projects }: { projects: Project[] }) {
  const [active, setActive] = useState(0)
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const activeRef = useRef(0)
  const drag = useRef<Drag | null>(null)
  const suppressClick = useRef(false)
  const last = projects.length - 1
  const project = projects[active]

  const go = useCallback(
    (index: number) => {
      const next = Math.min(last, Math.max(0, index))
      activeRef.current = next
      stageRef.current?.style.setProperty('--p', String(next))
      setActive(next)
    },
    [last],
  )

  // Keep keyboard focus on the card in front when it changes under the user.
  useEffect(() => {
    const stage = stageRef.current
    if (stage?.contains(document.activeElement)) {
      stage.querySelector<HTMLElement>('[data-active="true"] button')?.focus({ preventScroll: true })
    }
  }, [active])

  // Sideways trackpad swipes move one project at a time; vertical scrolling is left alone.
  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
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
        lockedUntil = now + 600
      }
    }
    stage.addEventListener('wheel', onWheel, { passive: false })
    return () => stage.removeEventListener('wheel', onWheel)
  }, [go])

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    const card = event.currentTarget.querySelector<HTMLElement>('[data-card]')
    drag.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      lastX: event.clientX,
      lastTime: event.timeStamp,
      velocity: 0,
      step: (card?.offsetWidth ?? 640) * CARD_STEP,
      position: activeRef.current,
      moved: false,
    }
    suppressClick.current = false
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const state = drag.current
    if (!state || state.pointerId !== event.pointerId) return
    const dx = event.clientX - state.startX
    if (!state.moved) {
      if (Math.abs(dx) < DRAG_THRESHOLD) return
      state.moved = true
      event.currentTarget.setPointerCapture(event.pointerId)
      event.currentTarget.dataset.dragging = 'true'
    }
    state.velocity = (event.clientX - state.lastX) / Math.max(1, event.timeStamp - state.lastTime)
    state.lastX = event.clientX
    state.lastTime = event.timeStamp

    let position = activeRef.current - dx / state.step
    if (position < 0) position *= 0.3
    if (position > last) position = last + (position - last) * 0.3
    state.position = position
    event.currentTarget.style.setProperty('--p', position.toFixed(4))
  }

  function endDrag(event: PointerEvent<HTMLDivElement>, cancelled: boolean) {
    const state = drag.current
    if (!state || state.pointerId !== event.pointerId) return
    drag.current = null
    if (!state.moved) return

    delete event.currentTarget.dataset.dragging
    suppressClick.current = true
    window.setTimeout(() => {
      suppressClick.current = false
    }, 80)

    const start = activeRef.current
    const projected = state.position - (state.velocity * 180) / state.step
    const travel = projected - start
    go(!cancelled && Math.abs(travel) > 0.18 ? start + Math.sign(travel) : start)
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
      role="group"
      aria-roledescription="carrusel"
      aria-label="Proyectos web"
      onKeyDown={onKeyDown}
      className="flex flex-col gap-6"
    >
      <div className="container-x flex items-center justify-between gap-6">
        <p className="eyebrow tabular-nums">
          Proyecto / {pad(active + 1)}
          <span className="text-muted-foreground/50"> — {pad(projects.length)}</span>
        </p>
        <p className="flex items-center gap-2.5 text-sm text-muted-foreground">
          Deslizá para explorar
          <MoveHorizontal className="size-4" aria-hidden="true" />
        </p>
      </div>

      <div
        ref={stageRef}
        data-motion="0.12@1 0.5@0.5"
        className="gallery-stage cursor-grab py-2"
        style={{ '--p': active } as CSSProperties}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(event) => endDrag(event, false)}
        onPointerCancel={(event) => endDrag(event, true)}
        onClickCapture={(event) => {
          if (!suppressClick.current) return
          suppressClick.current = false
          event.preventDefault()
          event.stopPropagation()
        }}
      >
        <ul className="gallery-track">
          {projects.map((item, index) => {
            const isActive = index === active
            return (
              <li
                key={item.id}
                data-card
                data-active={isActive}
                aria-hidden={isActive ? undefined : true}
                className="gallery-card group/card"
                style={{ '--i': index } as CSSProperties}
              >
                <BrowserFrame
                  project={item}
                  className={cn(
                    'shadow-[0_50px_100px_-40px_rgb(0_0_0/0.9)] transition-shadow duration-500',
                    isActive && 'group-has-[:focus-visible]/card:ring-2 group-has-[:focus-visible]/card:ring-ring',
                  )}
                >
                  <ProjectPreview project={item} live={isActive} />
                </BrowserFrame>
                <span aria-hidden="true" className="gallery-shade pointer-events-none absolute inset-0 rounded-xl bg-background" />
                <button
                  type="button"
                  tabIndex={isActive ? 0 : -1}
                  aria-haspopup={isActive ? 'dialog' : undefined}
                  onClick={() => (isActive ? setExpandedIndex(index) : go(index))}
                  className={cn(
                    'absolute inset-0 rounded-xl focus-visible:outline-none',
                    isActive ? 'cursor-zoom-in' : 'cursor-pointer',
                  )}
                >
                  <span className="sr-only">
                    {isActive ? `Ampliar el proyecto ${item.name}` : `Ir al proyecto ${item.name}`}
                  </span>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-4 right-4 hidden items-center gap-2 rounded-full bg-background/90 px-3.5 py-2 text-xs font-medium text-foreground opacity-0 backdrop-blur-sm transition-opacity duration-300 group-hover/card:opacity-100 group-has-[:focus-visible]/card:opacity-100 md:inline-flex"
                    >
                      <Maximize2 className="size-3.5" />
                      Ampliar
                    </span>
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      <div className="container-x flex flex-col gap-8 pt-4 lg:flex-row lg:items-end lg:justify-between lg:gap-16">
        <div aria-live="polite" className="order-2 lg:order-1">
          <div key={project.id} className="label-in flex flex-col items-start gap-3">
            <p className="eyebrow">{project.kind}</p>
            <h3 className="text-2xl font-medium tracking-tight">{project.name}</h3>
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground text-pretty">{project.summary}</p>
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => setExpandedIndex(active)}
              className="mt-2 inline-flex cursor-pointer items-center gap-1 border-b border-foreground/40 pb-0.5 text-sm font-medium transition-colors hover:border-foreground"
            >
              Ver proyecto
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="order-1 flex items-center justify-between gap-8 lg:order-2 lg:justify-end">
          <ol className="flex items-stretch gap-1 sm:gap-2">
            {projects.map((item, index) => {
              const isActive = index === active
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => go(index)}
                    aria-current={isActive ? 'true' : undefined}
                    aria-label={`Proyecto ${index + 1} de ${projects.length}: ${item.name}`}
                    className={cn(
                      'group/dot flex flex-col gap-2.5 py-2 text-left transition-colors',
                      isActive ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        'h-px w-9 transition-all duration-500 sm:w-full sm:min-w-16',
                        isActive ? 'bg-foreground' : 'bg-foreground/20 group-hover/dot:bg-foreground/50',
                      )}
                    />
                    <span aria-hidden="true" className="hidden pr-4 font-mono text-[0.6875rem] uppercase tracking-[0.16em] sm:block">
                      {item.name}
                    </span>
                  </button>
                </li>
              )
            })}
          </ol>

          <div className="flex items-center gap-2">
            <ArrowButton label="Proyecto anterior" disabled={active === 0} onClick={() => go(active - 1)}>
              <ArrowLeft className="size-4" aria-hidden="true" />
            </ArrowButton>
            <ArrowButton label="Proyecto siguiente" disabled={active === last} onClick={() => go(active + 1)}>
              <ArrowRight className="size-4" aria-hidden="true" />
            </ArrowButton>
          </div>
        </div>
      </div>

      <ProjectCaseModal
        projects={projects}
        openIndex={expandedIndex}
        onClose={() => setExpandedIndex(null)}
        onSelectIndex={(next) => {
          go(next)
          setExpandedIndex(next)
        }}
      />
    </div>
  )
}

/** Stays focusable at the ends of the row so keyboard users do not lose their place. */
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
