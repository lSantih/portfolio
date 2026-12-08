import { ArrowUpRight, ShoppingBag } from 'lucide-react'
import type { ConceptProps } from '../previews'

const pieces = [
  { name: 'Jarra Ámbar Gres', detail: 'Torneada a mano · 1.1 L', price: '$ 46.000' },
  { name: 'Set Tazas Ceniza (x2)', detail: 'Esmalte mate mineral', price: '$ 34.000' },
  { name: 'Fuente Mesa Cruda', detail: 'Horneado alta temperatura', price: '$ 52.000' },
]

/** Ceramic object store: warm linen tones, large tactile photography, zero-friction checkout. */
export function NorteConcept({ expanded }: ConceptProps) {
  return (
    <div className="concept-canvas font-sans">
      <div className="concept-fold flex flex-col">
        <div className="flex h-13 shrink-0 items-center justify-between border-b border-c-line px-6 @xl:h-16 @xl:px-12">
          <span className="text-xl font-semibold uppercase tracking-[0.18em] @xl:text-2xl">Norte</span>
          <span className="hidden gap-8 text-sm text-c-muted @xl:flex">
            <span className="text-c-ink">Piezas</span>
            <span>Taller</span>
            <span>Cuidados</span>
          </span>
          <span className="inline-flex items-center gap-1.5 font-mono text-xs">
            <ShoppingBag className="size-3.5" />
            Bolsa (2)
          </span>
        </div>

        <div className="flex min-h-0 flex-1 flex-col @xl:flex-row">
          <div className="relative min-h-0 flex-1 @xl:w-[54%] @xl:flex-none">
            <img
              src="/concepts/norte-ceramica.webp"
              alt=""
              draggable={false}
              decoding="async"
              className="absolute inset-0 size-full object-cover"
            />
            <span className="absolute left-4 top-4 rounded-full bg-c-panel/90 px-3 py-1 font-mono fs-2.5 uppercase tracking-[0.14em] text-c-ink">
              Serie 04 · En stock
            </span>
          </div>

          <div className="flex shrink-0 flex-col justify-center gap-3.5 bg-c-panel p-6 @xl:flex-1 @xl:gap-6 @xl:p-12">
            <p className="font-mono fs-2.5 uppercase tracking-[0.18em] text-c-muted @xl:text-xs">
              Gres de alta temperatura
            </p>
            <p className="text-3xl font-medium leading-[1.02] tracking-tight @xl:text-5xl">
              Cuenco Silvestre
            </p>
            <p className="max-w-88 text-sm leading-relaxed text-c-muted @xl:text-base">
              Esmalte mineral satinado horneado a 1240 °C. Cada pieza conserva la huella del torno.
            </p>
            <div className="flex items-center justify-between gap-4 border-t border-c-line pt-3.5 @xl:pt-5">
              <span className="font-mono text-lg font-semibold @xl:text-2xl">$ 38.000</span>
              <span className="inline-flex items-center gap-2 rounded-full bg-c-accent px-5 py-2.5 text-xs font-medium text-c-panel @xl:px-6 @xl:py-3 @xl:text-sm">
                Sumar a la bolsa
                <ArrowUpRight className="size-3.5" />
              </span>
            </div>
          </div>
        </div>
      </div>

      {expanded && (
        <div className="border-t border-c-line px-6 py-10 @xl:px-12 @xl:py-16">
          <div className="grid gap-8 @xl:grid-cols-[5fr_7fr] @xl:items-center @xl:gap-12">
            <div className="relative aspect-[4/3] overflow-hidden rounded-xl">
              <img
                src="/concepts/norte-piezas.webp"
                alt=""
                draggable={false}
                loading="lazy"
                decoding="async"
                className="absolute inset-0 size-full object-cover"
              />
            </div>

            <div className="flex flex-col gap-4">
              <p className="font-mono text-xs uppercase tracking-[0.18em] text-c-muted">
                Colección de mesa · Envío a todo el país
              </p>
              <div className="divide-y divide-c-line border-y border-c-line">
                {pieces.map((item) => (
                  <div key={item.name} className="flex items-center justify-between gap-4 py-4">
                    <div>
                      <p className="text-base font-medium @xl:text-lg">{item.name}</p>
                      <p className="text-xs text-c-muted @xl:text-sm">{item.detail}</p>
                    </div>
                    <span className="font-mono text-sm font-semibold @xl:text-base">{item.price}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
