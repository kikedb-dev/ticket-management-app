import { type QueryClient, queryOptions, useQuery } from '@tanstack/react-query'
import { type LoaderFunctionArgs, redirect } from 'react-router'
import { isApiError } from '@/services/api-error'
import { http } from '@/services/http'
import type { DataEnvelope, User } from '@/types/api'
import { applyAccountLocale } from './account-locale'
import { HOME_PATH, signInPath } from './sign-in-path'

/**
 * Cuenta con la sesión iniciada (GET /api/v1/me), guardada en la caché de TanStack Query.
 *
 * meta.handlesSessionErrors: esta consulta averigua si hay sesión, así que su 401 es una
 * respuesta normal y no debe tratarse como una sesión perdida (ver app/query-client.ts).
 */
export const currentUserQuery = queryOptions({
  queryKey: ['session', 'current-user'],
  queryFn: async ({ signal }) => {
    const response = await http.get<DataEnvelope<User>>('/api/v1/me', { signal })
    return response.data.data
  },
  retry: false,
  staleTime: 5 * 60 * 1000,
  meta: { handlesSessionErrors: true },
})

/** La cuenta actual. Dentro de las rutas privadas siempre está cargada por requireSession. */
export function useCurrentUser(): User | undefined {
  return useQuery(currentUserQuery).data
}

/**
 * Devuelve la cuenta si hay sesión o null si el servidor responde 401.
 * staleTime 'static' reutiliza la caché: no repite la consulta en cada navegación.
 */
async function findCurrentUser(queryClient: QueryClient): Promise<User | null> {
  try {
    const user = await queryClient.query({ ...currentUserQuery, staleTime: 'static' })
    // El idioma de la cuenta se aplica aquí, antes de dibujar la pantalla (RF-16).
    await applyAccountLocale(user.locale)
    return user
  } catch (error) {
    if (isApiError(error, 'unauthenticated')) {
      return null
    }

    throw error
  }
}

/**
 * Loader de la zona privada: corre antes de dibujar la pantalla. Sin sesión, redirige al
 * inicio de sesión recordando la ruta pedida, así nunca se ve un parpadeo de la zona privada.
 */
export function requireSession(queryClient: QueryClient) {
  return async ({ request }: LoaderFunctionArgs) => {
    if ((await findCurrentUser(queryClient)) === null) {
      const url = new URL(request.url)
      throw redirect(signInPath({ redirectTo: url.pathname + url.search }))
    }

    return null
  }
}

/** Loader del inicio de sesión: quien ya tiene sesión va directo a los tickets. */
export function redirectIfSignedIn(queryClient: QueryClient) {
  return async () => {
    if ((await findCurrentUser(queryClient)) !== null) {
      throw redirect(HOME_PATH)
    }

    return null
  }
}
