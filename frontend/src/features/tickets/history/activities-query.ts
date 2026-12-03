import { infiniteQueryOptions } from '@tanstack/react-query'
import { http } from '@/services/http'
import type { Paginated, PersonRef } from '@/types/api'
import type { TicketPriority, TicketStatus } from '../types'

interface ActivityBase {
  id: number
  actor: PersonRef
  created_at: string
}

/**
 * Evento del historial: GET /api/v1/tickets/{id}/activities (docs/api.md, DEC-006).
 * La forma de "changes" depende del evento; TypeScript lo sabe gracias a la unión discriminada.
 */
export type TicketActivity = ActivityBase &
  (
    | { event: 'created'; changes: null }
    | { event: 'assignee_changed'; changes: { from: PersonRef | null; to: PersonRef | null } }
    | { event: 'status_changed'; changes: { from: TicketStatus; to: TicketStatus } }
    | { event: 'priority_changed'; changes: { from: TicketPriority; to: TicketPriority } }
  )

export function activitiesKey(ticketId: number) {
  return ['tickets', 'activities', ticketId] as const
}

/**
 * Historial de un ticket, del evento más reciente al más antiguo (RF-14). Solo administradores.
 * La API entrega 20 eventos por página; "Mostrar más" pide la siguiente.
 */
export function activitiesQuery(ticketId: number) {
  return infiniteQueryOptions({
    queryKey: activitiesKey(ticketId),
    queryFn: async ({ pageParam, signal }) => {
      const response = await http.get<Paginated<TicketActivity>>(
        `/api/v1/tickets/${ticketId}/activities`,
        { params: { page: pageParam }, signal },
      )
      return response.data
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.meta.current_page < lastPage.meta.last_page
        ? lastPage.meta.current_page + 1
        : undefined,
  })
}
