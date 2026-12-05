import { ArrowRight, MapPin } from 'lucide-react'
import { CityStage } from './city-stage'

export function Hero() {
  return (
    <section
      id="inicio"
      aria-labelledby="hero-title"
      data-motion-exit="0@0 1@0"
      className="relative flex flex-col overflow-hidden pt-[4.25rem] lg:min-h-[min(100svh,58rem)] lg:justify-center"
    >
      <div className="hero-copy container-x relative z-10 py-12 sm:py-16 lg:pointer-events-none lg:py-16">
        <div className="hero-content flex flex-col items-start gap-6 lg:pointer-events-auto">
          <p className="eyebrow rise flex items-center gap-2.5">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-cool" />
            Portfolio personal
          </p>
          <h1
            id="hero-title"
            className="hero-title display rise [animation-delay:90ms]"
          >
            <span className="lit lit-in">Diseño webs y<br />automatizaciones<br />con IA.</span>
          </h1>
          <p className="rise max-w-md text-base sm:text-lg leading-relaxed text-muted-foreground text-pretty [animation-delay:180ms]">
            Experiencias digitales modernas, construidas con enfoque en diseño, ingeniería y resultados.
          </p>
          <div className="rise flex flex-wrap items-center gap-3 pt-2 [animation-delay:270ms]">
            <a
              href="#proyectos"
              className="inline-flex h-12 items-center gap-3 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-85"
            >
              Ver proyectos
              <ArrowRight className="size-4" aria-hidden="true" />
            </a>
            <a
              href="#contacto"
              className="inline-flex h-12 items-center rounded-lg border border-foreground/20 px-5 text-sm font-medium transition-colors hover:border-foreground/50"
            >
              Hablemos
            </a>
          </div>
          <p className="rise flex items-center gap-2 pt-3 text-sm text-muted-foreground [animation-delay:360ms]">
            <MapPin className="size-3.5" aria-hidden="true" />
            Buenos Aires, Argentina
          </p>
        </div>
      </div>

      <CityStage className="hero-stage aspect-[5/4] w-full sm:aspect-[16/10] lg:absolute lg:inset-y-0 lg:right-0 lg:top-[4.25rem] lg:aspect-auto lg:w-auto" />
    </section>
  )
}
