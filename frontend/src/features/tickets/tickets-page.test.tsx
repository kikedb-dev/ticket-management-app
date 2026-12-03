import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, HttpResponse, http } from 'msw'
import { describe, expect, it } from 'vitest'
import type { User } from '@/types/api'
import { renderApp } from '@/test/render-app'
import { demoAdmin, makeTicket, server, signedInAs, ticketsPage } from '@/test/server'

const agent: User = { ...demoAdmin, id: 2, name: 'Marta Soto', role: 'agent' }
const requester: User = { ...demoAdmin, id: 4, name: 'Diego Fuentes', role: 'user' }

/** Responde el listado y registra los parámetros de cada solicitud. */
function mockList(respond: (url: URL) => ReturnType<typeof ticketsPage>) {
  const requests: URLSearchParams[] = []

  server.use(
    http.get('/api/v1/tickets', ({ request }) => {
      const url = new URL(request.url)
      requests.push(url.searchParams)
      return HttpResponse.json(respond(url))
    }),
  )

  return requests
}

describe('listado de tickets', () => {
  it('muestra cada ticket con sus etiquetas, responsable y fecha en hora de Chile', async () => {
    server.use(signedInAs())
    mockList(() =>
      ticketsPage([
        makeTicket(),
        makeTicket({
          id: 127,
          title: 'La impresora imprime hojas en blanco',
          status: 'open',
          priority: 'medium',
          assignee: null,
          requester: { id: 5, name: 'Laura Pino' },
          created_at: '2026-11-26T11:40:00+00:00',
        }),
      ]),
    )

    renderApp('/tickets')

    const rows = await screen.findAllByRole('row')
    // Fila 0: encabezados.
    expect(
      within(rows[1]).getByRole('link', { name: 'No puedo acceder a la VPN desde casa' }),
    ).toHaveAttribute('href', '/tickets/128')
    expect(within(rows[1]).getByText('#128')).toBeInTheDocument()
    expect(within(rows[1]).getByText('En progreso')).toBeInTheDocument()
    expect(within(rows[1]).getByText('Alta')).toBeInTheDocument()
    expect(within(rows[1]).getByText('Marta Soto')).toBeInTheDocument()
    expect(within(rows[1]).getByText('Diego Fuentes')).toBeInTheDocument()
    // 12:15 UTC son las 09:15 en Chile en noviembre (GMT-3).
    expect(within(rows[1]).getByText('26 nov, 09:15')).toHaveAttribute(
      'datetime',
      '2026-11-26T12:15:00+00:00',
    )
    expect(within(rows[2]).getByText('Abierto')).toBeInTheDocument()
    expect(within(rows[2]).getByText('Media')).toBeInTheDocument()
    expect(within(rows[2]).getByText('Sin asignar')).toBeInTheDocument()
  })

  it('muestra el rango, la zona horaria y la página', async () => {
    server.use(signedInAs())
    mockList(() => ticketsPage([makeTicket()], { total: 128, last_page: 7, from: 1, to: 20 }))

    renderApp('/tickets')

    expect(await screen.findByText(/1–20 de 128 tickets · Horas en GMT-[34]/)).toBeInTheDocument()
    expect(screen.getByText('Página 1 de 7')).toBeInTheDocument()
  })

  it('pagina desde el servidor y refleja la página en la dirección', async () => {
    server.use(signedInAs())
    const requests = mockList((url) => {
      const page = Number(url.searchParams.get('page'))
      return ticketsPage([makeTicket({ id: 200 - page, title: `Ticket de la página ${page}` })], {
        current_page: page,
        last_page: 3,
        total: 41,
        from: (page - 1) * 20 + 1,
        to: Math.min(page * 20, 41),
      })
    })
    const { router } = renderApp('/tickets')
    const user = userEvent.setup()

    await screen.findByRole('link', { name: 'Ticket de la página 1' })
    expect(screen.getByText('Anterior')).toHaveAttribute('aria-disabled', 'true')

    await user.click(screen.getByRole('link', { name: 'Siguiente' }))

    expect(await screen.findByRole('link', { name: 'Ticket de la página 2' })).toBeInTheDocument()
    expect(router.state.location.search).toBe('?page=2')
    expect(screen.getByText('Página 2 de 3')).toBeInTheDocument()
    expect(requests.map((params) => params.get('page'))).toEqual(['1', '2'])
  })

  it('abre directamente una página y vuelve a la anterior desde la caché', async () => {
    server.use(signedInAs())
    const requests = mockList((url) => {
      const page = Number(url.searchParams.get('page'))
      return ticketsPage([makeTicket({ title: `Página ${page}` })], {
        current_page: page,
        last_page: 3,
        total: 41,
      })
    })
    const { router } = renderApp('/tickets?page=3')

    await screen.findByRole('link', { name: 'Página 3' })
    await router.navigate('/tickets?page=2')
    await screen.findByRole('link', { name: 'Página 2' })
    await router.navigate('/tickets?page=3')
    await screen.findByRole('link', { name: 'Página 3' })

    expect(requests.map((params) => params.get('page'))).toEqual(['3', '2'])
  })

  it('muestra filas de carga mientras llega la primera página', async () => {
    server.use(
      signedInAs(),
      http.get('/api/v1/tickets', async () => {
        await delay(50)
        return HttpResponse.json(ticketsPage([makeTicket()]))
      }),
    )

    renderApp('/tickets')

    expect(await screen.findByText('Cargando tickets…')).toBeInTheDocument()
    expect(
      await screen.findByRole('link', { name: 'No puedo acceder a la VPN desde casa' }),
    ).toBeInTheDocument()
  })

  it('muestra un error con reintento sin perder la barra superior', async () => {
    let failing = true
    server.use(
      signedInAs(),
      http.get('/api/v1/tickets', () =>
        failing
          ? HttpResponse.json({ message: 'x' }, { status: 500 })
          : HttpResponse.json(ticketsPage([makeTicket()])),
      ),
    )

    renderApp('/tickets')

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No pudimos cargar los tickets. Revisa tu conexión e inténtalo de nuevo.',
    )
    expect(within(screen.getByRole('banner')).getByText(demoAdmin.name)).toBeInTheDocument()

    failing = false
    await userEvent.setup().click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(
      await screen.findByRole('link', { name: 'No puedo acceder a la VPN desde casa' }),
    ).toBeInTheDocument()
  })

  it('ofrece volver a la primera página si la página pedida no existe', async () => {
    server.use(signedInAs())
    mockList(() => ticketsPage([], { current_page: 9, last_page: 2, total: 25 }))

    renderApp('/tickets?page=9')

    expect(await screen.findByText('Esta página no existe.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ir a la primera página' })).toHaveAttribute(
      'href',
      '/tickets',
    )
  })
})

