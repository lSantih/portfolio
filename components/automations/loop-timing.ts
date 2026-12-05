/** A forward-only cinematic loop: let the result breathe, then dissolve to the next run. */
export const RESULT_HOLD = 1.15
export const LOOP_FADE = 0.28

export function sampleLoop(elapsed: number, duration: number) {
  const cycle = duration + RESULT_HOLD + LOOP_FADE
  const phase = ((elapsed % cycle) + cycle) % cycle
  const fadeOutAt = duration + RESULT_HOLD
  const alpha = phase >= fadeOutAt
    ? Math.max(0, 1 - (phase - fadeOutAt) / LOOP_FADE)
    : elapsed >= cycle && phase < LOOP_FADE
      ? phase / LOOP_FADE
      : 1
  return { t: Math.min(phase, duration), alpha, cycle }
}
