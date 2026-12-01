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
