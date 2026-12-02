import { queryOptions } from '@tanstack/react-query'
import { http } from '@/services/http'
import type { DataEnvelope } from '@/types/api'
import type { TicketDetail } from './types'

/** Clave de caché del detalle. Comentarios (E4-06) y controles (E4-07) la reutilizan. */
export function ticketDetailKey(id: number) {
  return ['tickets', 'detail', id] as const
}

/**
 * Detalle de un ticket (RF-05): GET /api/v1/tickets/{id}. Un ticket inexistente o fuera del
 * ámbito visible responde 404 igual en ambos casos, sin revelar si existe (RF-02).
 */
export function ticketDetailQuery(id: number) {
  return queryOptions({
    queryKey: ticketDetailKey(id),
    queryFn: async ({ signal }) => {
      const response = await http.get<DataEnvelope<TicketDetail>>(`/api/v1/tickets/${id}`, {
        signal,
      })
      return response.data.data
    },
  })
}

/** Lee el número de la dirección. Solo acepta enteros positivos; el resto es "no encontrado". */
export function parseTicketId(value: string | undefined): number | null {
  return value !== undefined && /^[1-9]\d{0,9}$/.test(value) ? Number(value) : null
}
