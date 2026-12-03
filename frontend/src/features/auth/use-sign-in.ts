import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ensureCsrfCookie, http } from '@/services/http'
import type { DataEnvelope, User } from '@/types/api'
import { applyAccountLocale } from './account-locale'
import { currentUserQuery } from './session'

export interface Credentials {
  email: string
  password: string
}

/**
 * Inicia sesión (RF-01): primero pide la cookie CSRF y luego envía las credenciales.
 *
 * POST /login responde con la misma cuenta que GET /api/v1/me. Se guarda directo en la caché,
 * así la zona privada abre sin una segunda consulta.
 *
 * meta.handlesSessionErrors: un 419 aquí no es "sesión perdida"; lo muestra el formulario.
 */
export function useSignIn() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (credentials: Credentials) => {
      await ensureCsrfCookie()
      const response = await http.post<DataEnvelope<User>>('/login', credentials)
      return response.data.data
    },
    // Se espera el cambio de idioma antes de navegar, así la zona privada abre en el idioma
    // de la cuenta desde el primer dibujo.
    onSuccess: async (user) => {
      queryClient.setQueryData(currentUserQuery.queryKey, user)
      await applyAccountLocale(user.locale)
    },
    meta: { handlesSessionErrors: true },
  })
}
