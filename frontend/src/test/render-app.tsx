import { render } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { AppProviders } from '@/app/providers'
import { createApp } from '@/app/create-app'

/**
 * Monta la aplicación completa (router, caché y rutas reales) empezando en `path`.
 * Equivale a abrir esa dirección en el navegador o recargar la página en ella.
 */
export function renderApp(path: string) {
  const app = createApp({
    retry: false,
    createRouter: (routes) => createMemoryRouter(routes, { initialEntries: [path] }),
  })

  render(<AppProviders queryClient={app.queryClient} router={app.router} />)

  return app
}
