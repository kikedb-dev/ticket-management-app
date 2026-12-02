import { queryOptions } from '@tanstack/react-query'
import { http } from '@/services/http'
import type { DataEnvelope, PersonRef } from '@/types/api'

/** Cuenta que puede ser responsable: GET /api/v1/assignees (solo administradores, RN-03). */
export interface Assignee extends PersonRef {
  role: 'agent' | 'admin'
}

/** Cambia poco durante una sesión: se reutiliza por 5 minutos entre tickets. */
export const assigneesQuery = queryOptions({
  queryKey: ['assignees'],
  queryFn: async ({ signal }) => {
    const response = await http.get<DataEnvelope<Assignee[]>>('/api/v1/assignees', { signal })
    return response.data.data
  },
  staleTime: 5 * 60 * 1000,
})
