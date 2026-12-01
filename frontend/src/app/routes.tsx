import type { QueryClient } from '@tanstack/react-query'
import { redirect, type RouteObject } from 'react-router'
import { LoadingScreen } from '@/components/loading-screen'
import { SignInPage } from '@/features/auth/sign-in-page'
import { SignedOutPage } from '@/features/auth/signed-out-page'
import { redirectIfSignedIn, requireSession } from '@/features/auth/session'
import { HOME_PATH, SIGN_IN_PATH, SIGNED_OUT_PATH } from '@/features/auth/sign-in-path'
import { NewTicketPage } from '@/features/tickets/new-ticket-page'
import { TicketDetailPage } from '@/features/tickets/ticket-detail-page'
import { TicketsPage } from '@/features/tickets/tickets-page'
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
          Component: SignInPage,
        },
        { path: SIGNED_OUT_PATH, Component: SignedOutPage },
        {
          loader: requireSession(queryClient),
          Component: AppLayout,
          children: [
            {
              ErrorBoundary: RouteError,
              children: [
                { index: true, loader: () => redirect(HOME_PATH) },
                { path: 'tickets', Component: TicketsPage },
                { path: 'tickets/new', Component: NewTicketPage },
                { path: 'tickets/:ticketId', Component: TicketDetailPage },
                { path: '*', Component: NotFoundScreen },
              ],
            },
          ],
        },
      ],
    },
  ]
}
