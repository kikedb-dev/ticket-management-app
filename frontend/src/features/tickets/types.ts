import type { PersonRef } from '@/types/api'

export type TicketStatus = 'open' | 'in_progress' | 'resolved'
export type TicketPriority = 'low' | 'medium' | 'high'

/** Fila del listado: GET /api/v1/tickets (docs/api.md). */
export interface TicketSummary {
  id: number
  title: string
  status: TicketStatus
  priority: TicketPriority
  requester: PersonRef
  assignee: PersonRef | null
  /** ISO 8601 en UTC; la interfaz lo muestra en hora de Chile. */
  created_at: string
}

/** Detalle de un ticket: GET /api/v1/tickets/{id} y respuesta de POST /api/v1/tickets. */
export interface TicketDetail extends TicketSummary {
  description: string
  updated_at: string
  resolved_at: string | null
  /** Se envía de vuelta al modificar el ticket (DEC-011). */
  version: number
  /** Acciones disponibles para la cuenta actual; orientan la interfaz, el servidor decide. */
  can: {
    comment: boolean
    assign: boolean
    change_priority: boolean
    change_status_to: TicketStatus[]
    view_history: boolean
  }
}

/** Datos que la persona escribe al crear un ticket (RN-01, RN-02). */
export interface NewTicketInput {
  title: string
  description: string
}
