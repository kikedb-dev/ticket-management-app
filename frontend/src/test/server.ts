import { HttpResponse, http } from 'msw'
import { setupServer } from 'msw/node'
import type { TicketSummary } from '@/features/tickets/types'
import type { Paginated, User } from '@/types/api'

/** Una página del listado con los tickets indicados. */
export function ticketsPage(
  tickets: TicketSummary[],
  meta: Partial<Paginated<TicketSummary>['meta']> = {},
): Paginated<TicketSummary> {
  return {
    data: tickets,
    meta: {
      current_page: 1,
      last_page: 1,
      per_page: 20,
      total: tickets.length,
      from: tickets.length === 0 ? null : 1,
      to: tickets.length === 0 ? null : tickets.length,
      ...meta,
    },
  }
}

/** Ticket de prueba; cada prueba cambia solo lo que le importa. */
export function makeTicket(overrides: Partial<TicketSummary> = {}): TicketSummary {
  return {
    id: 128,
    title: 'No puedo acceder a la VPN desde casa',
    status: 'in_progress',
    priority: 'high',
    requester: { id: 4, name: 'Diego Fuentes' },
    assignee: { id: 2, name: 'Marta Soto' },
    created_at: '2026-11-26T12:15:00+00:00',
    ...overrides,
  }
}

/**
 * API simulada para las pruebas (MSW). Intercepta las solicitudes reales de axios, así se
 * prueban el cliente HTTP, la caché y el router tal como funcionan en el navegador.
 * Cada prueba define las respuestas que necesita con server.use(...). Por defecto, el
 * listado de tickets responde una página vacía.
 */
export const server = setupServer(
  http.get('/api/v1/tickets', () => HttpResponse.json(ticketsPage([]))),
)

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
