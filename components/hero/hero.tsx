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
          <h1 id="hero-title" className="hero-title display rise">
            <span className="lit lit-in">
              Webs y<br />automatizaciones<br />con IA que convierten.
            </span>
          </h1>
          <p className="rise max-w-md text-base leading-relaxed text-muted-foreground text-pretty [animation-delay:90ms] sm:text-lg">
            Diseño con criterio, ingeniería sólida y sistemas pensados para captar clientes y ahorrarte tiempo.
          </p>
          <div className="rise flex flex-wrap items-center gap-3 pt-2 [animation-delay:180ms]">
            <a
              href="#contacto"
              className="group/cta inline-flex h-12 items-center gap-2.5 rounded-lg bg-primary px-5 text-sm font-semibold tracking-[-0.01em] text-primary-foreground shadow-[0_1px_2px_rgb(0_0_0/0.25)] transition-all duration-200 hover:bg-primary/90 active:scale-[0.99]"
            >
              Iniciar proyecto
              <ArrowRight
                className="size-4 transition-transform duration-200 group-hover/cta:translate-x-0.5"
                strokeWidth={2.25}
                aria-hidden="true"
              />
            </a>
            <a
              href="#proyectos"
              className="inline-flex h-12 items-center rounded-lg border border-foreground/20 px-5 text-sm font-medium text-foreground transition-colors hover:border-foreground/50 hover:bg-foreground/[0.03]"
            >
              Ver proyectos
            </a>
          </div>
          <p className="rise flex items-center gap-2 pt-3 text-sm text-muted-foreground [animation-delay:260ms]">
            <MapPin className="size-3.5" aria-hidden="true" />
            Buenos Aires, Argentina
          </p>
        </div>
      </div>

      <CityStage className="hero-stage aspect-[5/4] w-full sm:aspect-[16/10] lg:absolute lg:inset-y-0 lg:right-0 lg:top-[4.25rem] lg:aspect-auto lg:w-auto" />
    </section>
  )
}