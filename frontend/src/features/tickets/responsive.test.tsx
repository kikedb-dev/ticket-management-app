import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse, http } from 'msw'
import { describe, expect, it } from 'vitest'
import type { User } from '@/types/api'
import { renderApp } from '@/test/render-app'
import {
  demoAdmin,
  makeTicket,
  makeTicketDetail,
  server,
  signedInAs,
  ticketsPage,
} from '@/test/server'
import { setMobileViewport, setViewportWidth } from '@/test/viewport'

const requester: User = { ...demoAdmin, id: 4, name: 'Diego Fuentes', role: 'user' }

/** Listado que registra cada solicitud: 41 tickets sin filtros, 3 con algún filtro. */
function mockList() {
  const requests: URLSearchParams[] = []
  server.use(
    http.get('/api/v1/tickets', ({ request }) => {
      const params = new URL(request.url).searchParams
      requests.push(params)
      const filtered = ['status', 'priority', 'assignee'].some((name) => params.has(name))
      return HttpResponse.json(
        ticketsPage([makeTicket()], { total: filtered ? 3 : 41, last_page: filtered ? 1 : 3 }),
      )
    }),
  )
  return requests
}

const last = (requests: URLSearchParams[]) => requests[requests.length - 1]
const params = (search: string) => new URLSearchParams(search)

async function openListOnPhone(path = '/tickets', user: User = demoAdmin) {
  setMobileViewport()
  server.use(signedInAs(user))
  const app = renderApp(path)
  await screen.findByRole('search', { name: 'Filtrar tickets' })
  return app
}

