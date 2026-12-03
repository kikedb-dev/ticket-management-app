import { HttpResponse, http } from 'msw'
import { setupServer } from 'msw/node'
import type { TicketComment } from '@/features/tickets/comments/comments-query'
import type { TicketDetail, TicketSummary } from '@/features/tickets/types'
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

/** Una página de comentarios. */
export function commentsPage(
  comments: TicketComment[],
  meta: Partial<Paginated<TicketComment>['meta']> = {},
): Paginated<TicketComment> {
  return {
    data: comments,
    meta: {
      current_page: 1,
      last_page: 1,
      per_page: 20,
      total: comments.length,
      from: comments.length === 0 ? null : 1,
      to: comments.length === 0 ? null : comments.length,
      ...meta,
    },
  }
}

/** Comentario de prueba. */
export function makeComment(overrides: Partial<TicketComment> = {}): TicketComment {
  return {
    id: 31,
    body: 'Hola, Diego. ¿Qué versión del cliente VPN tienes instalada?',
    author: { id: 2, name: 'Marta Soto', role: 'agent' },
    created_at: '2026-11-26T12:40:00+00:00',
    ...overrides,
  }
}

/** Detalle de prueba: un ticket abierto, sin responsable, visto por un solicitante. */
export function makeTicketDetail(overrides: Partial<TicketDetail> = {}): TicketDetail {
  return {
    ...makeTicket({ status: 'open', priority: 'medium', assignee: null }),
    description: 'Desde ayer la conexión a la VPN falla al validar el usuario.',
    updated_at: '2026-11-26T13:15:00+00:00',
    resolved_at: null,
    version: 1,
    can: {
      comment: true,
      assign: false,
      change_priority: false,
      change_status_to: [],
      view_history: false,
    },
    ...overrides,
  }
}

/**
 * API simulada para las pruebas (MSW). Intercepta las solicitudes reales de axios, así se
 * prueban el cliente HTTP, la caché y el router tal como funcionan en el navegador.
 * Cada prueba define las respuestas que necesita con server.use(...). Por defecto, el
 * listado responde una página vacía y el detalle, un ticket de prueba con el número pedido.
 */
export const server = setupServer(
  http.get('/api/v1/tickets', () => HttpResponse.json(ticketsPage([]))),
  http.get('/api/v1/tickets/:id', ({ params }) =>
    HttpResponse.json({ data: makeTicketDetail({ id: Number(params.id) }) }),
  ),
  http.get('/api/v1/tickets/:id/comments', () => HttpResponse.json(commentsPage([]))),
  http.get('/api/v1/tickets/:id/activities', () => HttpResponse.json(ticketsPage([]))),
  http.get('/api/v1/assignees', () =>
    HttpResponse.json({
      data: [
        { id: 1, name: 'Carla Méndez', role: 'admin' },
        { id: 2, name: 'Marta Soto', role: 'agent' },
        { id: 3, name: 'Javier Rojas', role: 'agent' },
      ],
    }),
  ),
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
