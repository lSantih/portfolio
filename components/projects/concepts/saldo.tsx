import type { ConceptProps } from '../previews'

const bars = [42, 58, 51, 69, 63, 78, 74, 88, 81, 94]

const movements = [
  { label: 'Cobro cliente · Retainer UX', cat: 'Ingresos', amount: '+USD 2.400', positive: true },
  { label: 'Infraestructura cloud & APIs', cat: 'Operativo', amount: '−USD 184', positive: false },
  { label: 'Licencias de diseño y equipo', cat: 'Software', amount: '−USD 96', positive: false },
  { label: 'Proyecto web · Entrega hito 2', cat: 'Ingresos', amount: '+USD 1.850', positive: true },
]

/** Personal / studio finance dashboard: high-clarity metrics, zero chart clutter. */
export function SaldoConcept({ expanded }: ConceptProps) {
  return (
    <div className="concept-canvas font-sans">
      <div className="concept-fold flex flex-col">
        <div className="flex h-13 shrink-0 items-center justify-between border-b border-c-line px-6 @xl:h-16 @xl:px-10">
          <span className="flex items-center gap-2.5 text-lg font-semibold tracking-tight @xl:text-xl">
            <span className="size-2.5 rounded-full bg-c-accent" />
            saldo
          </span>
          <span className="font-mono text-xs text-c-muted">Resumen · Octubre (datos demo)</span>
        </div>

        <div className="flex min-h-0 flex-1 flex-col justify-between gap-4 p-6 @xl:gap-6 @xl:p-10">
          <div className="grid gap-3 @xl:grid-cols-3 @xl:gap-5">
            <div className="rounded-xl border border-c-line bg-c-panel p-4 @xl:p-6">
              <p className="font-mono fs-2.5 uppercase tracking-[0.16em] text-c-muted @xl:text-xs">
                Liquidez disponible
              </p>
              <p className="mt-2 font-mono text-3xl font-semibold tracking-tight @xl:text-4xl">
                USD 14.280
              </p>
              <p className="mt-1 font-mono text-xs text-c-accent">+18,4% vs. mes anterior</p>
            </div>

            <div className="grid grid-cols-2 gap-3 @xl:contents">
              <div className="rounded-xl border border-c-line bg-c-panel/60 p-4 @xl:p-6">
                <p className="font-mono fs-2.5 uppercase tracking-[0.16em] text-c-muted @xl:text-xs">
                  Ingresos
                </p>
                <p className="mt-2 font-mono text-xl font-medium tracking-tight @xl:text-3xl">
                  +6.450
                </p>
                <p className="mt-1 text-xs text-c-muted">4 cobros acreditados</p>
              </div>
              <div className="rounded-xl border border-c-line bg-c-panel/60 p-4 @xl:p-6">
                <p className="font-mono fs-2.5 uppercase tracking-[0.16em] text-c-muted @xl:text-xs">
                  Gastos fijos
                </p>
                <p className="mt-2 font-mono text-xl font-medium tracking-tight @xl:text-3xl">
                  −2.190
                </p>
                <p className="mt-1 text-xs text-c-muted">68% del tope mensual</p>
              </div>
            </div>
          </div>

          <div className="flex min-h-0 flex-1 flex-col justify-between rounded-xl border border-c-line bg-c-panel/45 p-4 @xl:p-6">
            <div className="flex items-baseline justify-between gap-4">
              <p className="text-sm font-medium @xl:text-base">Flujo neto · últimos 10 meses</p>
              <span className="font-mono text-xs text-c-accent">Margen 66%</span>
            </div>
            <div className="mt-4 flex h-24 items-end gap-2 @xl:h-36 @xl:gap-3">
              {bars.map((h, i) => (
                <div key={i} className="flex h-full flex-1 flex-col justify-end">
                  <div
                    style={{ height: `${h}%` }}
                    className={
                      i === bars.length - 1
                        ? 'w-full rounded-t-md bg-c-accent'
                        : 'w-full rounded-t-md bg-c-ink/18'
                    }
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {expanded && (
        <div className="border-t border-c-line px-6 py-10 @xl:px-10 @xl:py-14">
          <div className="flex items-baseline justify-between gap-4">
            <p className="text-xl font-medium tracking-tight @xl:text-2xl">Últimos movimientos</p>
            <span className="font-mono text-xs uppercase tracking-[0.15em] text-c-muted">
              Conciliado al día
            </span>
          </div>
          <div className="mt-6 divide-y divide-c-line rounded-xl border border-c-line bg-c-panel/50">
            {movements.map((m) => (
              <div
                key={m.label}
                className="flex items-center justify-between gap-4 px-4 py-3.5 @xl:px-6 @xl:py-4"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium @xl:text-base">{m.label}</p>
                  <p className="font-mono text-xs text-c-muted">{m.cat}</p>
                </div>
                <span
                  className={`shrink-0 font-mono text-sm font-medium @xl:text-base ${
                    m.positive ? 'text-c-accent' : 'text-c-ink/85'
                  }`}
                >
                  {m.amount}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
