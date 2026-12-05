import type { Automation } from '@/lib/site'
import { cn } from '@/lib/utils'

/**
 * Static before → after composition, used only as the fallback when WebGL is unavailable.
 * Never shown while the actual scene is loading.
 * With `bare`, only the backdrop is drawn (the live canvas sits on top).
 */
export function Poster({ automation, bare }: { automation: Automation; bare?: boolean }) {
  const { before, after } = automation.items
  return (
    <div aria-hidden="true" className="automation-backdrop absolute inset-0 overflow-hidden">
      <div
        className={cn(
          'absolute inset-0 flex items-center justify-center gap-[6%] px-[8%] pb-[8%] transition-opacity duration-500',
          bare ? 'opacity-0' : 'opacity-100',
        )}
        style={{ perspective: '900px' }}
      >
        <ul className="flex w-[34%] flex-col gap-3" style={{ transform: 'rotateY(16deg)' }}>
          {before.map((item, i) => (
            <li
              key={item}
              className="rounded-xl border border-foreground/12 bg-secondary/90 px-3 py-2.5 text-xs text-foreground shadow-[0_18px_30px_-18px_rgb(0_0_0/0.9)] sm:text-sm"
              style={{ transform: `translateX(${[0, -10, 6][i % 3]}%) rotate(${[-3, 2, -1.5][i % 3]}deg)` }}
            >
              {item}
            </li>
          ))}
        </ul>
        <span className="h-px w-[8%] border-t border-dashed border-foreground/30" />
        <div
          className="flex w-[38%] flex-col gap-2 rounded-2xl border border-foreground/12 bg-card/95 p-3 shadow-[0_24px_40px_-20px_rgb(0_0_0/0.9)] sm:p-4"
          style={{ transform: 'rotateY(-16deg)' }}
        >
          {after.map((item, i) => {
            const final = i === after.length - 1
            return (
              <span
                key={item}
                className={cn(
                  'flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-[0.6875rem] sm:text-xs',
                  final ? 'bg-warm/12 text-warm' : 'bg-secondary text-foreground',
                )}
              >
                {item}
                <span className={cn('size-1.5 shrink-0 rounded-full', final ? 'bg-warm' : 'bg-cool/80')} />
              </span>
            )
          })}
        </div>
      </div>
    </div>
  )
}
