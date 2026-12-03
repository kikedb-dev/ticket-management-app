import type { QueryClient } from '@tanstack/react-query'
import { createBrowserRouter, type RouteObject } from 'react-router'
import { resetLocale } from '@/features/auth/account-locale'
import { SIGN_IN_PATH, signInPath } from '@/features/auth/sign-in-path'
import { createQueryClient } from './query-client'
import { createRoutes } from './routes'

export type AppRouter = ReturnType<typeof createBrowserRouter>

interface CreateAppOptions {
  /** Las pruebas usan createMemoryRouter para empezar en cualquier ruta sin un navegador real. */
  createRouter?: (routes: RouteObject[]) => AppRouter
  retry?: boolean
}

/**
 * Crea la caché y el router, y los conecta: si una solicitud revela que la sesión expiró,
 * se borran los datos en memoria y se lleva a la persona al inicio de sesión, recordando
 * dónde estaba para volver después.
 */
export function createApp({
  createRouter = createBrowserRouter,
  retry = true,
}: CreateAppOptions = {}): {
  queryClient: QueryClient
  router: AppRouter
} {
  let router: AppRouter | undefined

  const queryClient = createQueryClient({
    retry,
    onSessionLost: () => {
      if (router === undefined) {
        return
      }

      const { pathname, search } = router.state.navigation.location ?? router.state.location

      if (pathname.startsWith(SIGN_IN_PATH)) {
        return
      }

      // Primero se borra la caché: así la pantalla de inicio de sesión no encuentra una
      // cuenta guardada y no devuelve a la persona a la zona privada.
      queryClient.clear()
      resetLocale()
      void router.navigate(signInPath({ redirectTo: pathname + search, reason: 'expired' }), {
        replace: true,
      })
    },
  })

  router = createRouter(createRoutes(queryClient))

  return { queryClient, router }
}
