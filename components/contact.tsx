'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, ArrowUpRight, Check } from 'lucide-react'
import { setInterest, useInterestState } from '@/lib/interest-store'
import { buildWhatsappUrl, contact, pricing } from '@/lib/site'
import { cn } from '@/lib/utils'
import { SectionRule } from './motion/section-rule'
import { WhatsappIcon } from './whatsapp-icon'

function composeWhatsappMessage({
  interest,
  priceLabel,
  message,
}: {
  interest: string
  priceLabel?: string
  message: string
}) {
  const cleanMessage = message.trim()
  const service =
    interest && interest !== 'Otra consulta'
      ? `${interest}${priceLabel ? ` (${priceLabel})` : ''}`
      : ''

  if (service && cleanMessage) return `Hola! Me interesa ${service}.\n\n${cleanMessage}`
  if (service) return `Hola! Me interesa ${service}. ¿Podemos charlar sobre alcance y tiempos?`
  if (cleanMessage) return `Hola! Te escribo desde tu portfolio.\n\n${cleanMessage}`
  return 'Hola! Te escribo desde tu portfolio, me gustaría consultarte por un proyecto.'
}

type Category = 'web' | 'automation' | 'other'

/** Only three fixed chips, so nothing ever moves when one is picked. */
const CHIPS: { id: Category; label: string; value: string }[] = [
  { id: 'web', label: 'Web', value: 'una web' },
  { id: 'automation', label: 'Automatización', value: 'una automatización' },
  { id: 'other', label: 'Otra consulta', value: 'Otra consulta' },
]

function categoryOf(interest: string): Category | null {
  if (!interest) return null
  const matched = pricing.find((p) => p.name === interest)
  if (matched) return matched.category
  if (interest.startsWith('Automatización:')) return 'automation'
  return CHIPS.find((c) => c.value === interest)?.id ?? 'other'
}

const textareaBase =
  'w-full resize-none rounded-lg border border-input bg-background/65 px-3.5 py-2.5 text-base leading-relaxed text-foreground placeholder:text-muted-foreground/55 transition-[border-color,background-color,box-shadow] duration-200 hover:border-foreground/25 focus:border-warm/60 focus:bg-background/95 focus:shadow-[0_0_0_3px_rgb(240_181_111/0.12)] focus:outline-none focus-visible:outline-none'

