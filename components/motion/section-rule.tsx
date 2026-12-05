/**
 * The hairline that opens a section. Static by default; `drawn` sweeps it across
 * the page as the section arrives, reserved for the one transition that earns it.
 */
export function SectionRule({ drawn = false }: { drawn?: boolean }) {
  if (!drawn) {
    return <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px bg-border" />
  }
  return (
    <div aria-hidden="true" data-motion="0@1 0@0.4" className="section-rule">
      <span />
    </div>
  )
}
