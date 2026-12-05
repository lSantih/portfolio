'use client'

import { useEffect } from 'react'

/*
 * Scroll-linked progress for every element that opts in:
 *
 *   data-motion="0@0.95 0@0.6"    writes --scroll, 0 → 1 while the element arrives
 *   data-motion-exit="0@0 1@0"    writes --exit,   0 → 1 while it leaves
 *
 * Each pair reads "anchor@line": the point at `anchor` of the element's height
 * meeting the line at `line` of the viewport's height. Progress starts at the
 * first pair and completes at the second.
 *
 * Positions come from layout offsets, so transforms driven by the progress never
 * feed back into it and a frame costs a single scrollY read. Values ease toward
 * their target, which keeps stepped wheel input fluid without touching the
 * scroll itself.
 */

const SOURCES = [
  { attribute: 'data-motion', property: '--scroll', arrives: true },
  { attribute: 'data-motion-exit', property: '--exit', arrives: false },
] as const

const SETTLE_MS = 200
const TITLE_SETTLE_MS = 240
const HEADER_CLEARANCE = 68
const AT_REST = 0.0005
/** Shortest stretch of scroll an arrival may be squeezed into at the end of the page. */
const MIN_SPAN = 0.3

type Edge = { anchor: number; line: number }

type Track = {
  el: HTMLElement
  property: string
  arrives: boolean
  from: Edge
  to: Edge
  start: number
  end: number
  value: number
  written: string
  /** Optional minimum full-range duration, only while the heading is visible. */
  pace: number
  heading: HTMLElement | null
  headingTop: number
  headingBottom: number
}

function parseEdges(spec: string | null): [Edge, Edge] | null {
  const edges = (spec ?? '')
    .trim()
    .split(/\s+/)
    .map((part) => {
      const [anchor, line] = part.split('@').map(Number)
      return { anchor, line }
    })
  if (edges.length !== 2 || edges.some((edge) => !Number.isFinite(edge.anchor) || !Number.isFinite(edge.line))) {
    return null
  }
  return [edges[0], edges[1]]
}

function layoutTop(el: HTMLElement) {
  let top = 0
  let node: HTMLElement | null = el
  while (node) {
    top += node.offsetTop
    const parent = node.offsetParent as HTMLElement | null
    if (parent) top += parent.clientTop
    node = parent
  }
  return top
}

function run() {
  const tracks: Track[] = []
  for (const source of SOURCES) {
    document.querySelectorAll<HTMLElement>(`[${source.attribute}]`).forEach((el) => {
      const edges = parseEdges(el.getAttribute(source.attribute))
      if (!edges) return
      const pace = source.arrives ? Number(el.getAttribute('data-motion-pace') ?? 0) : 0
      const heading = pace > 0 ? el.querySelector<HTMLElement>('h2') : null
      tracks.push({
        el,
        property: source.property,
        arrives: source.arrives,
        from: edges[0],
        to: edges[1],
        start: 0,
        end: 1,
        value: 0,
        written: '',
        pace: Number.isFinite(pace) && heading ? Math.max(0, pace) : 0,
        heading,
        headingTop: 0,
        headingBottom: 0,
      })
    })
  }

  let frame = 0
  let previous = 0

  const targetOf = (track: Track, y: number) => {
    const span = track.end - track.start
    if (span <= 0) return y >= track.end ? 1 : 0
    return Math.min(1, Math.max(0, (y - track.start) / span))
  }

  const write = (track: Track) => {
    const text = track.value.toFixed(4)
    if (text === track.written) return
    track.written = text
    track.el.style.setProperty(track.property, text)
  }

  const measure = () => {
    const viewport = window.innerHeight
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - viewport)
    for (const track of tracks) {
      if (!track.el.offsetParent) continue
      const top = layoutTop(track.el)
      const height = track.el.offsetHeight
      let start = top + track.from.anchor * height - track.from.line * viewport
      let end = top + track.to.anchor * height - track.to.line * viewport
      // Content near the end of the page must still be able to finish arriving.
      if (track.arrives && end > maxScroll) {
        const span = end - start
        end = maxScroll
        start = Math.min(start, end - Math.min(span, viewport * MIN_SPAN))
      }
      track.start = start
      track.end = end
      if (track.heading) {
        track.headingTop = layoutTop(track.heading)
        track.headingBottom = track.headingTop + track.heading.offsetHeight
      }
    }
  }

  const step = (now: number) => {
    frame = 0
    const elapsed = previous ? Math.min(64, now - previous) : 16
    previous = now
    const ease = 1 - Math.exp(-elapsed / SETTLE_MS)
    const titleEase = 1 - Math.exp(-elapsed / TITLE_SETTLE_MS)
    const y = window.scrollY
    const viewport = window.innerHeight
    let moving = false
    for (const track of tracks) {
      const delta = targetOf(track, y) - track.value
      if (Math.abs(delta) < AT_REST) {
        track.value += delta
      } else if (track.pace > 0) {
        // A fast wheel gesture must not skip an entire typographic sequence.
        // Only pace headings on screen; skipped/offscreen ones synchronize
        // immediately so no animation backlog follows the visitor.
        const visible = track.headingBottom > y + HEADER_CLEARANCE && track.headingTop < y + viewport
        if (!visible) {
          track.value += delta
        } else {
          const increment = Math.min(Math.abs(delta) * titleEase, elapsed / track.pace)
          track.value += Math.sign(delta) * increment
          moving = true
        }
      } else {
        track.value += delta * ease
        moving = true
      }
      write(track)
    }
    if (moving) frame = requestAnimationFrame(step)
    else previous = 0
  }

  const request = () => {
    if (!frame) frame = requestAnimationFrame(step)
  }

  const remeasure = () => {
    measure()
    request()
  }

  measure()
  // The first paint lands on the current position instead of easing in from zero.
  const y = window.scrollY
  for (const track of tracks) {
    track.value = targetOf(track, y)
    write(track)
  }

  const observer = new ResizeObserver(remeasure)
  observer.observe(document.body)
  window.addEventListener('scroll', request, { passive: true })
  window.addEventListener('resize', remeasure)

  return () => {
    cancelAnimationFrame(frame)
    observer.disconnect()
    window.removeEventListener('scroll', request)
    window.removeEventListener('resize', remeasure)
    for (const track of tracks) track.el.style.removeProperty(track.property)
  }
}

export function ScrollMotion() {
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    let stop: (() => void) | null = null
    const sync = () => {
      stop?.()
      stop = media.matches ? null : run()
    }
    sync()
    media.addEventListener('change', sync)
    return () => {
      media.removeEventListener('change', sync)
      stop?.()
    }
  }, [])

  return null
}
