import { useMutation, useQueryClient } from '@tanstack/react-query'
import i18n, { type Locale } from '@/i18n'
import { http } from '@/services/http'
import type { DataEnvelope, User } from '@/types/api'
import { applyAccountLocale } from './account-locale'
import { currentUserQuery } from './session'

/**
 * Cambia el idioma de la cuenta (RF-16): la interfaz cambia al instante y la preferencia se
 * guarda con PATCH /api/v1/me/locale. Si el servidor no la guarda, se vuelve al idioma anterior,
 * así lo que se ve coincide con lo que quedó en la cuenta.
 */
export function useChangeLocale() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (locale: Locale) => {
      const response = await http.patch<DataEnvelope<User>>('/api/v1/me/locale', { locale })
      return response.data.data
    },
    onMutate: async (locale) => {
      const previous = (i18n.resolvedLanguage ?? 'es') as Locale
      await applyAccountLocale(locale)
      return { previous }
    },
    onError: (_error, _locale, context) => {
      if (context !== undefined) {
        void applyAccountLocale(context.previous)
      }
    },
    onSuccess: (user) => {
      queryClient.setQueryData(currentUserQuery.queryKey, user)
    },
  })
}
