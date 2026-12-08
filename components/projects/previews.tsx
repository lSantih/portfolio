import { memo, type ComponentType } from 'react'
import type { Project } from '@/lib/site'
import { FormaConcept } from './concepts/forma'
import { NorteConcept } from './concepts/norte'
import { OrbitaConcept } from './concepts/orbita'
import { SaldoConcept } from './concepts/saldo'

export type ConceptProps = {
  /** Renders the content below the fold (expanded view). */
  expanded?: boolean
  /** Runs ambient motion; off for cards that are not in front. */
  live?: boolean
  /** Picks `mobileImage` when rendering a screenshot-backed project inside a phone frame. */
  viewport?: 'desktop' | 'mobile'
}

/** Coded previews by project id. Projects without one fall back to their screenshot. */
const coded: Record<string, ComponentType<ConceptProps>> = {
  forma: FormaConcept,
  saldo: SaldoConcept,
  norte: NorteConcept,
  orbita: OrbitaConcept,
}

function ScreenshotPreview({
  project,
  viewport = 'desktop',
}: {
  project: Project
  viewport?: 'desktop' | 'mobile'
}) {
  const src = viewport === 'mobile' ? (project.mobileImage ?? project.image) : project.image
  return (
    <div className="concept-canvas font-sans">
      <div className="concept-fold">
        {src ? (
          <img
            src={src}
            alt=""
            draggable={false}
            decoding="async"
            className="absolute inset-0 size-full object-cover object-top"
          />
        ) : (
          <div className="flex size-full flex-col justify-end gap-3 p-8 @xl:p-16">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-c-muted">{project.kind}</p>
            <p className="text-6xl font-medium tracking-tighter @xl:text-8xl">{project.name}</p>
          </div>
        )}
      </div>
    </div>
  )
}

/**
 * Presentational preview of a project. It is decorative for assistive tech:
 * the surrounding gallery and dialog carry the project's name and description.
 */
export const ProjectPreview = memo(function ProjectPreview({
  project,
  ...props
}: { project: Project } & ConceptProps) {
  const Coded = coded[project.id]
  return (
    <div aria-hidden="true">
      {Coded ? <Coded {...props} /> : <ScreenshotPreview project={project} viewport={props.viewport} />}
    </div>
  )
})
