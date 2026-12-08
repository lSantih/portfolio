'use client'

import { useSyncExternalStore } from 'react'

export type InterestSnapshot = {
  value: string
  /** Increments when a service is picked from another section (e.g. Pricing or Automations). */
  pulse: number
}

const SERVER_SNAPSHOT: InterestSnapshot = { value: '', pulse: 0 }
let snapshot: InterestSnapshot = SERVER_SNAPSHOT
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/**
 * Carries the service picked in pricing or automations into the contact form.
 * Pass `{ silent: true }` when updating directly from the contact select itself.
 */
export function setInterest(value: string, options?: { silent?: boolean }) {
  const nextPulse = options?.silent ? snapshot.pulse : snapshot.pulse + 1
  if (snapshot.value === value && snapshot.pulse === nextPulse) return
  snapshot = { value, pulse: nextPulse }
  listeners.forEach((l) => l())
}

/** Preselects a service and smoothly scrolls to the Contact section. */
export function navigateToContactWithInterest(
  value: string,
  event?: { preventDefault: () => void },
) {
  setInterest(value)
  if (typeof window === 'undefined') return
  const target = document.getElementById('contacto')
  if (!target) return
  event?.preventDefault()
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })
  window.history.replaceState(null, '', '#contacto')
}

export function useInterest() {
  return useSyncExternalStore(
    subscribe,
    () => snapshot.value,
    () => SERVER_SNAPSHOT.value,
  )
}

export function useInterestState() {
  return useSyncExternalStore(
    subscribe,
    () => snapshot,
    () => SERVER_SNAPSHOT,
  )
}
