export function SiteFooter() {
  return (
    <footer className="border-t border-border py-8">
      <div className="container-x flex flex-col gap-3 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p>
          <span className="font-semibold text-foreground">S.</span>
          <span aria-hidden="true"> · </span>
          Portfolio personal — Buenos Aires
        </p>
        <p className="eyebrow">Diseño · Ingeniería · IA</p>
      </div>
    </footer>
  )
}
