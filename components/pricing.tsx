'use client'

import { useRef, useState } from 'react'
import { ArrowUpRight, Check } from 'lucide-react'
import { setInterest } from '@/lib/interest-store'
import { maintenance, pricing } from '@/lib/site'
import { cn } from '@/lib/utils'
import { SectionRule } from './motion/section-rule'
import { SectionHeading } from './section-heading'

export function Pricing() {
  const [index, setIndex] = useState(0)
  const tabs = useRef<(HTMLButtonElement | null)[]>([])
  const group = pricing[index]

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
    event.preventDefault()
    const next = (index + (event.key === 'ArrowRight' ? 1 : pricing.length - 1)) % pricing.length
    setIndex(next)
    tabs.current[next]?.focus()
  }

  return (
    <section id="precios" aria-labelledby="precios-title" className="relative py-24 lg:py-32">
      <SectionRule />
      <div className="container-x flex flex-col gap-10">
        <SectionHeading
          id="precios-title"
          eyebrow="04 / Inversión"
          title="Una inversión clara."
          lead="Elegí el servicio que necesitás. Definimos el presupuesto final según los objetivos y el alcance de tu proyecto."
        />

        <div
          role="tablist"
          aria-label="Tipo de servicio"
          onKeyDown={onKeyDown}
          className="flex w-fit items-center gap-1 rounded-full border border-border bg-card p-1"
        >
          {pricing.map((item, i) => (
            <button
              key={item.id}
              ref={(el) => {
                tabs.current[i] = el
              }}
              type="button"
              role="tab"
              id={`tab-${item.id}`}
              aria-selected={i === index}
              aria-controls="panel-precios"
              tabIndex={i === index ? 0 : -1}
              onClick={() => setIndex(i)}
              className={cn(
                'h-9 rounded-full px-4 text-sm font-medium transition-colors',
                i === index
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {item.tab}
            </button>
          ))}
        </div>

        <div
          id="panel-precios"
          role="tabpanel"
          aria-labelledby={`tab-${group.id}`}
          data-motion="0@1 0@0.45"
          className="sheet-in flex flex-col gap-6 rounded-2xl border border-border bg-surface p-5 sm:p-8"
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-col gap-2">
              <p className="eyebrow">
                {String(index + 1).padStart(2, '0')} / {group.eyebrow}
              </p>
              <h3 className="text-2xl font-medium tracking-tight">{group.title}</h3>
            </div>
            <p className="eyebrow">{group.billing}</p>
          </div>

          <ul key={group.id} className="grid gap-4 lg:grid-cols-3">
            {group.plans.map((plan, i) => (
              <li
                key={plan.name}
                className="rise flex flex-col gap-6 rounded-xl border border-border bg-card p-6"
                style={{ animationDelay: `${i * 70}ms`, animationDuration: '0.5s' }}
              >
                <div className="flex flex-col gap-2">
                  <h4 className="text-lg font-medium">{plan.name}</h4>
                  <p className="text-sm leading-relaxed text-muted-foreground text-pretty">{plan.text}</p>
                </div>
                <p className="flex flex-col gap-1">
                  <span className="text-xs text-muted-foreground">Desde</span>
                  <span className="flex items-baseline gap-2">
                    <span className="font-mono text-xs tracking-widest text-muted-foreground">USD</span>
                    <span className="text-4xl font-medium tracking-tight">{plan.from}</span>
                  </span>
                </p>
                <ul className="flex flex-col gap-2.5 border-t border-border pt-5">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5 text-sm text-muted-foreground">
                      <Check className="mt-0.5 size-3.5 shrink-0 text-foreground" aria-hidden="true" />
                      {feature}
                    </li>
                  ))}
                </ul>
                <a
                  href="#contacto"
                  onClick={() => setInterest(plan.name)}
                  className="mt-auto inline-flex h-11 items-center justify-between gap-2 rounded-lg border border-foreground/15 px-4 text-sm font-medium transition-colors hover:border-foreground/50"
                >
                  Consultar por este servicio
                  <ArrowUpRight className="size-4" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>

          <div className="flex flex-col gap-2 border-t border-border pt-6 lg:flex-row lg:items-baseline lg:justify-between lg:gap-10">
            <p className="text-sm">
              <span className="font-medium">Mantenimiento opcional</span>
              <span className="text-muted-foreground">
                {' '}
                — Soporte web desde USD {maintenance.web}/mes · Automatizaciones desde USD {maintenance.automation}
                /mes.
              </span>
            </p>
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground text-pretty lg:text-right">
              Precios orientativos. Hosting, dominios y servicios externos se cotizan aparte. El presupuesto final
              depende del alcance.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
