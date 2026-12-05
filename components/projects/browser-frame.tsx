import type { Project } from '@/lib/site'
import { cn } from '@/lib/utils'

/**
 * Browser window around a project preview. The viewport is the container the
 * preview scales against, so the same preview fits a gallery card or the dialog.
 */
export function BrowserFrame({
  project,
  scrollable = false,
  className,
  children,
}: {
  project: Project
  /** Lets the viewport scroll on large screens (expanded view). */
  scrollable?: boolean
  className?: string
  children: React.ReactNode
}) {
  return (
    <div
      className={cn(
        'project-frame flex flex-col overflow-hidden rounded-xl bg-secondary p-1 ring-1 ring-foreground/15',
        project.status === 'concepto' && `concept-${project.id}`,
        className,
      )}
    >
      <div className="flex h-7 shrink-0 items-center gap-3 rounded-t-lg bg-c-panel px-3 text-c-muted sm:h-8">
        <span aria-hidden="true" className="flex w-10 items-center gap-1.5">
          <span className="size-1.5 rounded-full bg-current opacity-50" />
          <span className="size-1.5 rounded-full bg-current opacity-50" />
          <span className="size-1.5 rounded-full bg-current opacity-50" />
        </span>
        <span className="mx-auto truncate font-mono text-[0.6875rem] leading-none">{project.url}</span>
        <span aria-hidden="true" className="w-10" />
      </div>
      <div
        className={cn(
          '@container relative overflow-hidden rounded-b-lg bg-c-bg',
          scrollable &&
            'lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain lg:[scrollbar-color:var(--c-muted)_transparent] lg:[scrollbar-width:thin]',
        )}
        {...(scrollable
          ? { tabIndex: 0, role: 'group', 'aria-label': `Vista previa de ${project.name}, desplazable` }
          : {})}
      >
        {children}
      </div>
    </div>
  )
}
