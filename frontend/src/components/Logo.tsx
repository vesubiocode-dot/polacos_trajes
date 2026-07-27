export function Logo() {
  return (
    <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full border border-brand-border bg-brand-surface">
      <img
        src="/assets/logo.png"
        alt="Logo del ballet"
        className="h-full w-full object-cover"
        onError={(e) => {
          e.currentTarget.style.display = 'none'
        }}
      />
    </div>
  )
}
