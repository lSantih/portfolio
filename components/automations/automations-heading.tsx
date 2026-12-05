import type { CSSProperties } from 'react'

/*
 * The title performs the service it describes.
 *
 * "tareas." begins as a careless pile of identical copies, the same task done by
 * hand again and again. One by one the copies are absorbed into a single word:
 * less work. Then "Más posibilidades." is run through a process, letter by
 * letter in reading order: each glyph leaves its disordered position, locks onto
 * a strict baseline as the process front passes in warm light, and cools into
 * its final form. Everything resolves from the section's scroll progress.
 */

const ECHOES = [
  { dx: -0.34, dy: -0.62, dr: -6, o: 0.6, at: 0.04, fill: false },
  { dx: 0.52, dy: -0.3, dr: 4.5, o: 0.5, at: 0.08, fill: true },
  { dx: -0.18, dy: 0.46, dr: 3, o: 0.5, at: 0.12, fill: false },
  { dx: 0.86, dy: 0.22, dr: -3.5, o: 0.42, at: 0.16, fill: false },
  { dx: 0.28, dy: -0.95, dr: 7, o: 0.38, at: 0.2, fill: true },
  { dx: -0.62, dy: 0.08, dr: -9, o: 0.34, at: 0.24, fill: false },
]

const RESULT = ['Más', 'posibilidades.']
/** Each glyph spends 3 slots locking in and 3 more cooling from warm light. */
const TRAIL_SLOTS = 6

function jitter(index: number, salt: number) {
  const x = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453
  return Math.round(((x - Math.floor(x)) * 2 - 1) * 1000) / 1000
}

export function AutomationsHeading({ id, className }: { id: string; className?: string }) {
  const glyphCount = RESULT.reduce((total, word) => total + word.length, 0)
  let index = 0

  return (
    <div
      data-motion="0@1 0.25@0.25"
      data-motion-pace="2600"
      className={`flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between lg:gap-16 ${className ?? ''}`}
    >
      <div className="flex flex-col gap-5">
        <p className="eyebrow head-eyebrow">Sistemas inteligentes</p>
        <h2
          id={id}
          className="display head-title kin text-[clamp(2.25rem,5vw,4rem)]"
          style={{ '--slots': glyphCount + TRAIL_SLOTS } as CSSProperties}
        >
          <span className="sr-only">Menos tareas. Más posibilidades.</span>
          <span aria-hidden="true" className="kin-line">
            <span className="lit kin-lead">Menos </span>
            <span className="kin-stack">
              {ECHOES.map((echo, i) => (
                <span
                  key={i}
                  className="kin-echo"
                  data-fill={echo.fill || undefined}
                  style={
                    {
                      '--dx': `${echo.dx}em`,
                      '--dy': `${echo.dy}em`,
                      '--dr': `${echo.dr}deg`,
                      '--o': echo.o,
                      '--at': echo.at,
                    } as CSSProperties
                  }
                >
                  tareas.
                </span>
              ))}
              <span className="lit kin-master">tareas.</span>
            </span>
          </span>
          <span aria-hidden="true" className="kin-line">
            <span className="kin-result">
              {RESULT.map((word, w) => (
                <span key={word} className="kin-word">
                  {word.split('').map((glyph) => {
                    const i = index++
                    return (
                      <span
                        key={i}
                        className="kin-glyph"
                        style={
                          {
                            '--i': i,
                            '--dx': `${jitter(i, 1) * 0.08}em`,
                            '--dy': `${jitter(i, 2) * 0.32}em`,
                            '--dr': `${jitter(i, 3) * 14}deg`,
                          } as CSSProperties
                        }
                      >
                        {glyph}
                      </span>
                    )
                  })}
                  {w < RESULT.length - 1 && ' '}
                </span>
              ))}
              <span className="kin-rail" />
            </span>
          </span>
        </h2>
      </div>
      <p className="head-lead max-w-sm text-base leading-relaxed text-muted-foreground text-pretty lg:pb-2">
        Transformá procesos cotidianos en sistemas que trabajan por vos.
      </p>
    </div>
  )
}
