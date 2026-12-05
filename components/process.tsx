import type { CSSProperties } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { processSteps } from '@/lib/site'
import { SectionRule } from './motion/section-rule'
import { SectionHeading } from './section-heading'

export function Process() {
  return (
    <section id="proceso" aria-labelledby="proceso-title" className="relative py-24 lg:py-32">
      <SectionRule />
      <div className="container-x flex flex-col gap-14">
        <SectionHeading
          construct
          id="proceso-title"
          eyebrow="Cómo trabajo"
          title="De la idea a la entrega."
          lead="Un proceso claro, sin vueltas ni tecnicismos innecesarios."
        />

        <ol
          data-motion="0@0.98 1@0.68"
          className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4"
          style={{ '--n': processSteps.length } as CSSProperties}
        >
          {processSteps.map((step, i) => (
            <li
              key={step.stage}
              className="step relative flex flex-col gap-4 pt-6"
              style={{ '--i': i } as CSSProperties}
            >
              <span aria-hidden="true" className="step-line absolute inset-x-0 top-0 h-px bg-foreground/15" />
              <span
                aria-hidden="true"
                className="step-dot absolute -top-[2px] left-0 size-[5px] rounded-full bg-foreground"
              />
              <p className="eyebrow step-label">
                {String(i + 1).padStart(2, '0')} / {step.stage}
              </p>
              <h3 className="step-title text-2xl font-medium tracking-tight">
                <span className="lit">{step.title}</span>
              </h3>
              <p className="step-text max-w-xs text-sm leading-relaxed text-muted-foreground text-pretty">
                {step.text}
              </p>
            </li>
          ))}
        </ol>

        <p className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted-foreground">
          ¿Tenés una idea y no sabés por dónde empezar?
          <a
            href="#contacto"
            className="inline-flex items-center gap-1 border-b border-foreground/40 pb-0.5 font-medium text-foreground transition-colors hover:border-foreground"
          >
            Conversemos
            <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </a>
        </p>
      </div>
    </section>
  )
}
