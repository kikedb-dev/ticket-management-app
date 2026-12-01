import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, HttpResponse, http } from 'msw'
import { describe, expect, it } from 'vitest'
import { http as apiClient } from '@/services/http'
import { renderApp } from '@/test/render-app'
import { demoAdmin, server, signedInAs, signedOut } from '@/test/server'

function locationOf(router: ReturnType<typeof renderApp>['router']): string {
  const { pathname, search } = router.state.location
  return pathname + search
}

describe('rutas privadas', () => {
  it('lleva al inicio de sesión a quien no tiene sesión', async () => {
    server.use(signedOut())

    const { router } = renderApp('/tickets')

    expect(await screen.findByRole('button', { name: 'Iniciar sesión' })).toBeInTheDocument()
    expect(locationOf(router)).toBe('/sign-in')
    expect(screen.queryByText('Tu sesión expiró', { exact: false })).not.toBeInTheDocument()
  })

  it('recuerda la ruta pedida para volver después', async () => {
    server.use(signedOut())

    const { router } = renderApp('/tickets/128')

    await screen.findByRole('button', { name: 'Iniciar sesión' })
    expect(locationOf(router)).toBe('/sign-in?redirect=%2Ftickets%2F128')
  })

  it('muestra la zona privada con la cuenta actual', async () => {
    server.use(signedInAs({ ...demoAdmin, role: 'agent', name: 'Marta Soto' }))

    renderApp('/tickets')

    expect(await screen.findByRole('heading', { name: 'Asignados a mí' })).toBeInTheDocument()
    expect(screen.getByText('Marta Soto')).toBeInTheDocument()
    expect(screen.getByText('Agente')).toBeInTheDocument()
  })

  it('muestra un indicador de carga mientras verifica la sesión', async () => {
    server.use(
      http.get('/api/v1/me', async () => {
        await delay(50)
        return HttpResponse.json({ data: demoAdmin })
      }),
    )

    renderApp('/tickets')

    expect(screen.getByRole('status')).toHaveTextContent('Cargando…')
    expect(await screen.findByRole('heading', { name: 'Todos los tickets' })).toBeInTheDocument()
    expect(screen.queryByText('Cargando…')).not.toBeInTheDocument()
  })

  it('abre directamente una ruta interna, como al recargar la página', async () => {
    server.use(signedInAs())

    renderApp('/tickets/128')

    expect(await screen.findByRole('heading', { name: 'Ticket #128' })).toBeInTheDocument()
  })

  it('lleva la portada al listado de tickets', async () => {
    server.use(signedInAs())

    const { router } = renderApp('/')

    await screen.findByRole('heading', { name: 'Todos los tickets' })
    expect(locationOf(router)).toBe('/tickets')
  })

  it('envía al listado a quien ya tiene sesión y abre el inicio de sesión', async () => {
    server.use(signedInAs())

    const { router } = renderApp('/sign-in')

    await screen.findByRole('heading', { name: 'Todos los tickets' })
    expect(locationOf(router)).toBe('/tickets')
  })

  it('consulta la sesión una sola vez al navegar dentro de la zona privada', async () => {
    let requests = 0
    server.use(
      http.get('/api/v1/me', () => {
        requests += 1
        return HttpResponse.json({ data: demoAdmin })
      }),
    )

    const { router } = renderApp('/tickets')
    await screen.findByRole('heading', { name: 'Todos los tickets' })
    await router.navigate('/tickets/7')
    await screen.findByRole('heading', { name: 'Ticket #7' })

    expect(requests).toBe(1)
  })
})

describe('sesión perdida', () => {
  it.each([
    [401, 'sin sesión'],
    [419, 'token expirado'],
  ])('un %i en cualquier consulta lleva al inicio de sesión con aviso (%s)', async (status) => {
    let sessionActive = true
    server.use(
      http.get('/api/v1/me', () =>
        sessionActive
          ? HttpResponse.json({ data: demoAdmin })
          : HttpResponse.json({ message: 'x' }, { status: 401 }),
      ),
      http.get('/api/v1/tickets', () => HttpResponse.json({ message: 'x' }, { status })),
    )

    const { queryClient, router } = renderApp('/tickets/128')
    await screen.findByRole('heading', { name: 'Ticket #128' })

    sessionActive = false
    await queryClient
      .query({ queryKey: ['tickets'], queryFn: () => apiClient.get('/api/v1/tickets') })
      .catch(() => undefined)

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Tu sesión expiró. Vuelve a iniciar sesión para continuar.',
    )
    await waitFor(() =>
      expect(locationOf(router)).toBe('/sign-in?redirect=%2Ftickets%2F128&reason=expired'),
    )
    // Los datos de la cuenta anterior ya no quedan en memoria.
    expect(queryClient.getQueryData(['session', 'current-user'])).toBeUndefined()
  })
})

describe('errores', () => {
  it('muestra "no encontrado" en una dirección que no existe', async () => {
    server.use(signedInAs())

    renderApp('/no-existe')

    expect(
      await screen.findByRole('heading', { name: 'No encontramos lo que buscas' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Volver a los tickets' })).toHaveAttribute(
      'href',
      '/tickets',
    )
    // La barra superior se conserva.
    expect(screen.getByText(demoAdmin.name)).toBeInTheDocument()
  })

  it('muestra un error inesperado si la API no responde, y permite reintentar', async () => {
    let failing = true
    server.use(
      http.get('/api/v1/me', () =>
        failing
          ? HttpResponse.json({ message: 'x' }, { status: 500 })
          : HttpResponse.json({ data: demoAdmin }),
      ),
    )

    renderApp('/tickets')

    const retry = await screen.findByRole('button', { name: 'Reintentar' })
    expect(screen.getByRole('heading', { name: 'Algo salió mal' })).toBeInTheDocument()

    failing = false
    await userEvent.setup().click(retry)

    expect(await screen.findByRole('heading', { name: 'Todos los tickets' })).toBeInTheDocument()
  })
})
