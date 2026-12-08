import type { CSSProperties } from 'react'
import { ArrowUpRight } from 'lucide-react'
import type { ConceptProps } from '../previews'

const services = [
  { n: '01', title: 'Identidad & Dirección', desc: 'Sistemas visuales memorables listos para vivir en digital.' },
  { n: '02', title: 'Webs de Lanzamiento', desc: 'Páginas con carácter propio diseñadas para captar clientes.' },
  { n: '03', title: 'Motion & Narrativa', desc: 'Microinteracciones que guían la lectura sin distraer.' },
]

/** Independent creative studio landing with an animated CSS orbital mark. */
export function OrbitaConcept({ expanded, live }: ConceptProps) {
  return (
    <div className="concept-canvas font-sans" data-live={live ? 'true' : undefined}>
      <div className="concept-fold relative flex flex-col justify-between overflow-hidden p-6 @xl:p-12">
        <div className="relative z-10 flex items-center justify-between">
          <span className="text-xl font-semibold tracking-tight @xl:text-2xl">
            órbita<span className="text-c-accent">*</span>
          </span>
          <span className="rounded-full border border-c-line bg-c-panel/80 px-3.5 py-1 font-mono fs-2.5 uppercase tracking-[0.16em] text-c-muted @xl:text-xs">
            Agenda Q2 abierta
          </span>
        </div>

        <div className="relative z-10 grid gap-6 @xl:grid-cols-[7fr_5fr] @xl:items-center">
          <div className="flex flex-col gap-4 @xl:gap-6">
            <p className="text-4xl font-medium leading-[0.96] tracking-tight @xl:text-7xl">
              Marcas que no pasan{' '}
              <span className="font-serif italic text-c-accent">en silencio.</span>
            </p>
            <p className="max-w-96 text-sm leading-relaxed text-c-muted @xl:text-lg">
              Identidad, diseño web y sistemas visuales para estudios y productos que buscan voz propia.
            </p>
            <span className="inline-flex w-fit items-center gap-2 rounded-full bg-c-accent px-5 py-2.5 text-xs font-semibold text-c-bg @xl:px-6 @xl:py-3 @xl:text-sm">
              Agendar llamada
              <ArrowUpRight className="size-4" />
            </span>
          </div>

          {/* Orbital visual emblem */}
          <div className="relative mx-auto flex size-36 items-center justify-center @xl:size-60">
            <div className="absolute inset-2 rounded-full border border-c-line" />
            <div className="absolute inset-8 rotate-12 rounded-full border border-c-accent/35" />
            <div className="relative z-10 size-10 rounded-full bg-c-accent/90 shadow-[0_0_36px_rgb(245_154_193/0.45)] @xl:size-14" />
            <div className="orbit-x absolute inset-4" style={{ '--t': '9s' } as CSSProperties}>
              <div className="orbit-y flex size-full items-center justify-center" style={{ '--t': '9s' } as CSSProperties}>
                <span className="size-3 rounded-full bg-c-ink @xl:size-4" />
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between border-t border-c-line pt-4 font-mono fs-2.5 uppercase tracking-[0.16em] text-c-muted @xl:text-xs">
          <span>Buenos Aires · Remoto</span>
          <span>Identidad · Web · Lanzamientos</span>
        </div>
      </div>

      {expanded && (
        <div className="border-t border-c-line px-6 py-10 @xl:px-12 @xl:py-16">
          <div className="grid gap-4 @xl:grid-cols-3 @xl:gap-6">
            {services.map((s) => (
              <div key={s.n} className="flex flex-col gap-3 rounded-2xl border border-c-line bg-c-panel/75 p-5 @xl:p-7">
                <span className="font-mono text-xs text-c-accent">{s.n}</span>
                <p className="text-lg font-medium @xl:text-xl">{s.title}</p>
                <p className="text-xs leading-relaxed text-c-muted @xl:text-sm">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
