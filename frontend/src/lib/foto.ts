import type { Genero } from '../types'

export interface FotosTraje {
  imagen_url_femenina: string | null
  imagen_url_masculina: string | null
  imagen_url_pareja: string | null
}

/** Foto del género elegido; si falta, cae a la del otro género y después a la de pareja. */
export function fotoPorGenero(traje: FotosTraje, genero: Genero): string | null {
  const principal = genero === 'mujer' ? traje.imagen_url_femenina : traje.imagen_url_masculina
  const alterna = genero === 'mujer' ? traje.imagen_url_masculina : traje.imagen_url_femenina
  return principal ?? alterna ?? traje.imagen_url_pareja ?? null
}

/** Vista previa de catálogo: la foto en pareja primero; si no hay, la del género elegido. */
export function fotoCatalogo(traje: FotosTraje, genero: Genero): string | null {
  return traje.imagen_url_pareja ?? fotoPorGenero(traje, genero)
}
