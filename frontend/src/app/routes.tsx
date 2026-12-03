import type { QueryClient } from '@tanstack/react-query'
import { redirect, type RouteObject } from 'react-router'
import { LoadingScreen } from '@/components/loading-screen'
import { redirectIfSignedIn, requireSession } from '@/features/auth/session'
import { HOME_PATH, SIGN_IN_PATH, SIGNED_OUT_PATH } from '@/features/auth/sign-in-path'
import { AppLayout } from './app-layout'
import { RootLayout } from './root-layout'
import { NotFoundScreen, RouteError } from './route-error'

/**
 * Mapa de rutas de la aplicación.
 *
 * - /sign-in y /signed-out son públicas. No se usa /login porque el proxy de Vite reenvía esa ruta a
 *   Laravel (POST /login); al recargar la página, el navegador pediría la pantalla a la API.
 * - Todo lo demás pasa por requireSession antes de dibujarse.
 * - Hay dos límites de error: uno interno, que conserva la barra superior, y uno externo
 *   para fallas que impiden cargar la zona privada (por ejemplo, la API no responde).
 * - Cada pantalla se descarga recién al visitarla (lazy, E5-04): quien solo inicia sesión no
 *   baja el código del formulario de tickets ni el de los controles. import() le indica a Vite
 *   que separe ese archivo; React Router lo pide antes de dibujar, y mientras tanto se ve la
 *   barra de carga. Los loaders siguen aquí, sin diferir, porque son pequeños y deciden si
 *   hay que redirigir antes de descargar nada.
 */
export function createRoutes(queryClient: QueryClient): RouteObject[] {
  return [
    {
      Component: RootLayout,
      ErrorBoundary: RouteError,
      // Primera carga: se muestra mientras se verifica la sesión.
      HydrateFallback: LoadingScreen,
      children: [
        {
          path: SIGN_IN_PATH,
          loader: redirectIfSignedIn(queryClient),
          lazy: {
            Component: async () => (await import('@/features/auth/sign-in-page')).SignInPage,
          },
        },
        {
          path: SIGNED_OUT_PATH,
          lazy: {
            Component: async () => (await import('@/features/auth/signed-out-page')).SignedOutPage,
          },
        },
        {
          loader: requireSession(queryClient),
          Component: AppLayout,
          children: [
            {
              ErrorBoundary: RouteError,
              children: [
                { index: true, loader: () => redirect(HOME_PATH) },
                {
                  path: 'tickets',
                  lazy: {
                    Component: async () =>
                      (await import('@/features/tickets/tickets-page')).TicketsPage,
                  },
                },
                {
                  path: 'tickets/new',
                  lazy: {
                    Component: async () =>
                      (await import('@/features/tickets/new-ticket-page')).NewTicketPage,
                  },
                },
                {
                  path: 'tickets/:ticketId',
                  lazy: {
                    Component: async () =>
                      (await import('@/features/tickets/ticket-detail-page')).TicketDetailPage,
                  },
                },
                { path: '*', Component: NotFoundScreen },
              ],
            },
          ],
        },
      ],
    },
  ]
}
