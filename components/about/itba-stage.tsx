'use client'

import dynamic from 'next/dynamic'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { cn } from '@/lib/utils'

const ItbaCanvas = dynamic(() => import('./itba-canvas'), { ssr: false })

const mask: CSSProperties = {
  maskImage:
    'linear-gradient(to right, transparent 0%, #000 5%, #000 96%, transparent 100%), linear-gradient(to top, transparent 0%, #000 10%, #000 100%)',
  maskComposite: 'intersect',
  WebkitMaskImage:
    'linear-gradient(to right, transparent 0%, #000 5%, #000 96%, transparent 100%), linear-gradient(to top, transparent 0%, #000 10%, #000 100%)',
  WebkitMaskComposite: 'source-in',
}

function supportsWebGL() {
  try {
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('webgl2')
    if (!context) return false
    context.getExtension('WEBGL_lose_context')?.loseContext()
    return true
  } catch {
    return false
  }
}

export function ItbaStage({ className }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [near, setNear] = useState(false)
  const [visible, setVisible] = useState(false)
  const [started, setStarted] = useState(false)
  const [pageVisible, setPageVisible] = useState(true)
  const [reduced, setReduced] = useState(false)
  const [supported, setSupported] = useState(true)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    setSupported(supportsWebGL())

    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onMedia = () => setReduced(media.matches)
    onMedia()
    media.addEventListener('change', onMedia)

    const onPage = () => setPageVisible(document.visibilityState === 'visible')
    document.addEventListener('visibilitychange', onPage)

    const preload = new IntersectionObserver(([entry]) => entry.isIntersecting && setNear(true), {
      rootMargin: '900px 0px',
    })
    const watch = new IntersectionObserver(
      ([entry]) => {
        setVisible(entry.isIntersecting)
        if (entry.intersectionRatio >= 0.25) setStarted(true)
      },
      { threshold: [0, 0.25] },
    )
    preload.observe(el)
    watch.observe(el)
    return () => {
      media.removeEventListener('change', onMedia)
      document.removeEventListener('visibilitychange', onPage)
      preload.disconnect()
      watch.disconnect()
    }
  }, [])

  const live = supported && !failed
  const running = started && visible && pageVisible

  return (
    <div
      ref={ref}
      role="img"
      aria-label="Modelo tridimensional del edificio del ITBA que se construye solo: planos, estructura, losas, fachada y luces."
      className={cn('relative overflow-hidden', className)}
    >
      <div
        aria-hidden="true"
        className={cn(
          'blueprint absolute inset-0 transition-opacity duration-1000',
          ready && live ? 'opacity-0' : 'opacity-100',
        )}
        style={mask}
      />
      {near && live && (
        <div
          className={cn('absolute inset-0 transition-opacity duration-1000', ready ? 'opacity-100' : 'opacity-0')}
          style={mask}
        >
          <ItbaCanvas running={running} reduced={reduced} onReady={() => setReady(true)} onError={() => setFailed(true)} />
        </div>
      )}
      {!live && (
        <p className="eyebrow absolute inset-x-0 bottom-8 text-center text-muted-foreground">
          Vista 3D no disponible en este navegador
        </p>
      )}
    </div>
  )
}
