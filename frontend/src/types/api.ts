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
