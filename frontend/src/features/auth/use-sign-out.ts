import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { isApiError } from '@/services/api-error'
import { clearAllDrafts } from '@/features/tickets/comments/comment-draft'
import { http } from '@/services/http'
import { resetLocale } from './account-locale'
import { SIGNED_OUT_PATH } from './sign-in-path'

/**
 * Cierra la sesión: el servidor la invalida y la interfaz borra los datos que tenía en memoria.
 *
 * Si el servidor responde 401 o 419, la sesión ya no existía: para la persona el resultado es
 * el mismo, así que también se considera cerrada. Un error de red o del servidor se informa
 * y la sesión sigue abierta, para no mostrar "Cerraste sesión" sin que haya ocurrido.
 */
export function useSignOut() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  return useMutation({
    mutationFn: async () => {
      try {
        await http.post('/logout')
      } catch (error) {
        if (isApiError(error, 'unauthenticated') || isApiError(error, 'sessionExpired')) {
          return
        }
        throw error
      }
    },
    onSuccess: async () => {
      // La confirmación y la siguiente persona ven la interfaz en español (DEC-010).
      resetLocale()
      // Primero se sale de la zona privada y después se borra la caché: así ninguna pantalla
      // privada vuelve a pedir datos de una cuenta que ya cerró sesión.
      await navigate(SIGNED_OUT_PATH, { replace: true })
      queryClient.clear()
      // Los borradores de comentarios no deben quedar para la próxima persona en esta pestaña.
      clearAllDrafts()
    },
    meta: { handlesSessionErrors: true },
  })
}
