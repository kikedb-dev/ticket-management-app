import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import { type ApiError, isApiError } from '@/services/api-error'

interface RequestMeta extends Record<string, unknown> {
  /** La solicitud resuelve su propio 401 o 419 (ver más abajo). */
  handlesSessionErrors?: boolean
}

// Tipos globales de TanStack Query: los errores de consultas y mutaciones son ApiError
// (services/http.ts convierte todo error HTTP) y meta acepta solo las claves conocidas.
declare module '@tanstack/react-query' {
  interface Register {
    defaultError: ApiError
    queryMeta: RequestMeta
    mutationMeta: RequestMeta
  }
}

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
 * lógica en cada pantalla.
 *
 * Excepción: las solicitudes marcadas con meta.handlesSessionErrors resuelven su propio 401 o
 * 419. Son la consulta que averigua si hay sesión (para ella un 401 es la respuesta normal),
 * el inicio y el cierre de sesión.
 */
export function createQueryClient({
  onSessionLost,
  retry = true,
}: QueryClientOptions): QueryClient {
  const handleError = (error: unknown, meta: RequestMeta | undefined) => {
    if (meta?.handlesSessionErrors === true) {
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
