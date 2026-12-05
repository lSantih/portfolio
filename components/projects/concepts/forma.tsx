import { ArrowUpRight } from 'lucide-react'
import type { ConceptProps } from '../previews'

const works = [
  { n: '01', name: 'Casa Patio', place: 'Vivienda · Llanura pampeana' },
  { n: '02', name: 'Casa Olivo', place: 'Vivienda · Zona norte' },
  { n: '03', name: 'Pabellón Ribera', place: 'Espacio cultural · Delta' },
  { n: '04', name: 'Refugio Loma', place: 'Vivienda · Sierras' },
]

/** Editorial site for an architecture studio: bone paper, gray-green, a calm serif. */
export function FormaConcept({ expanded }: ConceptProps) {
  return (
    <div className="concept-canvas font-sans">
      <div className="concept-fold flex flex-col">
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-c-line px-6 @xl:h-18 @xl:px-12">
          <span className="text-2xl font-semibold tracking-tighter @xl:text-3xl">forma.</span>
          <span className="hidden gap-9 text-sm @xl:flex">
            <span>Estudio</span>
            <span>Obra</span>
            <span>Contacto</span>
          </span>
          <span className="font-mono text-xs tracking-wide">AR / EN</span>
        </div>

        <div className="flex min-h-0 flex-1 flex-col @xl:flex-row">
          <div className="flex shrink-0 flex-col gap-4 p-6 @xl:w-[40%] @xl:justify-center @xl:gap-7 @xl:px-12 @xl:py-0">
            <p className="font-mono fs-2.5 uppercase tracking-[0.18em] text-c-muted @xl:text-xs">
              Estudio de arquitectura / Buenos Aires
            </p>
            <p className="font-serif fs-15 leading-[0.92] tracking-tight @xl:fs-21">
              Habitar
              <br />
              lo esencial.
            </p>
            <p className="max-w-88 text-sm leading-relaxed text-c-muted @xl:text-lg">
              Espacios que encuentran equilibrio entre materia, luz y paisaje.
            </p>
            <span className="hidden w-fit items-center gap-2 border-b border-c-ink pb-1.5 text-sm font-medium @xl:inline-flex">
              Explorar obra
              <ArrowUpRight className="size-4" />
            </span>
          </div>

          <div className="relative min-h-0 flex-1 @xl:my-12">
            <img
              src="/concepts/forma-casa.webp"
              alt=""
              draggable={false}
              decoding="async"
              className="absolute inset-0 size-full object-cover"
            />
            <p className="absolute inset-x-0 bottom-0 bg-c-accent px-6 py-2.5 font-mono fs-2.5 tracking-wide text-c-bg @xl:px-5 @xl:py-3 @xl:text-xs">
              01 — Casa Patio / Estudio conceptual
            </p>
          </div>
        </div>

        <div className="hidden h-16 shrink-0 items-center justify-between border-t border-c-line px-12 font-mono text-xs text-c-muted @xl:flex">
          <span className="flex gap-6 uppercase tracking-[0.14em]">
            <span>01 / 04</span>
            <span>Proyectos</span>
          </span>
          <span>Arquitectura en diálogo con su entorno.</span>
        </div>
      </div>

      {expanded && (
        <div className="border-t border-c-line px-6 py-12 @xl:px-12 @xl:py-24">
          <div className="flex items-end justify-between gap-6">
            <p className="font-serif text-5xl leading-none tracking-tight @xl:text-7xl">Obra seleccionada</p>
            <span className="hidden font-mono text-xs uppercase tracking-[0.14em] text-c-muted @xl:block">
              Vivienda · Cultura · Paisaje
            </span>
          </div>

          <div className="mt-8 grid gap-8 @xl:mt-16 @xl:grid-cols-[5fr_7fr] @xl:gap-16">
            <div className="relative aspect-[4/3]">
              <img
                src="/concepts/forma-interior.webp"
                alt=""
                draggable={false}
                loading="lazy"
                decoding="async"
                className="absolute inset-0 size-full object-cover"
              />
            </div>
            <div className="flex flex-col border-b border-c-line">
              {works.map((work) => (
                <div key={work.n} className="flex items-baseline gap-5 border-t border-c-line py-4 @xl:gap-8 @xl:py-6">
                  <span className="font-mono text-xs text-c-muted">{work.n}</span>
                  <span className="font-serif text-3xl leading-none @xl:text-5xl">{work.name}</span>
                  <span className="ml-auto text-right text-xs text-c-muted @xl:text-sm">{work.place}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-12 flex flex-col gap-5 bg-c-accent p-6 text-c-bg @xl:mt-24 @xl:flex-row @xl:items-center @xl:justify-between @xl:p-12">
            <p className="font-serif text-4xl leading-none @xl:text-6xl">Proyectemos tu espacio.</p>
            <span className="inline-flex w-fit items-center gap-2 border-b border-c-bg pb-1.5 text-sm font-medium">
              Escribinos
              <ArrowUpRight className="size-4" />
            </span>
          </div>
        </div>
      )}
    </div>
  )
}
