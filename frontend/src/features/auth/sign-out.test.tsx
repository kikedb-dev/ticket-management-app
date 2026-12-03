import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse, http } from 'msw'
import { describe, expect, it } from 'vitest'
import { renderApp } from '@/test/render-app'
import { demoAdmin, server, signedInAs } from '@/test/server'

async function openTicketsAndSignOut(logoutResponse: () => Response) {
  server.use(signedInAs(), http.post('/logout', logoutResponse))
  const app = renderApp('/tickets')
  await screen.findByRole('heading', { name: 'Todos los tickets' })

  await userEvent.setup().click(screen.getByRole('button', { name: 'Cerrar sesión' }))

  return app
}

describe('cierre de sesión', () => {
  it('muestra la barra superior con la cuenta y su rol', async () => {
    server.use(signedInAs())
    renderApp('/tickets')

    expect(await screen.findByText('Carla Méndez')).toBeInTheDocument()
    expect(screen.getByText('Administrador')).toBeInTheDocument()
    expect(screen.getByText('CM')).toBeInTheDocument()
  })

  it('cierra la sesión, borra los datos en memoria y confirma', async () => {
    const { queryClient, router } = await openTicketsAndSignOut(
      () => new HttpResponse(null, { status: 204 }),
    )

    expect(await screen.findByRole('heading', { name: 'Cerraste sesión' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/signed-out')
    expect(queryClient.getQueryData(['session', 'current-user'])).toBeUndefined()
  })

  it('considera cerrada una sesión que el servidor ya no reconoce (401)', async () => {
    const { router } = await openTicketsAndSignOut(() =>
      HttpResponse.json({ message: 'x' }, { status: 401 }),
    )

    expect(await screen.findByRole('heading', { name: 'Cerraste sesión' })).toBeInTheDocument()
    // No se confunde con una sesión expirada: no lleva al inicio de sesión con aviso.
    expect(router.state.location.pathname).toBe('/signed-out')
  })

  it('informa si no pudo cerrar la sesión y la mantiene abierta', async () => {
    const { router } = await openTicketsAndSignOut(() =>
      HttpResponse.json({ message: 'x' }, { status: 500 }),
    )

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No pudimos cerrar la sesión. Inténtalo de nuevo.',
    )
    expect(router.state.location.pathname).toBe('/tickets')
    expect(within(screen.getByRole('banner')).getByText(demoAdmin.name)).toBeInTheDocument()
  })

  it('permite volver a iniciar sesión desde la confirmación', async () => {
    let signedIn = true
    server.use(
      http.get('/api/v1/me', () =>
        signedIn
          ? HttpResponse.json({ data: demoAdmin })
          : HttpResponse.json({ message: 'x' }, { status: 401 }),
      ),
      http.post('/logout', () => {
        signedIn = false
        return new HttpResponse(null, { status: 204 })
      }),
    )
    renderApp('/tickets')
    await screen.findByRole('heading', { name: 'Todos los tickets' })
    const user = userEvent.setup()

    await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }))
    await user.click(await screen.findByRole('link', { name: 'Volver a iniciar sesión' }))

    expect(await screen.findByRole('button', { name: 'Iniciar sesión' })).toBeInTheDocument()
    expect(screen.queryByText('Tu sesión expiró', { exact: false })).not.toBeInTheDocument()
  })
})
