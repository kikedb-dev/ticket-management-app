import { infiniteQueryOptions } from '@tanstack/react-query'
import { http } from '@/services/http'
import type { Paginated, PersonRef, UserRole } from '@/types/api'

/** Comentario de un ticket: GET /api/v1/tickets/{id}/comments (docs/api.md). */
export interface TicketComment {
  id: number
  /** Texto plano (RN-08): se muestra tal cual, sin interpretar HTML. */
  body: string
  author: PersonRef & { role: UserRole }
  created_at: string
}

export function commentsKey(ticketId: number) {
  return ['tickets', 'comments', ticketId] as const
}

/**
 * Comentarios de un ticket, del más antiguo al más nuevo (RF-09). La API los entrega de a
 * 20; useInfiniteQuery guarda cada página y "Mostrar más" pide la siguiente.
 */
export function commentsQuery(ticketId: number) {
  return infiniteQueryOptions({
    queryKey: commentsKey(ticketId),
    queryFn: async ({ pageParam, signal }) => {
      const response = await http.get<Paginated<TicketComment>>(
        `/api/v1/tickets/${ticketId}/comments`,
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
