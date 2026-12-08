'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  Columns2,
  ExternalLink,
  Monitor,
  Smartphone,
  X,
} from 'lucide-react'
import { navigateToContactWithInterest } from '@/lib/interest-store'
import { buildWhatsappUrl, pricing, type Project } from '@/lib/site'
import { cn } from '@/lib/utils'
import { WhatsappIcon } from '../whatsapp-icon'
import { BrowserFrame } from './browser-frame'
import { ProjectPreview } from './previews'

type StageView = 'split' | 'desktop' | 'mobile'

const pad = (n: number) => String(n).padStart(2, '0')

function PhoneFrame({
  project,
  className,
}: {
  project: Project
  className?: string
}) {
  return (
    <div
      className={cn(
        'project-frame flex flex-col overflow-hidden rounded-[2rem] bg-secondary p-2 ring-1 ring-foreground/15 shadow-[0_24px_60px_-20px_rgb(0_0_0/0.85)]',
        project.status === 'concepto' && `concept-${project.id}`,
        className,
      )}
    >
      {/* Minimal phone top speaker bar */}
      <div className="flex h-6 shrink-0 items-center justify-center rounded-t-[1.5rem] bg-c-panel px-4">
        <span aria-hidden="true" className="h-1 w-12 rounded-full bg-c-ink/20" />
      </div>

      {/* Narrow @container (< 36rem) triggers the real mobile layout of coded previews */}
      <div
        tabIndex={0}
        role="group"
        aria-label={`Vista móvil de ${project.name}, desplazable`}
        className="@container relative max-h-[28rem] flex-1 overflow-y-auto overscroll-contain rounded-b-[1.5rem] bg-c-bg scrollbar-none"
      >
        <ProjectPreview project={project} expanded live viewport="mobile" />
      </div>
    </div>
  )
}

