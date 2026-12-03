import { useMutation, useQueryClient } from '@tanstack/react-query'
import { http } from '@/services/http'
import type { DataEnvelope } from '@/types/api'
import { commentsKey, type TicketComment } from './comments-query'

/**
 * Publica un comentario (RF-09). El autor lo fija el servidor con la sesión.
 * Comentar no modifica el ticket ni su versión (DEC-006): solo se actualiza la lista.
 */
export function usePostComment(ticketId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (body: string) => {
      const response = await http.post<DataEnvelope<TicketComment>>(
        `/api/v1/tickets/${ticketId}/comments`,
        { body },
      )
      return response.data.data
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: commentsKey(ticketId) }),
  })
}
