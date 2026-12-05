'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Menu, X } from 'lucide-react'
import { nav } from '@/lib/site'
import { cn } from '@/lib/utils'

// Sections without their own navigation item belong to the preceding topic.
const sectionLinks: Record<string, string> = {
  inicio: '#inicio', proyectos: '#proyectos', automatizaciones: '#automatizaciones',
  'sobre-mi': '#sobre-mi', proceso: '#sobre-mi', precios: '#precios',
  faq: '#precios', preguntas: '#precios', contacto: '#contacto',
}

export function SiteHeader() {
  const [active, setActive] = useState('#inicio')
  const [open, setOpen] = useState(false)
  const header = useRef<HTMLElement>(null)
  const menuButton = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>('main > section[id]'))
    let frame = 0
    const update = () => {
      frame = 0
      // Measure against the reading area, not a narrow intersection strip.
      const line = (header.current?.querySelector('.site-header-inner')?.getBoundingClientRect().height ?? 68)
        + Math.min(112, window.innerHeight * 0.12)
      let next = '#inicio'
      for (const section of sections) {
        if (section.getBoundingClientRect().top > line) break
        next = sectionLinks[section.id] ?? next
      }
      if (window.scrollY > 0 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 3) next = '#contacto'
      setActive(previous => previous === next ? previous : next)
    }
    const schedule = () => { if (!frame) frame = window.requestAnimationFrame(update) }
    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    window.addEventListener('hashchange', schedule)
    const observer = new ResizeObserver(schedule)
    const main = document.querySelector('main')
    if (main) observer.observe(main)
    return () => {
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      window.removeEventListener('hashchange', schedule)
      observer.disconnect()
      if (frame) cancelAnimationFrame(frame)
    }
  }, [])

  useEffect(() => {
    const wide = window.matchMedia('(min-width: 900px)')
    const closeWide = () => { if (wide.matches) setOpen(false) }
    wide.addEventListener('change', closeWide)
    return () => wide.removeEventListener('change', closeWide)
  }, [])

  useEffect(() => {
    if (!open) return
    const close = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setOpen(false); menuButton.current?.focus() }
    }
    const outside = (e: PointerEvent) => {
      if (e.target instanceof Node && !header.current?.contains(e.target)) setOpen(false)
    }
    document.addEventListener('keydown', close)
    document.addEventListener('pointerdown', outside)
    return () => {
      document.removeEventListener('keydown', close)
      document.removeEventListener('pointerdown', outside)
    }
  }, [open])

  return (
    <header ref={header} className="site-header">
      <div className="container-x site-header-inner">
        <a href="#inicio" onClick={() => setOpen(false)} className="site-header-brand" aria-label="S. — Inicio">S.</a>
        <nav aria-label="Principal" className="site-header-nav">
          <ul>
            {nav.map(item => (
              <li key={item.href}>
                <a href={item.href} aria-current={active === item.href ? 'location' : undefined} className="site-header-link">{item.label}</a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="site-header-actions">
          <a href="#contacto" onClick={() => setOpen(false)} className="site-header-cta" aria-current={active === '#contacto' ? 'location' : undefined}>
            Hablemos <ArrowUpRight size={16} aria-hidden="true" />
          </a>
          <button ref={menuButton} type="button" className="site-header-menu" aria-expanded={open} aria-controls="menu-movil" onClick={() => setOpen(value => !value)} aria-label={open ? 'Cerrar menú' : 'Abrir menú'}>
            {open ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
        </div>
      </div>
      <nav id="menu-movil" aria-label="Principal móvil" className={cn('site-header-mobile', !open && 'site-header-mobile-closed')}>
        <ul className="container-x">
          {nav.map(item => (
            <li key={item.href}>
              <a href={item.href} onClick={() => setOpen(false)} aria-current={active === item.href ? 'location' : undefined} className="site-header-link">{item.label}</a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  )
}
