export function KrushnaLogo({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex items-center font-sans text-lg font-semibold tracking-[-0.03em] text-foreground select-none ${className ?? ''}`}
    >
      Krushna
    </span>
  )
}

export function KrushnaLogoBadge({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex h-14 min-w-36 items-center justify-center rounded-lg border border-hairline bg-card px-6 text-foreground ${className ?? ''}`}
    >
      <KrushnaLogo className="text-2xl tracking-[-0.04em]" />
    </span>
  )
}
