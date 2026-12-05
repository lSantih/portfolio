'use client'

import { useState, type CSSProperties } from 'react'
import { Plus } from 'lucide-react'
import { faqs } from '@/lib/site'
import { cn } from '@/lib/utils'
import { SectionRule } from './motion/section-rule'

export function Faq() {
  const [open, setOpen] = useState<number | null>(null)

  return (
    <section id="faq" aria-labelledby="faq-title" className="relative py-24 lg:py-32">
      <SectionRule />
      <div className="container-x grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,9fr)] lg:gap-20">
        <div data-motion="0@1 0.15@0.3" data-motion-pace="2000" className="flex flex-col gap-5">
          <p className="eyebrow head-eyebrow">Antes de empezar</p>
          <h2 id="faq-title" className="display head-title text-[clamp(2.25rem,4.4vw,3.5rem)]">
            <span className="lit">Preguntas frecuentes.</span>
          </h2>
          <p className="head-lead max-w-xs text-base leading-relaxed text-muted-foreground">
            Lo esencial para tomar una decisión con claridad.
          </p>
        </div>

        <ul
          data-motion="0@0.95 0@0.35"
          className="flex flex-col border-t border-border"
          style={{ '--n': faqs.length } as CSSProperties}
        >
          {faqs.map((item, i) => {
            const expanded = open === i
            return (
              <li key={item.q} className="faq-row border-b border-border" style={{ '--i': i } as CSSProperties}>
                <h3>
                  <button
                    type="button"
                    id={`faq-q-${i}`}
                    aria-expanded={expanded}
                    aria-controls={`faq-a-${i}`}
                    onClick={() => setOpen(expanded ? null : i)}
                    className="flex w-full items-center justify-between gap-6 py-6 text-left text-base font-medium transition-colors hover:text-foreground sm:text-lg"
                  >
                    {item.q}
                    <Plus
                      aria-hidden="true"
                      className={cn(
                        'size-4 shrink-0 text-muted-foreground transition-transform duration-300',
                        expanded && 'rotate-45',
                      )}
                    />
                  </button>
                </h3>
                <div
                  id={`faq-a-${i}`}
                  role="region"
                  aria-labelledby={`faq-q-${i}`}
                  className={cn(
                    'grid transition-[grid-template-rows] duration-300 ease-out',
                    expanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
                  )}
                >
                  <div className="overflow-hidden" inert={!expanded}>
                    <p className="max-w-2xl pb-6 text-base leading-relaxed text-muted-foreground text-pretty">
                      {item.a}
                    </p>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
