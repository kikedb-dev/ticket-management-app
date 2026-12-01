import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import { isApiError } from '@/services/api-error'

interface QueryClientOptions {
  /** Se llama cuando una solicitud revela que la sesión ya no es válida (401 o 419). */
  onSessionLost: () => void
  /** En las pruebas se desactiva para que un error falle de inmediato. */
  retry?: boolean
}

/**
 * Caché del estado del servidor (tickets, cuenta actual, comentarios).
 *
 * Un 401 o 419 en cualquier consulta o mutación significa que la sesión expiró mientras la
 * persona usaba la aplicación. Se avisa una sola vez desde aquí, en lugar de repetir esa
 * lógica en cada pantalla. La consulta que averigua si hay sesión (meta.sessionProbe) se
 * excluye: para ella, un 401 es una respuesta esperada.
 */
export function createQueryClient({
  onSessionLost,
  retry = true,
}: QueryClientOptions): QueryClient {
  const handleError = (error: unknown, meta: Record<string, unknown> | undefined) => {
    if (meta?.sessionProbe === true) {
      return
    }

    if (isApiError(error, 'unauthenticated') || isApiError(error, 'sessionExpired')) {
      onSessionLost()
    }
  }

  return new QueryClient({
    queryCache: new QueryCache({
      onError: (error, query) => handleError(error, query.meta),
    }),
    mutationCache: new MutationCache({
      onError: (error, _variables, _onMutateResult, mutation) => handleError(error, mutation.meta),
    }),
    defaultOptions: {
      queries: {
        staleTime: 30 * 1000,
        // Reintentar solo fallas de red o del servidor, y una vez: un 403 o 404 no se arregla solo.
        retry: retry
          ? (failureCount, error) => isApiError(error, 'unexpected') && failureCount < 1
          : false,
      },
      mutations: { retry: false },
    },
  })
}
