import { useTheme } from '../context/ThemeContext'

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="rounded-full border border-brand-border bg-brand-surface px-4 py-2 text-sm font-medium text-brand-text transition hover:border-brand-primary"
      aria-label="Cambiar tema"
    >
      {theme === 'light' ? '🌙 Modo Oscuro/Dorado' : '☀️ Modo Claro'}
    </button>
  )
}
