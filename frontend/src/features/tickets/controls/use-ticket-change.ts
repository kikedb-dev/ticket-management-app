import { useMutation, useQueryClient } from '@tanstack/react-query'
import { http } from '@/services/http'
import type { DataEnvelope } from '@/types/api'
import { activitiesKey } from '../history/activities-query'
import { ticketDetailKey } from '../ticket-detail-query'
import type { TicketDetail, TicketPriority, TicketStatus } from '../types'

/**
 * Cambios de atención sobre un ticket (RF-06 a RF-08). Cada uno lleva la versión del ticket
 * que la persona está viendo: si otra persona lo cambió antes, el servidor responde 409 y no
 * aplica nada (DEC-011).
 */
export type TicketChangeRequest =
  | { kind: 'status'; status: TicketStatus }
  | { kind: 'priority'; priority: TicketPriority }
  | { kind: 'assignee'; assigneeId: number | null }

export type TicketChange = TicketChangeRequest & { version: number }

function request(change: TicketChange): { path: string; body: Record<string, unknown> } {
  switch (change.kind) {
    case 'status':
      return { path: 'status', body: { status: change.status } }
    case 'priority':
      return { path: 'priority', body: { priority: change.priority } }
    case 'assignee':
      return { path: 'assignee', body: { assignee_id: change.assigneeId } }
  }
}

/**
 * La respuesta trae el detalle actualizado (con la versión nueva y el objeto "can"): se guarda
 * directo en la caché, así la pantalla cambia sin otra solicitud. El listado se marca como
 * desactualizado porque estado, prioridad o responsable aparecen en él, y el historial porque
 * el cambio registró un evento nuevo.
 */
export function useTicketChange(ticketId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (change: TicketChange) => {
      const { path, body } = request(change)
      const response = await http.put<DataEnvelope<TicketDetail>>(
        `/api/v1/tickets/${ticketId}/${path}`,
        { ...body, version: change.version },
      )
      return response.data.data
    },
    onSuccess: (ticket) => {
      queryClient.setQueryData(ticketDetailKey(ticket.id), ticket)
      void queryClient.invalidateQueries({ queryKey: ['tickets', 'list'] })
      void queryClient.invalidateQueries({ queryKey: activitiesKey(ticket.id) })
    },
  })
}
