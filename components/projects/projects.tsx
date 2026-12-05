import { projects } from '@/lib/site'
import { SectionRule } from '../motion/section-rule'
import { SectionHeading } from '../section-heading'
import { ProjectGallery } from './project-gallery'

export function Projects() {
  return (
    <section id="proyectos" aria-labelledby="proyectos-title" className="relative overflow-x-clip py-24 lg:py-32">
      <SectionRule drawn />
      <div className="flex flex-col gap-12 lg:gap-14">
        <SectionHeading
          construct
          id="proyectos-title"
          className="container-x"
          eyebrow="Trabajos seleccionados"
          title={
            <>
              Ideas convertidas
              <br />
              en realidad.
            </>
          }
          lead="Experiencias web que combinan una identidad visual cuidada con una navegación clara y funcional."
        />
        <ProjectGallery projects={projects} />
      </div>
    </section>
  )
}
