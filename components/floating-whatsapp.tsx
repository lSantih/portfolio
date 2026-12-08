'use client'

import { useEffect, useMemo, useState } from 'react'
import { useInterest } from '@/lib/interest-store'
import { buildWhatsappUrl } from '@/lib/site'
import { cn } from '@/lib/utils'
import { WhatsappIcon } from './whatsapp-icon'

/**
 * Discreet floating WhatsApp shortcut in the bottom-right corner.
 * Appears smoothly after scrolling past the Hero and steps aside once #contacto is in view.
 */
export function FloatingWhatsapp() {
  const interest = useInterest()
  const [pastHero, setPastHero] = useState(false)
  const [contactVisible, setContactVisible] = useState(false)

  useEffect(() => {
    const updateScroll = () => {
      const threshold = Math.min(420, window.innerHeight * 0.55)
      setPastHero(window.scrollY > threshold)
    }

    updateScroll()
    window.addEventListener('scroll', updateScroll, { passive: true })
    window.addEventListener('resize', updateScroll)

    const contactSection = document.getElementById('contacto')
    let observer: IntersectionObserver | null = null
    if (contactSection && typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          setContactVisible(entries.some((entry) => entry.isIntersecting))
        },
        { threshold: 0.25 },
      )
      observer.observe(contactSection)
    }

    return () => {
      window.removeEventListener('scroll', updateScroll)
      window.removeEventListener('resize', updateScroll)
      observer?.disconnect()
    }
  }, [])

  const href = useMemo(() => {
    const text = interest
      ? `Hola! Me interesa ${interest}. ¿Podemos charlar?`
      : 'Hola! Te escribo desde tu portfolio para consultarte por un proyecto.'
    return buildWhatsappUrl(text)
  }, [interest])

  if (!href) return null

  const visible = pastHero && !contactVisible

  return (
    <div
      className={cn(
        'fixed bottom-5 right-5 z-40 transition-all duration-300 ease-out sm:bottom-7 sm:right-7',
        visible
          ? 'translate-y-0 opacity-100'
          : 'pointer-events-none translate-y-3 opacity-0',
      )}
      aria-hidden={!visible || undefined}
    >
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        tabIndex={visible ? 0 : -1}
        aria-label="Escribir por WhatsApp"
        className="group/float relative inline-flex size-12 items-center justify-center rounded-full border border-amber-400/35 bg-[#111112] text-warm shadow-[0_12px_32px_-8px_rgb(0_0_0/0.85),0_2px_10px_rgb(0_0_0/0.45)] transition-all duration-200 hover:border-amber-400/65 hover:bg-[#17181b] hover:shadow-[0_16px_38px_-8px_rgb(0_0_0/0.9),0_0_24px_-8px_rgb(240_181_111/0.25)] active:scale-95"
      >
        <WhatsappIcon className="size-5 transition-transform duration-200 group-hover/float:scale-105" />
        <span
          aria-hidden="true"
          className="absolute right-0.5 top-0.5 size-2.5 rounded-full bg-warm ring-2 ring-[#111112]"
        />
        <span className="sr-only">Escribir por WhatsApp</span>
      </a>
    </div>
  )
}
