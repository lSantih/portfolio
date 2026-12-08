import { About } from '@/components/about/about'
import { Automations } from '@/components/automations/automations'
import { Contact } from '@/components/contact'
import { Faq } from '@/components/faq'
import { FloatingWhatsapp } from '@/components/floating-whatsapp'
import { Hero } from '@/components/hero/hero'
import { ScrollMotion } from '@/components/motion/scroll-motion'
import { Pricing } from '@/components/pricing'
import { Process } from '@/components/process'
import { Projects } from '@/components/projects/projects'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'

export default function Page() {
  return (
    <>
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:text-primary-foreground"
      >
        Saltar al contenido
      </a>
      <SiteHeader />
      <main id="contenido">
        <Hero />
        <Projects />
        <Automations />
        <About />
        <Process />
        <Pricing />
        <Faq />
        <Contact />
      </main>
      <SiteFooter />
      <FloatingWhatsapp />
      <ScrollMotion />
    </>
  )
}
