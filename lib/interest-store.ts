'use client'

import { useSyncExternalStore } from 'react'

let interest = ''
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Carries the service picked in pricing or automations into the contact form. */
export function setInterest(value: string) {
  interest = value
  listeners.forEach((l) => l())
}

export function useInterest() {
  return useSyncExternalStore(
    subscribe,
    () => interest,
    () => '',
  )
}
