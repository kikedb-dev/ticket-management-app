import { QueryClientProvider, type QueryClient } from '@tanstack/react-query'
import { RouterProvider } from 'react-router'
import type { AppRouter } from './create-app'

/**
 * Proveedores de la aplicación: la caché del estado del servidor y el router.
 * No crea nada por sí mismo: recibe la caché y el router de quien lo use (main.tsx o las pruebas).
 */
export function AppProviders({
  queryClient,
  router,
}: {
  queryClient: QueryClient
  router: AppRouter
}) {
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  )
}