export function ProjectCaseModal({
  projects,
  openIndex,
  onClose,
  onSelectIndex,
}: {
  projects: Project[]
  openIndex: number | null
  onClose: () => void
  onSelectIndex: (nextIndex: number) => void
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const scrollerRef = useRef<HTMLDivElement>(null)
  const [view, setView] = useState<StageView>('split')

  const isOpen = openIndex !== null && openIndex >= 0 && openIndex < projects.length
  const project = isOpen ? projects[openIndex] : null

  const matchedPlan = useMemo(
    () => (project ? pricing.find((p) => p.name === project.interest) : undefined),
    [project],
  )
  const priceLabel = matchedPlan ? `${matchedPlan.priceRange} ${matchedPlan.currency}` : undefined

  // Sync native <dialog> top-layer modal & lock background scroll cleanly.
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (isOpen) {
      if (!dialog.open) {
        dialog.showModal()
      }
      const prevOverflow = document.documentElement.style.overflow
      document.documentElement.style.overflow = 'hidden'
      return () => {
        document.documentElement.style.overflow = prevOverflow
      }
    }

    if (dialog.open) {
      dialog.close()
    }
  }, [isOpen])

  // Scroll back to top of the case study when switching between projects.
  useEffect(() => {
    if (!isOpen) return
    scrollerRef.current?.scrollTo({ top: 0, behavior: 'auto' })
  }, [openIndex, isOpen])

  // Allow Left / Right arrows to step through projects inside the modal.
  useEffect(() => {
    if (!isOpen || openIndex === null) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return
      const tag = (event.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      if (event.key === 'ArrowLeft' && openIndex > 0) {
        event.preventDefault()
        onSelectIndex(openIndex - 1)
      } else if (event.key === 'ArrowRight' && openIndex < projects.length - 1) {
        event.preventDefault()
        onSelectIndex(openIndex + 1)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isOpen, openIndex, onSelectIndex, projects.length])

  if (!project || openIndex === null) {
    return <dialog ref={dialogRef} onClose={onClose} className="hidden" />
  }

  const cs = project.caseStudy
  const sector = cs?.sector ?? project.tags[0] ?? 'Proyecto digital'
  const headline = cs?.headline ?? project.summary
  const challenge =
    cs?.challenge ??
    'Muchas marcas pierden oportunidades comerciales con sitios lentos o confusos que no transmiten el valor real de su trabajo.'
  const solution = cs?.solution ?? project.detail
  const decisions =
    cs?.decisions ??
    project.highlights.map((h, i) => ({
      title: `Clave ${pad(i + 1)}`,
      description: h,
    }))
  const deliverables = cs?.deliverables ?? [
    'Diseño visual y arquitectura de contenidos a medida',
    'Desarrollo responsive optimizado para mobile y desktop',
    'SEO técnico inicial y tiempos de carga ágiles',
    'Integración directa con WhatsApp o canales comerciales',
  ]

  const whatsappHref = buildWhatsappUrl(
    `Hola! Estuve viendo el proyecto "${project.name}" en tu portfolio y me gustaría consultar por una solución similar (${project.interest}${priceLabel ? `, ${priceLabel}` : ''}).`,
  )

  const handleGoToQuote = () => {
    const targetInterest = project.interest
    onClose()
    window.setTimeout(() => {
      navigateToContactWithInterest(targetInterest)
    }, 60)
  }

  const hasPrev = openIndex > 0
  const hasNext = openIndex < projects.length - 1

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="case-modal-title"
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose()
      }}
      className="fixed inset-0 z-50 m-0 h-dvh max-h-none w-screen max-w-none bg-background/82 p-0 text-foreground backdrop-blur-md backdrop:bg-transparent sm:p-4 lg:p-6"
    >
      <div className="mx-auto flex h-full max-w-[82rem] flex-col overflow-hidden border-foreground/[0.12] bg-surface shadow-[0_32px_96px_-24px_rgb(0_0_0/0.9),inset_0_1px_0_rgb(238_237_233/0.08)] sm:rounded-2xl sm:border">
        {/* Sticky Top Command Bar */}
        <header className="flex h-15 shrink-0 items-center justify-between gap-3 border-b border-border bg-surface/95 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={!hasPrev}
                onClick={() => hasPrev && onSelectIndex(openIndex - 1)}
                aria-label="Proyecto anterior"
                className={cn(
                  'inline-flex size-8 items-center justify-center rounded-full border transition-colors',
                  hasPrev
                    ? 'cursor-pointer border-foreground/15 text-foreground hover:border-foreground/45'
                    : 'cursor-default border-foreground/8 text-muted-foreground/35',
                )}
              >
                <ArrowLeft className="size-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                disabled={!hasNext}
                onClick={() => hasNext && onSelectIndex(openIndex + 1)}
                aria-label="Proyecto siguiente"
                className={cn(
                  'inline-flex size-8 items-center justify-center rounded-full border transition-colors',
                  hasNext
                    ? 'cursor-pointer border-foreground/15 text-foreground hover:border-foreground/45'
                    : 'cursor-default border-foreground/8 text-muted-foreground/35',
                )}
              >
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </button>
            </div>

            <span className="eyebrow tabular-nums">
              {pad(openIndex + 1)} / {pad(projects.length)}
            </span>

            <span aria-hidden="true" className="hidden h-3.5 w-px bg-border sm:inline-block" />

            <span className="hidden truncate text-sm font-medium text-foreground sm:inline">
              {project.name}
            </span>

            <span
              className={cn(
                'hidden rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.15em] md:inline-flex',
                project.status === 'publicado'
                  ? 'border-warm/40 bg-warm/10 text-warm'
                  : 'border-border bg-card text-muted-foreground',
              )}
            >
              {project.status === 'publicado' ? 'Publicado' : 'Caso conceptual'}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            {project.status === 'publicado' && project.href && (
              <a
                href={project.href}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden h-9 items-center gap-1.5 rounded-lg border border-foreground/15 px-3 text-xs font-medium text-foreground transition-colors hover:border-foreground/45 sm:inline-flex"
              >
                Visitar sitio
                <ExternalLink className="size-3.5" aria-hidden="true" />
              </a>
            )}

            {whatsappHref && (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="group/topcta hidden h-9 items-center gap-2 rounded-lg bg-primary px-3.5 text-xs font-semibold tracking-[-0.01em] text-primary-foreground transition-all hover:bg-primary/90 sm:inline-flex"
              >
                <WhatsappIcon className="size-3.5" />
                Quiero algo similar
                <ArrowUpRight
                  className="size-3.5 transition-transform duration-200 group-hover/topcta:translate-x-0.5 group-hover/topcta:-translate-y-0.5"
                  strokeWidth={2.25}
                  aria-hidden="true"
                />
              </a>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar vista de proyecto"
              className="inline-flex size-9 cursor-pointer items-center justify-center rounded-lg border border-foreground/15 text-muted-foreground transition-colors hover:border-foreground/45 hover:text-foreground"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* Scrollable Case Study Content */}
        <div
          ref={scrollerRef}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-8 sm:px-8 sm:py-10 lg:px-12 lg:py-12"
        >
          <div key={project.id} className="label-in mx-auto flex max-w-6xl flex-col gap-12 lg:gap-16">
            {/* 1. Executive Commercial Pitch Header */}
            <section className="flex flex-col gap-8">
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center gap-2.5">
                  <p className="eyebrow text-warm">{sector}</p>
                  <span aria-hidden="true" className="text-border">
                    ·
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {project.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full border border-border bg-card px-2.5 py-0.5 text-xs text-muted-foreground"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="grid gap-4 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:items-baseline lg:gap-10">
                  <h2
                    id="case-modal-title"
                    className="display text-[clamp(2.4rem,5vw,4.25rem)]"
                  >
                    {project.name}
                  </h2>
                  <p className="text-lg font-medium leading-snug tracking-tight text-foreground/92 text-pretty sm:text-2xl">
                    {headline}
                  </p>
                </div>
              </div>

              {/* Metadata anchor strip */}
              <dl className="grid gap-4 rounded-xl border border-border bg-card/70 p-4 sm:grid-cols-3 sm:p-5">
                <div className="flex flex-col gap-1">
                  <dt className="eyebrow text-[10px]">Tipo de solución</dt>
                  <dd className="text-sm font-medium text-foreground">
                    {project.kind.replace(/\s*·\s*Concepto$/i, '')}
                  </dd>
                </div>
                <div className="flex flex-col gap-1 border-t border-border pt-3 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
                  <dt className="eyebrow text-[10px]">Plan recomendado</dt>
                  <dd className="flex items-baseline gap-2 text-sm font-medium text-warm">
                    <span>{project.interest}</span>
                    {priceLabel && (
                      <span className="font-mono text-xs text-muted-foreground">
                        · {priceLabel}
                      </span>
                    )}
                  </dd>
                </div>
                <div className="flex flex-col gap-1 border-t border-border pt-3 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
                  <dt className="eyebrow text-[10px]">Experiencia</dt>
                  <dd className="text-sm font-medium text-foreground">
                    Diseño responsive Web &amp; Mobile
                  </dd>
                </div>
              </dl>
            </section>

            {/* 2. Interactive Desktop + Mobile Showcase */}
            <section aria-label="Vistas del proyecto" className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-muted-foreground">
                  Podés desplazarte dentro de las pantallas para recorrer la página completa.
                </p>

                <div
                  role="group"
                  aria-label="Modo de visualización"
                  className="inline-flex items-center gap-1 rounded-full border border-border bg-card p-1"
                >
                  <button
                    type="button"
                    onClick={() => setView('split')}
                    aria-pressed={view === 'split'}
                    className={cn(
                      ' hidden h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors lg:inline-flex',
                      view === 'split'
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    <Columns2 className="size-3.5" aria-hidden="true" />
                    Web + Mobile
                  </button>
                  <button
                    type="button"
                    onClick={() => setView('desktop')}
                    aria-pressed={view === 'desktop'}
                    className={cn(
                      'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors',
                      view === 'desktop'
                        ? 'bg-primary text-primary-foreground'
                        : view === 'split'
                          ? 'bg-primary text-primary-foreground lg:bg-transparent lg:text-muted-foreground lg:hover:text-foreground'
                          : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    <Monitor className="size-3.5" aria-hidden="true" />
                    Escritorio
                  </button>
                  <button
                    type="button"
                    onClick={() => setView('mobile')}
                    aria-pressed={view === 'mobile'}
                    className={cn(
                      'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors',
                      view === 'mobile'
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    <Smartphone className="size-3.5" aria-hidden="true" />
                    Mobile
                  </button>
                </div>
              </div>

              {view === 'mobile' ? (
                <div className="flex justify-center rounded-2xl border border-border bg-background/60 px-4 py-8 sm:py-10">
                  <PhoneFrame project={project} className="w-full max-w-[22.5rem]" />
                </div>
              ) : view === 'desktop' ? (
                <BrowserFrame
                  project={project}
                  scrollable
                  className="max-h-[38rem] shadow-[0_28px_70px_-28px_rgb(0_0_0/0.85)]"
                >
                  <ProjectPreview project={project} expanded live viewport="desktop" />
                </BrowserFrame>
              ) : (
                <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_19.5rem] lg:items-stretch">
                  <BrowserFrame
                    project={project}
                    scrollable
                    className="lg:max-h-[33rem] shadow-[0_28px_70px_-28px_rgb(0_0_0/0.85)]"
                  >
                    <ProjectPreview project={project} expanded live viewport="desktop" />
                  </BrowserFrame>
                  <PhoneFrame project={project} className="hidden lg:flex lg:max-h-[33rem]" />
                </div>
              )}
            </section>

            {/* 3. Diagnóstico vs. Solución Comercial */}
            <section aria-label="Diagnóstico y solución" className="grid gap-4 lg:grid-cols-2 lg:gap-6">
              <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card/65 p-6 sm:p-7">
                <p className="eyebrow">01 / El problema habitual</p>
                <h3 className="text-lg font-medium tracking-tight text-foreground">
                  Qué frena las ventas o consultas
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground text-pretty sm:text-base">
                  {challenge}
                </p>
              </div>

              <div className="flex flex-col gap-3 rounded-2xl border border-warm/30 bg-secondary/85 p-6 shadow-[inset_0_1px_0_rgb(240_181_111/0.12)] sm:p-7">
                <p className="eyebrow text-warm">02 / La solución propuesta</p>
                <h3 className="text-lg font-medium tracking-tight text-foreground">
                  Cómo se pensó esta experiencia
                </h3>
                <p className="text-sm leading-relaxed text-foreground/85 text-pretty sm:text-base">
                  {solution}
                </p>
              </div>
            </section>

            {/* 4. Strategic UX & Business Decisions */}
            <section aria-label="Decisiones clave" className="flex flex-col gap-5">
              <div className="flex flex-col gap-1">
                <p className="eyebrow">Criterio de diseño e ingeniería</p>
                <h3 className="text-xl font-medium tracking-tight sm:text-2xl">
                  Decisiones pensadas para convertir.
                </h3>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                {decisions.map((item, idx) => (
                  <div
                    key={item.title}
                    className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5 sm:p-6"
                  >
                    <span className="font-mono text-xs text-warm">{pad(idx + 1)}</span>
                    <h4 className="text-base font-medium tracking-tight text-foreground">
                      {item.title}
                    </h4>
                    <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
                      {item.description}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* 5. Contained Visual System + Concrete Deliverables */}
            <section
              aria-label="Sistema visual y entregables"
              className="grid gap-6 lg:grid-cols-12"
            >
              {cs?.visualSystem && (
                <div className="flex flex-col justify-between gap-6 rounded-2xl border border-border bg-card p-6 sm:p-7 lg:col-span-5">
                  <div className="flex flex-col gap-4">
                    <div className="flex flex-col gap-1">
                      <p className="eyebrow">Sistema visual</p>
                      <h3 className="text-lg font-medium tracking-tight">
                        Identidad coherente y legible
                      </h3>
                    </div>

                    <div className="flex flex-col divide-y divide-border border-y border-border">
                      {cs.visualSystem.typography.map((font) => (
                        <div key={font.name} className="flex items-center gap-3.5 py-3">
                          <span
                            aria-hidden="true"
                            className={cn(
                              'flex size-10 shrink-0 items-center justify-center rounded-lg border border-border bg-secondary text-base text-foreground',
                              font.family === 'serif' && 'font-serif italic text-lg',
                              font.family === 'mono' && 'font-mono text-sm',
                              font.family === 'sans' && 'font-sans font-medium',
                            )}
                          >
                            Aa
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-foreground">
                              {font.name}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                              {font.role.trim()}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col gap-2.5">
                    <p className="eyebrow text-[10px]">Paleta aplicada</p>
                    <div className="grid grid-cols-2 gap-2">
                      {cs.visualSystem.palette.map((swatch) => (
                        <div
                          key={swatch.hex}
                          className="flex items-center gap-2.5 rounded-lg border border-border bg-background/55 px-2.5 py-2"
                        >
                          <span
                            aria-hidden="true"
                            style={{ backgroundColor: swatch.hex }}
                            className="size-5 shrink-0 rounded-full ring-1 ring-white/20"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-medium text-foreground">
                              {swatch.name}
                            </p>
                            <p className="font-mono text-[10px] uppercase text-muted-foreground">
                              {swatch.hex}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              <div
                className={cn(
                  'flex flex-col justify-between gap-6 rounded-2xl border border-border bg-card p-6 sm:p-7',
                  cs?.visualSystem ? 'lg:col-span-7' : 'lg:col-span-12',
                )}
              >
                <div className="flex flex-col gap-5">
                  <div className="flex flex-col gap-1">
                    <p className="eyebrow">Alcance real</p>
                    <h3 className="text-lg font-medium tracking-tight">
                      Qué incluye encargar una solución de este nivel
                    </h3>
                  </div>

                  <ul className="grid gap-3 sm:grid-cols-2">
                    {deliverables.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2.5 rounded-xl border border-border/70 bg-background/40 p-3.5 text-sm leading-snug text-foreground/90"
                      >
                        <Check className="mt-0.5 size-4 shrink-0 text-warm" aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <p className="border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">
                  {project.status === 'concepto'
                    ? 'Nota: este caso es un estudio de diseño propio para mostrar criterio visual, técnico y comercial. Tu proyecto se diseña 100% a medida de tu marca.'
                    : 'Cada implementación se adapta a la identidad, objetivos comerciales e integraciones propias de tu negocio.'}
                </p>
              </div>
            </section>

            {/* 6. High-Conversion Closing CTA Banner */}
            <section
              aria-label="Iniciar proyecto similar"
              className="flex flex-col justify-between gap-6 rounded-2xl border border-warm/35 bg-secondary p-6 shadow-[0_20px_50px_-20px_rgb(0_0_0/0.8),0_0_40px_-14px_rgb(240_181_111/0.16),inset_0_1px_0_rgb(240_181_111/0.16)] sm:p-8 lg:flex-row lg:items-center lg:gap-10"
            >
              <div className="flex max-w-xl flex-col gap-2">
                <p className="eyebrow text-warm">¿Te sirve algo así para tu negocio?</p>
                <h3 className="text-2xl font-medium tracking-tight text-foreground sm:text-3xl">
                  Armemos una propuesta pensada para tus objetivos.
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
                  Referencia habitual:{' '}
                  <span className="font-medium text-foreground">{project.interest}</span>
                  {priceLabel ? ` (${priceLabel})` : ''}. Charlamos sin compromiso y
                  definimos el alcance exacto.
                </p>
              </div>

              <div className="flex shrink-0 flex-col gap-2.5 sm:flex-row lg:flex-col xl:flex-row">
                {whatsappHref && (
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group/cta inline-flex h-12 items-center justify-center gap-2.5 rounded-lg bg-primary px-5 text-sm font-semibold tracking-[-0.01em] text-primary-foreground shadow-[0_1px_2px_rgb(0_0_0/0.25)] transition-all duration-200 hover:bg-primary/90 active:scale-[0.99]"
                  >
                    <WhatsappIcon className="size-4" />
                    Consultar por WhatsApp
                    <ArrowRight
                      className="size-4 transition-transform duration-200 group-hover/cta:translate-x-0.5"
                      strokeWidth={2.25}
                      aria-hidden="true"
                    />
                  </a>
                )}

                <button
                  type="button"
                  onClick={handleGoToQuote}
                  className="inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-lg border border-foreground/18 px-5 text-sm font-medium text-foreground transition-colors hover:border-foreground/45 hover:bg-foreground/[0.03]"
                >
                  Llevar a contacto
                </button>
              </div>
            </section>
          </div>
        </div>
      </div>
    </dialog>
  )
}
