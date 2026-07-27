import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { Logo } from '../components/Logo'
import { ThemeToggle } from '../components/ThemeToggle'
import { useAuth } from '../context/AuthContext'

export function LoginPage() {
  const { session, signIn } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (session) return <Navigate to="/" replace />

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    const { error } = await signIn(email, password)
    setSubmitting(false)
    if (error) setError(error)
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-brand-bg px-4 text-brand-text">
      <div className="absolute right-6 top-6">
        <ThemeToggle />
      </div>

      <Logo />
      <h1 className="text-2xl font-semibold">Trajes Polaca</h1>

      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-2xl border border-brand-border bg-brand-surface p-6 shadow-sm"
      >
        <label className="mb-1 block text-sm font-medium text-brand-text-muted" htmlFor="email">
          Email
        </label>
        <input
          id="email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mb-4 w-full rounded-lg border border-brand-border bg-brand-bg px-3 py-2 text-brand-text outline-none focus:border-brand-primary"
        />

        <label className="mb-1 block text-sm font-medium text-brand-text-muted" htmlFor="password">
          Contraseña
        </label>
        <input
          id="password"
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mb-4 w-full rounded-lg border border-brand-border bg-brand-bg px-3 py-2 text-brand-text outline-none focus:border-brand-primary"
        />

        {error && <p className="mb-4 text-sm text-brand-primary">{error}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-brand-primary py-2 font-medium text-brand-primary-contrast transition hover:bg-brand-primary-hover disabled:opacity-60"
        >
          {submitting ? 'Ingresando…' : 'Ingresar'}
        </button>
      </form>
    </div>
  )
}
