import { createContext, useContext, useState, type ReactNode } from 'react'
import type { Genero } from '../types'

interface GeneroContextValue {
  genero: Genero | null
  setGenero: (genero: Genero | null) => void
}

const GeneroContext = createContext<GeneroContextValue | null>(null)

const STORAGE_KEY = 'trajes-polaca-genero-bailarin'

function getInitialGenero(): Genero | null {
  const stored = sessionStorage.getItem(STORAGE_KEY)
  return stored === 'hombre' || stored === 'mujer' ? stored : null
}

export function GeneroProvider({ children }: { children: ReactNode }) {
  const [genero, setGeneroState] = useState<Genero | null>(getInitialGenero)

  function setGenero(value: Genero | null) {
    setGeneroState(value)
    if (value) sessionStorage.setItem(STORAGE_KEY, value)
    else sessionStorage.removeItem(STORAGE_KEY)
  }

  return <GeneroContext.Provider value={{ genero, setGenero }}>{children}</GeneroContext.Provider>
}

export function useGenero() {
  const ctx = useContext(GeneroContext)
  if (!ctx) throw new Error('useGenero debe usarse dentro de GeneroProvider')
  return ctx
}
