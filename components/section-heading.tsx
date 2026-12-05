import { cn } from '@/lib/utils'

export function SectionHeading({
  eyebrow,
  title,
  lead,
  id,
  className,
  construct = false,
}: {
  eyebrow: string
  title: React.ReactNode
  lead?: string
  id?: string
  className?: string
  /** Draft the title as blueprint geometry before the light fills it. */
  construct?: boolean
}) {
  return (
    <div
      data-motion={construct ? '0@1 0.25@0.27' : '0@1 0.15@0.3'}
      data-motion-pace={construct ? 2400 : 2000}
      className={cn('flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between lg:gap-16', className)}
    >
      <div className="flex flex-col gap-5">
        <p className="eyebrow head-eyebrow">{eyebrow}</p>
        <h2 id={id} className={cn('display head-title text-[clamp(2.25rem,5vw,4rem)]', construct && 'construct')}>
          {construct ? (
            <span className="construct-frame">
              <span aria-hidden="true" className="construct-draft">
                {title}
              </span>
              <span className="lit construct-fill">{title}</span>
              <span aria-hidden="true" className="construct-rail">
                <span />
              </span>
            </span>
          ) : (
            <span className="lit">{title}</span>
          )}
        </h2>
      </div>
      {lead && (
        <p className="head-lead max-w-sm text-base leading-relaxed text-muted-foreground text-pretty lg:pb-2">
          {lead}
        </p>
      )}
    </div>
  )
}
