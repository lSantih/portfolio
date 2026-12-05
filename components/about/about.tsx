import type { CSSProperties } from 'react'
import { SectionRule } from '@/components/motion/section-rule'
import { SectionHeading } from '@/components/section-heading'
import { automations } from '@/lib/site'
import { ItbaStage } from './itba-stage'

// Keep public figures honest. Replace these with verified client/project/year
// counts when available. Automation examples are demos, not client engagements.
const metrics = [
  { value: String(automations.length).padStart(2, '0'), suffix: '', label: 'Demos de automatización' },
  { value: '02', suffix: '', label: 'Especialidades: web e IA' },
  { value: '100', suffix: '%', label: 'Enfoque a medida' },
]

export function About() {
  return (
    <section id="sobre-mi" aria-labelledby="sobre-mi-title" className="relative overflow-hidden py-24 lg:py-32">
      <SectionRule />
      <div className="container-x grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-8">
        <div className="about-copy flex min-w-0 flex-col gap-8 lg:col-span-5 lg:gap-9">
          <SectionHeading construct id="sobre-mi-title" eyebrow="Sobre mí" title="Diseño con estructura." />

          <div className="flex max-w-md flex-col gap-4" data-motion="0@0.98 0@0.66">
            <p className="head-lead text-lg leading-relaxed text-foreground/90 text-pretty">
              Estudio Ingeniería Informática en el ITBA. Combino ingeniería, diseño e inteligencia artificial para crear webs que distingan a tu negocio y automatizaciones que te devuelvan tiempo.
            </p>
            <p className="head-lead text-base leading-relaxed text-muted-foreground text-pretty">
              Me involucro en cada detalle, desde entender qué necesitás hasta desarrollar una solución sólida, intuitiva y pensada para crecer con vos.
            </p>
          </div>

          <dl className="about-metrics" aria-label="Mi trabajo en cifras" data-motion="0@0.99 0@0.56">
            {metrics.map((metric, i) => (
              <div className="about-metric" key={metric.label} style={{ '--metric-index': i } as CSSProperties}>
                <dt className="about-metric-label">{metric.label}</dt>
                <dd className="about-metric-value">
                  {metric.value}<span className="about-metric-suffix">{metric.suffix}</span>
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="min-w-0 lg:col-span-7">
          <ItbaStage className="aspect-square w-full sm:aspect-[5/4] lg:aspect-[1.25] lg:max-h-[min(82svh,50rem)]" />
        </div>
      </div>
    </section>
  )
}
