import { HttpResponse, http } from 'msw'
import { setupServer } from 'msw/node'
import type { User } from '@/types/api'

/**
 * API simulada para las pruebas (MSW). Intercepta las solicitudes reales de axios, así se
 * prueban el cliente HTTP, la caché y el router tal como funcionan en el navegador.
 * Cada prueba define las respuestas que necesita con server.use(...).
 */
export const server = setupServer()

export const demoAdmin: User = {
  id: 1,
  name: 'Carla Méndez',
  email: 'admin@demo.test',
  role: 'admin',
  locale: 'es',
}

/** GET /api/v1/me responde con la cuenta indicada: hay sesión. */
export function signedInAs(user: User = demoAdmin) {
  return http.get('/api/v1/me', () => HttpResponse.json({ data: user }))
}

/** GET /api/v1/me responde 401: no hay sesión. */
export function signedOut() {
  return http.get('/api/v1/me', () =>
    HttpResponse.json({ message: 'Debes iniciar sesión para continuar.' }, { status: 401 }),
  )
}
