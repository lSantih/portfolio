import { automations } from '@/lib/site'
import { AutomationsHeading } from './automations-heading'
import { AutomationGallery } from './automation-gallery'

export function Automations() {
  return (
    <section
      id="automatizaciones"
      aria-labelledby="automatizaciones-title"
      className="relative overflow-x-clip py-24 lg:py-32"
    >
      <div className="flex flex-col gap-12 lg:gap-14">
        <AutomationsHeading id="automatizaciones-title" className="container-x" />
        <AutomationGallery automations={automations} />
      </div>
    </section>
  )
}