export function Contact() {
  const { value: interest, pulse } = useInterestState()
  const [message, setMessage] = useState('')
  const [submittedUrl, setSubmittedUrl] = useState('')
  const [flashKey, setFlashKey] = useState(0)

  const sectionRef = useRef<HTMLElement>(null)
  const lastHandledPulse = useRef(0)

  const matchedPlan = useMemo(
    () => pricing.find((plan) => plan.name === interest),
    [interest],
  )
  const priceLabel = matchedPlan ? `${matchedPlan.priceRange} ${matchedPlan.currency}` : undefined

  const activeCategory = categoryOf(interest)

  // Warm arrival highlight once #contacto is in view after picking a plan in Pricing or Automations.
  useEffect(() => {
    if (pulse === 0 || pulse === lastHandledPulse.current) return
    lastHandledPulse.current = pulse
    setSubmittedUrl('')

    const el = sectionRef.current
    if (!el || typeof IntersectionObserver === 'undefined') {
      setFlashKey((k) => k + 1)
      return
    }

    let fired = false
    const trigger = () => {
      if (fired) return
      fired = true
      setFlashKey((k) => k + 1)
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          trigger()
          observer.disconnect()
        }
      },
      { threshold: 0.22 },
    )
    observer.observe(el)
    const timer = window.setTimeout(() => {
      trigger()
      observer.disconnect()
    }, 1100)

    return () => {
      observer.disconnect()
      window.clearTimeout(timer)
    }
  }, [pulse])

  const cleanEmail = contact.email.trim()
  const emailHref = useMemo(() => {
    if (!cleanEmail) return ''
    const subject = interest ? `Consulta: ${interest}` : 'Consulta desde el portfolio'
    return `mailto:${cleanEmail}?subject=${encodeURIComponent(subject)}`
  }, [cleanEmail, interest])

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const url = buildWhatsappUrl(
      composeWhatsappMessage({ interest, priceLabel, message }),
    )
    if (!url) return
    window.open(url, '_blank', 'noopener,noreferrer')
    setSubmittedUrl(url)
  }

  return (
    <section
      ref={sectionRef}
      id="contacto"
      aria-labelledby="contacto-title"
      className="relative scroll-mt-16 overflow-x-clip py-24 lg:py-36"
    >
      <SectionRule />

      <div className="container-x flex flex-col gap-12 lg:gap-14">
        {/* Header: eyebrow, 2-line title, supporting copy */}
        <div
          data-motion="0@1 0.5@0.25"
          data-motion-pace="2600"
          className="flex flex-col gap-6"
        >
          <p className="eyebrow head-eyebrow-fade">Próximo proyecto</p>

          <h2
            id="contacto-title"
            className="display head-title contact-title text-[clamp(2.25rem,4.8vw,4.25rem)] lg:leading-[1.04]"
          >
            <span className="lit">Las buenas ideas merecen algo más que quedarse en</span>{' '}
            <span className="realize">ideas.</span>
          </h2>

          <p className="head-lead max-w-xl text-base leading-relaxed text-muted-foreground text-pretty sm:text-lg">
            Contame qué querés construir o qué proceso buscás simplificar. Charlamos directo y en unos
            mensajes definimos alcance, tiempos e inversión.
          </p>
        </div>

        {/* Single wide conversion card */}
        <div data-motion="0@1 0@0.45" className="sheet-in">
          <div className="relative overflow-hidden rounded-2xl border border-warm/25 bg-surface shadow-[0_24px_64px_-24px_rgb(0_0_0/0.75),0_0_44px_-18px_rgb(240_181_111/0.14),inset_0_1px_0_rgb(240_181_111/0.12)]">
            {flashKey > 0 && (
              <span
                key={`card-flash-${flashKey}`}
                aria-hidden="true"
                className="contact-card-flash pointer-events-none absolute -inset-px rounded-2xl border border-transparent"
              />
            )}

            {submittedUrl ? (
              <div
                role="status"
                aria-live="polite"
                className="rise mx-auto flex max-w-md flex-col items-center gap-6 px-6 py-12 text-center sm:px-8 lg:py-14"
                style={{ animationDuration: '0.45s' }}
              >
                <div className="flex size-11 items-center justify-center rounded-full border border-warm/35 bg-warm/10 text-warm">
                  <Check className="size-5" aria-hidden="true" />
                </div>
                <div className="flex flex-col gap-2">
                  <p className="eyebrow text-warm">Chat listo</p>
                  <h3 className="text-2xl font-medium tracking-tight">
                    Tu mensaje está listo en WhatsApp.
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
                    Abrimos una conversación con tu consulta armada
                    {interest ? ` sobre ${interest}` : ''}. Solo tenés que tocar enviar.
                  </p>
                </div>
                <div className="flex w-full flex-col gap-2.5">
                  <a
                    href={submittedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group/cta inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-lg bg-primary px-5 text-sm font-semibold tracking-[-0.01em] text-primary-foreground transition-all duration-200 hover:bg-primary/90"
                  >
                    <WhatsappIcon className="size-4" />
                    Abrir WhatsApp nuevamente
                    <ArrowUpRight
                      className="size-4 transition-transform duration-200 group-hover/cta:translate-x-0.5 group-hover/cta:-translate-y-0.5"
                      strokeWidth={2.25}
                      aria-hidden="true"
                    />
                  </a>
                  <button
                    type="button"
                    onClick={() => setSubmittedUrl('')}
                    className="inline-flex h-10 items-center justify-center rounded-lg text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    Editar mensaje
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={onSubmit} className="grid lg:grid-cols-2">
                {/* Left half: choice + availability/email anchored at the bottom */}
                <div className="flex flex-col gap-8 p-6 sm:p-8 lg:p-10">
                  <div className="flex flex-col gap-1">
                    <p className="eyebrow">Empezar ahora</p>
                    <p className="text-sm text-muted-foreground">
                      Elegí lo que necesitás y seguí directo en WhatsApp.
                    </p>
                  </div>

                  <fieldset className="flex flex-col gap-3">
                    <div className="flex min-h-5 flex-wrap items-center justify-between gap-2">
                      <legend className="text-sm font-medium text-foreground">¿Qué necesitás?</legend>
                      {interest && !CHIPS.some((c) => c.value === interest) && (
                        <span
                          key={`${interest}-${flashKey}`}
                          className="label-in inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.14em] text-warm"
                        >
                          <Check className="size-3" aria-hidden="true" />
                          {interest}
                          {priceLabel ? ` · ${priceLabel}` : ''}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {CHIPS.map((chip) => {
                        const active = activeCategory === chip.id
                        return (
                          <button
                            key={chip.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setInterest(active ? '' : chip.value, { silent: true })}
                            className={cn(
                              'relative inline-flex h-10 cursor-pointer items-center rounded-full border px-4 text-sm font-medium transition-colors duration-150',
                              active
                                ? 'border-warm/60 bg-warm/15 text-warm'
                                : 'border-foreground/12 bg-background/55 text-muted-foreground hover:border-foreground/30 hover:text-foreground',
                            )}
                          >
                            {chip.label}
                            {active && flashKey > 0 && (
                              <span
                                key={`chip-flash-${flashKey}`}
                                aria-hidden="true"
                                className="contact-select-flash pointer-events-none absolute -inset-px rounded-full border border-transparent"
                              />
                            )}
                          </button>
                        )
                      })}
                    </div>
                  </fieldset>

                  <div className="mt-auto flex flex-col gap-3 border-t border-border pt-5 text-sm text-muted-foreground">
                    <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-foreground/90">
                      <span className="relative flex size-2" aria-hidden="true">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-warm opacity-50" />
                        <span className="relative inline-flex size-2 rounded-full bg-warm" />
                      </span>
                      Disponible para nuevos proyectos
                      <span aria-hidden="true" className="text-muted-foreground/60">
                        ·
                      </span>
                      <span className="text-muted-foreground">Respuesta en menos de 24 h</span>
                    </p>
                    {cleanEmail && (
                      <p>
                        ¿Preferís escribir por correo?{' '}
                        <a
                          href={emailHref}
                          className="inline-flex items-center gap-1 text-foreground/70 underline decoration-foreground/20 underline-offset-4 transition-colors hover:text-foreground hover:decoration-foreground/55"
                        >
                          {cleanEmail}
                          <ArrowUpRight className="size-3.5" aria-hidden="true" />
                        </a>
                      </p>
                    )}
                  </div>
                </div>

                {/* Right half: optional note + the one CTA */}
                <div className="flex flex-col justify-between gap-8 border-t border-border p-6 sm:p-8 lg:border-l lg:border-t-0 lg:p-10">
                  <div className="flex flex-col gap-3">
                    <label htmlFor="contacto-mensaje" className="text-sm font-medium text-foreground">
                      Tu idea <span className="font-normal text-muted-foreground/70">· opcional</span>
                    </label>
                    <textarea
                      id="contacto-mensaje"
                      name="mensaje"
                      rows={3}
                      value={message}
                      onChange={(event) => setMessage(event.target.value)}
                      placeholder="Opcional: si querés adelantá algo, si no lo charlamos directo en el chat."
                      className={textareaBase}
                    />
                  </div>

                  <div className="flex flex-col gap-2.5">
                    <button
                      type="submit"
                      className="group/submit inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2.5 rounded-lg bg-primary px-5 text-sm font-semibold tracking-[-0.01em] text-primary-foreground shadow-[0_1px_2px_rgb(0_0_0/0.25)] transition-all duration-200 hover:bg-primary/90 active:scale-[0.99]"
                    >
                      <WhatsappIcon className="size-4" />
                      Continuar en WhatsApp
                      <ArrowRight
                        className="size-4 transition-transform duration-200 group-hover/submit:translate-x-0.5"
                        strokeWidth={2.25}
                        aria-hidden="true"
                      />
                    </button>
                    <p className="text-center text-xs text-muted-foreground">
                      Abre tu WhatsApp con el mensaje listo para enviar.
                    </p>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
