// Contratos compartidos con la API (docs/api.md). Los tipos propios de una
// funcionalidad viven junto a ella, en features/.

export type UserRole = 'user' | 'agent' | 'admin'

/** Cuenta con la sesión iniciada: GET /api/v1/me. */
export interface User {
  id: number
  name: string
  email: string
  role: UserRole
  locale: 'es' | 'en'
}

/** Las respuestas de un solo recurso vienen envueltas en "data". */
export interface DataEnvelope<T> {
  data: T
}

/** Listado paginado de Laravel: los elementos en "data" y la página en "meta". */
export interface Paginated<T> {
  data: T[]
  meta: {
    current_page: number
    last_page: number
    per_page: number
    total: number
    /** Posición del primer y último elemento de la página; null si la página está vacía. */
    from: number | null
    to: number | null
  }
}

/** Referencia a otra cuenta dentro de un ticket: solo id y nombre (sin correo). */
export interface PersonRef {
  id: number
  name: string
}