describe('listado en el celular', () => {
  it('muestra tarjetas en vez de la tabla', async () => {
    mockList()
    await openListOnPhone()

    const link = await screen.findByRole('link', { name: 'No puedo acceder a la VPN desde casa' })
    expect(link).toHaveAttribute('href', '/tickets/128')
    expect(screen.queryByRole('table')).not.toBeInTheDocument()

    const card = link.closest('li') as HTMLElement
    expect(within(card).getByText('#128')).toBeInTheDocument()
    expect(within(card).getByText('En progreso')).toBeInTheDocument()
    expect(within(card).getByText('Alta')).toBeInTheDocument()
    expect(within(card).getByText('de Diego Fuentes')).toBeInTheDocument()
    expect(card.querySelector('time')).toHaveAttribute('datetime', '2026-11-26T12:15:00+00:00')
  })

  it('no repite el solicitante en las tarjetas de quien pidió los tickets', async () => {
    mockList()
    await openListOnPhone('/tickets', requester)

    await screen.findByRole('link', { name: 'No puedo acceder a la VPN desde casa' })
    expect(screen.queryByText('de Diego Fuentes')).not.toBeInTheDocument()
  })

  it('acorta el botón de crear sin cambiar su nombre accesible', async () => {
    mockList()
    await openListOnPhone()

    const create = screen.getByRole('link', { name: 'Nuevo ticket' })
    expect(create).toHaveTextContent(/^Nuevo$/)
    expect(create).toHaveAttribute('href', '/tickets/new')
  })

  it('cambia a la tabla si la pantalla se ensancha', async () => {
    mockList()
    await openListOnPhone()
    await screen.findByRole('link', { name: 'No puedo acceder a la VPN desde casa' })

    act(() => setViewportWidth(1024))

    expect(await screen.findByRole('table')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Nuevo ticket' })).toHaveTextContent('Nuevo ticket')
  })
})

describe('filtros en el celular', () => {
  it('abre los selectores en una hoja inferior y los aplica al elegir', async () => {
    const requests = mockList()
    const { router } = await openListOnPhone()
    const user = userEvent.setup()

    expect(screen.queryByLabelText('Estado')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Filtros' }))

    const sheet = await screen.findByRole('dialog', { name: 'Filtros' })
    expect(within(sheet).getByLabelText('Responsable')).toBeInTheDocument()
    await user.selectOptions(within(sheet).getByLabelText('Estado'), 'Abierto')

    await waitFor(() => expect(last(requests).get('status')).toBe('open'))
    const show = await within(sheet).findByRole('button', { name: 'Ver 3 tickets' })
    await user.click(show)

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(params(router.state.location.search).get('status')).toBe('open')
    expect(screen.getByRole('button', { name: 'Filtros, 1 activo' })).toBeInTheDocument()
  })

  it('muestra los filtros activos como etiquetas que se quitan con un toque', async () => {
    const requests = mockList()
    const { router } = await openListOnPhone('/tickets?status=open&priority=high')
    const user = userEvent.setup()

    expect(screen.getByRole('button', { name: 'Filtros, 2 activos' })).toBeInTheDocument()
    const chips = screen.getByRole('list', { name: 'Filtros aplicados' })
    await user.click(within(chips).getByRole('button', { name: 'Quitar filtro Estado: Abierto' }))

    await waitFor(() => expect(last(requests).has('status')).toBe(false))
    expect(last(requests).get('priority')).toBe('high')
    expect(params(router.state.location.search).has('status')).toBe(false)
    expect(
      within(chips).getByRole('button', { name: 'Quitar filtro Prioridad: Alta' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Filtros, 1 activo' })).toBeInTheDocument()
  })

  it('nombra a la persona en la etiqueta del responsable', async () => {
    mockList()
    await openListOnPhone('/tickets?assignee=3')

    expect(
      await screen.findByRole('button', { name: 'Quitar filtro Responsable: Javier Rojas' }),
    ).toBeInTheDocument()
  })

  it('"Limpiar" quita los filtros de la hoja y conserva la búsqueda', async () => {
    const requests = mockList()
    const { router } = await openListOnPhone('/tickets?q=vpn&status=open&priority=high')
    const user = userEvent.setup()

    await user.click(screen.getByRole('button', { name: 'Filtros, 2 activos' }))
    const sheet = await screen.findByRole('dialog', { name: 'Filtros' })
    await user.click(within(sheet).getByRole('button', { name: 'Limpiar' }))

    await waitFor(() => expect(params(router.state.location.search).has('status')).toBe(false))
    expect(params(router.state.location.search).has('priority')).toBe(false)
    expect(params(router.state.location.search).get('q')).toBe('vpn')
    expect(last(requests).get('q')).toBe('vpn')
    await waitFor(() =>
      expect(within(sheet).getByRole('button', { name: 'Limpiar' })).toBeDisabled(),
    )
    expect(screen.getByLabelText('Buscar')).toHaveValue('vpn')
  })
})

describe('detalle en el celular', () => {
  const can = makeTicketDetail().can
  const sections = (names: string[]) =>
    Promise.all(names.map((name) => screen.findByRole('region', { name })))

  /** Comprueba que las secciones aparecen en el documento en este orden. */
  function expectInOrder(regions: HTMLElement[]) {
    regions.slice(1).forEach((region, index) => {
      expect(
        regions[index].compareDocumentPosition(region) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy()
    })
  }

  function mockAdminTicket() {
    server.use(
      signedInAs(demoAdmin),
      http.get('/api/v1/tickets/:id', () =>
        HttpResponse.json({
          data: makeTicketDetail({
            can: { ...can, assign: true, change_priority: true, view_history: true },
          }),
        }),
      ),
    )
  }

  it('pone primero la gestión y al final el historial, en una columna', async () => {
    setMobileViewport()
    mockAdminTicket()
    renderApp('/tickets/128')

    expectInOrder(
      await sections(['Gestión', 'Detalles', 'Descripción', 'Comentarios', 'Historial']),
    )
  })

  it('en escritorio mantiene la descripción y los comentarios a la izquierda', async () => {
    mockAdminTicket()
    renderApp('/tickets/128')

    expectInOrder(
      await sections(['Descripción', 'Comentarios', 'Detalles', 'Gestión', 'Historial']),
    )
  })
})
