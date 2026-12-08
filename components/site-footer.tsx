import { ArrowUpRight } from 'lucide-react'
import { buildWhatsappUrl, contact } from '@/lib/site'

const footerLinks = [
  { href: '#proyectos', label: 'Proyectos' },
  { href: '#automatizaciones', label: 'Automatizaciones' },
  { href: '#proceso', label: 'Cómo trabajo' },
  { href: '#contacto', label: 'Contacto' },
] as const

export function SiteFooter() {
  const whatsappHref = buildWhatsappUrl(
    'Hola! Te escribo desde tu portfolio para consultarte por un proyecto.',
  )
  const linkedinHref = contact.linkedinUrl.trim()

  return (
    <footer className="border-t border-white/10 bg-background">
      <div className="container-x flex flex-col gap-6 py-10 lg:flex-row lg:items-center lg:justify-between lg:gap-8 lg:py-11">
        <div className="flex shrink-0 items-baseline gap-3">
          <a
            href="#inicio"
            aria-label="S. — Volver al inicio"
            className="text-lg font-semibold leading-none tracking-[-0.05em] text-foreground transition-opacity duration-200 hover:opacity-80"
          >
            S.
          </a>
          <span className="font-mono text-xs tracking-[0.06em] text-muted-foreground/70">
            © 2026
          </span>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between lg:justify-end lg:gap-7">
          <nav aria-label="Navegación del pie de página">
            <ul className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
              {footerLinks.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    className="whitespace-nowrap transition-colors duration-200 hover:text-foreground"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          {(linkedinHref || whatsappHref) && (
            <>
              <span aria-hidden="true" className="hidden h-3.5 w-px shrink-0 bg-white/10 lg:block" />

              <div className="flex shrink-0 items-center gap-5 text-sm">
                {linkedinHref && (
                  <a
                    href={linkedinHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex items-center gap-1 whitespace-nowrap text-muted-foreground transition-colors duration-200 hover:text-foreground"
                  >
                    LinkedIn
                    <ArrowUpRight
                      className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      aria-hidden="true"
                    />
                  </a>
                )}

                {whatsappHref && (
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex items-center gap-1 whitespace-nowrap font-medium text-foreground/90 transition-colors duration-200 hover:text-warm"
                  >
                    WhatsApp
                    <ArrowUpRight
                      className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      aria-hidden="true"
                    />
                  </a>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </footer>
  )
}
