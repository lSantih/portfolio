import Image from 'next/image'
import { SectionRule } from '@/components/motion/section-rule'
import { SectionHeading } from '@/components/section-heading'
import { ItbaStage } from './itba-stage'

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

          {/* Personal signature. Replace public/images/santiago-perfil.jpg to change the photo. */}
          <figure
            data-motion="0@0.99 0@0.56"
            className="head-lead m-0 flex max-w-md items-center gap-4 border-t border-border pt-6"
          >
            <div className="size-16 shrink-0 overflow-hidden rounded-2xl border border-warm/25 bg-card sm:size-20">
              <Image
                src="/images/santiago-perfil.jpg"
                alt="Retrato de Santiago Gutiérrez"
                width={160}
                height={160}
                className="h-full w-full scale-[1.18] object-cover object-[50%_20%]"
              />
            </div>
            <figcaption className="flex min-w-0 flex-col gap-0.5">
              <span className="text-base font-semibold tracking-[-0.01em] text-foreground">
                Santiago Gutiérrez
              </span>
              <span className="text-sm text-muted-foreground">
                Diseño web, Ingeniería &amp; IA · Buenos Aires
              </span>
            </figcaption>
          </figure>
        </div>

        <div className="min-w-0 lg:col-span-7">
          <ItbaStage className="aspect-square w-full sm:aspect-[5/4] lg:aspect-[1.25] lg:max-h-[min(82svh,50rem)]" />
        </div>
      </div>
    </section>
  )
}