describe('vistas por rol', () => {
  it.each([
    [
      'administrador',
      demoAdmin,
      'Todos los tickets',
      null,
      ['Todos los tickets', 'Mis solicitudes'],
    ],
    ['agente', agent, 'Asignados a mí', 'assigned', ['Asignados a mí', 'Mis solicitudes']],
    ['solicitante', requester, 'Mis tickets', 'mine', ['Mis tickets']],
  ] as const)(
    'el %s abre su vista inicial y ve sus pestañas',
    async (_role, user, heading, apiView, tabs) => {
      server.use(signedInAs(user))
      const requests = mockList(() => ticketsPage([]))

      renderApp('/tickets')

      expect(await screen.findByRole('heading', { name: heading })).toBeInTheDocument()
      const nav = screen.getByRole('navigation', { name: 'Navegación principal' })
      expect(
        within(nav)
          .getAllByRole('link')
          .map((link) => link.textContent),
      ).toEqual([...tabs])
      expect(within(nav).getByRole('link', { name: heading })).toHaveAttribute(
        'aria-current',
        'page',
      )
      await waitFor(() => expect(requests).toHaveLength(1))
      expect(requests[0].get('view')).toBe(apiView)
    },
  )

  it('cambia de vista desde la pestaña', async () => {
    server.use(signedInAs(agent))
    const requests = mockList(() => ticketsPage([]))
    const { router } = renderApp('/tickets')
    await screen.findByRole('heading', { name: 'Asignados a mí' })

    await userEvent.setup().click(screen.getByRole('link', { name: 'Mis solicitudes' }))

    expect(await screen.findByRole('heading', { name: 'Mis solicitudes' })).toBeInTheDocument()
    expect(router.state.location.search).toBe('?view=mine')
    await waitFor(() =>
      expect(requests.map((params) => params.get('view'))).toEqual(['assigned', 'mine']),
    )
  })

  it('oculta la columna de solicitante al solicitante', async () => {
    server.use(signedInAs(requester))
    mockList(() => ticketsPage([makeTicket()]))

    renderApp('/tickets')

    await screen.findByRole('link', { name: 'No puedo acceder a la VPN desde casa' })
    expect(screen.queryByRole('columnheader', { name: 'Solicitante' })).not.toBeInTheDocument()
  })

  it.each([
    ['all', demoAdmin, 'Todavía no hay tickets'],
    ['assigned', agent, 'No tienes tickets asignados'],
    ['mine', requester, 'Aún no tienes tickets'],
  ] as const)('muestra el mensaje vacío de la vista %s', async (_view, user, title) => {
    server.use(signedInAs(user))

    renderApp('/tickets')

    expect(await screen.findByRole('heading', { name: title })).toBeInTheDocument()
  })

  it('usa la vista inicial si la dirección pide una vista que el rol no tiene', async () => {
    server.use(signedInAs(requester))
    const requests = mockList(() => ticketsPage([]))

    renderApp('/tickets?view=all&page=abc')

    expect(await screen.findByRole('heading', { name: 'Mis tickets' })).toBeInTheDocument()
    await waitFor(() => expect(requests).toHaveLength(1))
    expect(requests[0].get('view')).toBe('mine')
    expect(requests[0].get('page')).toBe('1')
  })
})
