export type Rol = 'admin' | 'bailarin'

export interface Perfil {
  id: string
  nombre: string
  rol: Rol
  created_at: string
}

export type Genero = 'hombre' | 'mujer'

export interface Traje {
  id: string
  nombre: string
  imagen_url_femenina: string | null
  imagen_public_id_femenina: string | null
  imagen_url_masculina: string | null
  imagen_public_id_masculina: string | null
  imagen_url_pareja: string | null
  imagen_public_id_pareja: string | null
  created_at: string
}

export interface Parte {
  id: string
  traje_id: string
  genero: Genero
  nombre: string
  created_at: string
}

export interface ParteTalle {
  id: string
  parte_id: string
  talle: string
  stock_total: number
  stock_disponible: number
}

export type EstadoRetiro = 'retirado' | 'devuelto' | 'atrasado'

export interface Retiro {
  id: string
  traje_id: string
  evento_id: string
  bailarin_id: string
  fecha_retiro: string
  estado: EstadoRetiro
  fecha_devolucion_real: string | null
  notas: string | null
  created_at: string
}

export interface RetiroItem {
  id: string
  retiro_id: string
  parte_talle_id: string
  created_at: string
}

export interface ParteConTalles extends Parte {
  talles: ParteTalle[]
}

export interface TrajeConPartes extends Traje {
  partes: ParteConTalles[]
}

export interface Evento {
  id: string
  nombre: string
  fecha: string | null
  notas: string | null
  created_at: string
}
