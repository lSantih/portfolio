'use client'

import { useState } from 'react'
import { ArrowUpRight, Copy } from 'lucide-react'
import { setInterest, useInterest } from '@/lib/interest-store'
import { contact, interestOptions } from '@/lib/site'

const field =
  'w-full rounded-lg border border-input bg-background/60 px-4 text-base text-foreground placeholder:text-muted-foreground/70 transition-colors focus:border-foreground/50 focus:outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60'

function composeMessage(name: string, interest: string, message: string) {
  return [
    name ? `Hola, soy ${name}.` : 'Hola.',
    interest ? `Me interesa: ${interest}.` : '',
    message,
  ]
    .filter(Boolean)
    .join('\n\n')
}

export function Contact() {
  const interest = useInterest()
  const [name, setName] = useState('')
  const [message, setMessage] = useState('')
  const [status, setStatus] = useState('')

  const configured = Boolean(contact.email || contact.whatsapp)
  const text = composeMessage(name.trim(), interest, message.trim())

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setStatus('Mensaje copiado al portapapeles.')
    } catch {
      setStatus('No se pudo copiar el mensaje. Seleccionalo y copialo manualmente.')
    }
  }

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    if (contact.email) {
      const subject = interest ? `Consulta: ${interest}` : 'Consulta desde el portfolio'
      window.location.href = `mailto:${contact.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`
      setStatus('Se abrió tu aplicación de correo con el mensaje listo para enviar.')
    } else if (contact.whatsapp) {
      window.open(`https://wa.me/${contact.whatsapp}?text=${encodeURIComponent(text)}`, '_blank', 'noopener')
      setStatus('Se abrió WhatsApp con el mensaje listo para enviar.')
    } else {
      void copy()
    }
  }

  return (
    <section
      id="contacto"
      aria-labelledby="contacto-title"
      className="relative overflow-x-clip py-24 lg:py-36"
    >
      <div className="container-x grid gap-14 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-20">
        <div data-motion="0@1 0.5@0.25" data-motion-pace="2600" className="flex flex-col gap-8">
          <p className="eyebrow head-eyebrow-fade flex items-center gap-2.5">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-warm" />
            05 / Próximo proyecto · Buenos Aires, AR
          </p>
          <h2 id="contacto-title" className="display head-title contact-title text-[clamp(2.6rem,6.4vw,5.6rem)]">
            <span className="lit">Las buenas ideas merecen algo más que quedarse en</span>{' '}
            <span className="realize">ideas.</span>
          </h2>
          <p className="head-lead max-w-md text-lg leading-relaxed text-muted-foreground text-pretty">
            ¿Una web nueva, una idea por desarrollar o un proceso que querés simplificar? Construyamos algo que
            valga la pena.
          </p>
        </div>

        <form
          onSubmit={onSubmit}
          data-motion="0@1 0@0.45"
          className="sheet-in flex flex-col gap-5 rounded-2xl border border-border bg-surface p-6 sm:p-8"
          aria-describedby="contacto-nota"
        >
          <div className="flex flex-col gap-2">
            <label htmlFor="contacto-nombre" className="text-sm font-medium">
              Nombre
            </label>
            <input
              id="contacto-nombre"
              name="nombre"
              autoComplete="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Tu nombre"
              className={`${field} h-12`}
            />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="contacto-interes" className="text-sm font-medium">
              Me interesa
            </label>
            <select
              id="contacto-interes"
              name="interes"
              value={interest}
              onChange={(event) => setInterest(event.target.value)}
              className={`${field} h-12 appearance-none`}
            >
              <option value="">Elegí una opción</option>
              {interestOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="contacto-mensaje" className="text-sm font-medium">
              Contame tu idea
            </label>
            <textarea
              id="contacto-mensaje"
              name="mensaje"
              required
              rows={4}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Qué querés construir o simplificar"
              className={`${field} resize-y py-3 leading-relaxed`}
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="submit"
              className="inline-flex h-12 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-85"
            >
              {configured ? 'Hablemos de tu proyecto' : 'Copiar mensaje'}
              {configured ? (
                <ArrowUpRight className="size-4" aria-hidden="true" />
              ) : (
                <Copy className="size-4" aria-hidden="true" />
              )}
            </button>
            {configured && (
              <button
                type="button"
                onClick={copy}
                className="inline-flex h-12 items-center gap-2 rounded-lg border border-foreground/15 px-4 text-sm font-medium transition-colors hover:border-foreground/50"
              >
                <Copy className="size-4" aria-hidden="true" />
                Copiar
              </button>
            )}
          </div>

          <p id="contacto-nota" className="text-sm leading-relaxed text-muted-foreground text-pretty">
            {contact.email
              ? 'El formulario abre tu correo con el mensaje redactado; no se envía nada sin que lo confirmes.'
              : contact.whatsapp
                ? 'El formulario abre WhatsApp con el mensaje redactado; no se envía nada sin que lo confirmes.'
                : 'Todavía no hay un canal de contacto configurado en este sitio, así que el formulario no envía nada: prepara tu mensaje para que lo copies.'}
          </p>
          <p role="status" aria-live="polite" className="min-h-5 text-sm text-foreground">
            {status}
          </p>
        </form>
      </div>
    </section>
  )
}
