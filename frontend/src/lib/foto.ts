import type { Genero } from '../types'

export function fotoPorGenero(
  traje: { imagen_url_femenina: string | null; imagen_url_masculina: string | null },
  genero: Genero,
) {
  return genero === 'mujer' ? traje.imagen_url_femenina : traje.imagen_url_masculina
}
