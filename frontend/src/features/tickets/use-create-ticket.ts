import { useMutation, useQueryClient } from '@tanstack/react-query'
import { http } from '@/services/http'
import type { DataEnvelope } from '@/types/api'
import { ticketDetailKey } from './ticket-detail-query'
import type { NewTicketInput, TicketDetail } from './types'

/**
 * Crea un ticket (RF-03). El servidor fija solicitante, estado Abierto, prioridad Media y
 * responsable vacío (RN-01, RN-02); la interfaz solo envía título y descripción.
 *
 * Al terminar:
 * - la respuesta ya trae el detalle completo, así que se guarda en su caché y la pantalla de
 *   detalle abre sin una segunda solicitud;
 * - se marcan como desactualizadas todas las páginas del listado, así el ticket nuevo aparece
 *   la próxima vez que se abra cualquier vista.
 */
export function useCreateTicket() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (input: NewTicketInput) => {
      const response = await http.post<DataEnvelope<TicketDetail>>('/api/v1/tickets', input)
      return response.data.data
    },
    onSuccess: (ticket) => {
      queryClient.setQueryData(ticketDetailKey(ticket.id), ticket)
      void queryClient.invalidateQueries({ queryKey: ['tickets', 'list'] })
    },
  })
}
