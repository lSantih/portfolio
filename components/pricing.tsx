'use client'

import { ArrowRight, ArrowUpRight, Check } from 'lucide-react'
import { navigateToContactWithInterest } from '@/lib/interest-store'
import { pricing } from '@/lib/site'
import { cn } from '@/lib/utils'
import { SectionRule } from './motion/section-rule'
import { SectionHeading } from './section-heading'

export function Pricing() {
  return (
    <section id="precios" aria-labelledby="precios-title" className="relative py-24 lg:py-32">
      <SectionRule />
      <div className="container-x flex flex-col gap-10">
        <SectionHeading
          id="precios-title"
          eyebrow="Inversión"
          title="Una inversión clara."
          lead="Elegí el servicio que necesitás. Definimos el presupuesto final según los objetivos y el alcance de tu proyecto."
        />

        <div
          data-motion="0@1 0@0.45"
          className="sheet-in flex flex-col gap-6 rounded-2xl border border-border bg-surface p-5 sm:p-8"
        >
          <ul className="grid gap-5 pt-2 lg:grid-cols-3 lg:gap-5">
            {pricing.map((plan, i) => (
              <li
                key={plan.id}
                className={cn(
                  'rise relative flex flex-col gap-6 rounded-xl border p-6',
                  plan.featured
                    ? 'mt-3 border-warm/40 bg-secondary shadow-[0_0_40px_-10px_rgb(240_181_111/0.16),inset_0_1px_0_rgb(240_181_111/0.14)] lg:mt-0'
                    : 'border-border bg-card',
                )}
                style={{ animationDelay: `${i * 70}ms`, animationDuration: '0.5s' }}
              >
                {plan.featured && (
                  <span className="absolute -top-3 left-1/2 inline-flex h-6 -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-warm px-3 font-mono text-[10.5px] font-semibold uppercase tracking-[0.18em] text-primary-foreground">
                    <span aria-hidden="true">★</span>
                    Recomendado
                  </span>
                )}

                <div className="flex flex-col gap-2">
                  <h3 className="text-lg font-medium tracking-tight text-foreground">{plan.name}</h3>
                  <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
                    {plan.text}
                  </p>
                </div>

                <p className="flex items-baseline gap-2 whitespace-nowrap">
                  <span className="text-2xl font-medium tracking-tight text-foreground sm:text-3xl lg:text-[1.6rem] xl:text-[1.95rem]">
                    {plan.priceRange}
                  </span>
                  <span className="font-mono text-xs tracking-widest text-muted-foreground">
                    {plan.currency}
                  </span>
                </p>

                <ul
                  className={cn(
                    'flex flex-col gap-2.5 border-t pt-5',
                    plan.featured ? 'border-warm/15' : 'border-border',
                  )}
                >
                  {plan.features.map((feature) => (
                    <li
                      key={feature}
                      className="flex items-start gap-2.5 text-sm leading-relaxed text-muted-foreground"
                    >
                      <Check
                        className={cn(
                          'mt-1 size-3.5 shrink-0',
                          plan.featured ? 'text-warm' : 'text-muted-foreground',
                        )}
                        aria-hidden="true"
                      />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>

                <a
                  href="#contacto"
                  onClick={(event) => navigateToContactWithInterest(plan.name, event)}
                  className={cn(
                    'group/cta mt-auto inline-flex h-11 w-full items-center justify-between gap-2 rounded-lg px-4 text-sm transition-all duration-200',
                    plan.featured
                      ? 'bg-primary font-semibold tracking-[-0.01em] text-primary-foreground shadow-[0_1px_2px_rgb(0_0_0/0.25)] hover:bg-primary/90 active:scale-[0.99]'
                      : 'border border-foreground/15 font-medium text-foreground hover:border-foreground/45 hover:bg-foreground/[0.03]',
                  )}
                >
                  {plan.featured ? (
                    <>
                      Quiero este servicio
                      <ArrowRight
                        className="size-4 transition-transform duration-200 group-hover/cta:translate-x-0.5"
                        strokeWidth={2.25}
                        aria-hidden="true"
                      />
                    </>
                  ) : (
                    <>
                      Consultar por este servicio
                      <ArrowUpRight
                        className="size-4 text-muted-foreground transition-all duration-200 group-hover/cta:translate-x-0.5 group-hover/cta:-translate-y-0.5 group-hover/cta:text-foreground"
                        aria-hidden="true"
                      />
                    </>
                  )}
                </a>
              </li>
            ))}
          </ul>

          {/* Combined / custom scope bar */}
          <div className="flex flex-col gap-4 rounded-xl border border-border bg-card/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p className="text-sm leading-relaxed text-foreground/90 text-pretty">
              ¿Buscás un sistema a medida (Web + IA) o un proyecto de mayor alcance?
            </p>
            <a
              href="#contacto"
              onClick={(event) => navigateToContactWithInterest('Sistema a medida (Web + IA)', event)}
              className="group/custom inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-foreground/18 bg-background/50 px-4 text-sm font-medium text-foreground transition-colors duration-200 hover:border-warm/50 hover:text-warm"
            >
              Cotizar proyecto
              <ArrowRight
                className="size-4 transition-transform duration-200 group-hover/custom:translate-x-0.5"
                aria-hidden="true"
              />
            </a>
          </div>

          <p className="text-xs leading-relaxed text-muted-foreground/80 text-pretty">
            Valores de referencia en pesos argentinos según alcance. También trabajamos proyectos en USD y
            planes opcionales de mantenimiento mensual.
          </p>
        </div>
      </div>
    </section>
  )
}
