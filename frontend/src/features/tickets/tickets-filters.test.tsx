import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse, http } from 'msw'
import { describe, expect, it } from 'vitest'
import type { User } from '@/types/api'
import { renderApp } from '@/test/render-app'
import { demoAdmin, makeTicket, server, signedInAs, ticketsPage } from '@/test/server'

const agent: User = { ...demoAdmin, id: 2, name: 'Marta Soto', role: 'agent' }

/** Listado que registra los parámetros de cada solicitud y responde según la búsqueda. */
function mockList() {
  const requests: URLSearchParams[] = []
  server.use(
    http.get('/api/v1/tickets', ({ request }) => {
      const params = new URL(request.url).searchParams
      requests.push(params)
      const q = params.get('q')
      return HttpResponse.json(
        q === 'sin-resultados'
          ? ticketsPage([])
          : ticketsPage(
              [makeTicket({ title: q === null ? 'Ticket cualquiera' : `Resultado para ${q}` })],
              {
                total: 41,
                last_page: 3,
              },
            ),
      )
    }),
  )
  return requests
}

const last = (requests: URLSearchParams[]) => requests[requests.length - 1]

async function openList(user: User = demoAdmin, path = '/tickets') {
  server.use(signedInAs(user))
  const app = renderApp(path)
  await screen.findByRole('search', { name: 'Filtrar tickets' })
  return app
}

describe('búsqueda', () => {
  it('busca al dejar de escribir, con una sola solicitud y sin llenar el historial', async () => {
    const requests = mockList()
    const { router } = await openList()
    await waitFor(() => expect(requests).toHaveLength(1))
    const historyBefore = router.state.historyAction

    await userEvent.setup().type(screen.getByLabelText('Buscar'), 'vpn')

    expect(await screen.findByRole('link', { name: 'Resultado para vpn' })).toBeInTheDocument()
    // "v", "vp", "vpn": tres teclas, una sola búsqueda.
    expect(requests.map((params) => params.get('q'))).toEqual([null, 'vpn'])
    expect(router.state.location.search).toBe('?q=vpn')
    expect(router.state.historyAction).toBe('REPLACE')
    expect(historyBefore).not.toBe('REPLACE')
  })

  it('no pierde letras escritas mientras la dirección se actualiza', async () => {
    const requests = mockList()
    const { router } = await openList()
    const user = userEvent.setup()
    const input = screen.getByLabelText('Buscar')

    await user.type(input, 'vp')
    await waitFor(() => expect(router.state.location.search).toBe('?q=vp'))
    // La URL ya dice "vp"; la persona sigue escribiendo.
    await user.type(input, 'n')

    expect(input).toHaveValue('vpn')
    await waitFor(() => expect(last(requests).get('q')).toBe('vpn'))
    expect(input).toHaveValue('vpn')
  })

  it('aplica la búsqueda de inmediato con Enter', async () => {
    const requests = mockList()
    await openList()

    await userEvent.setup().type(screen.getByLabelText('Buscar'), 'impresora{Enter}')

    expect(
      await screen.findByRole('link', { name: 'Resultado para impresora' }),
    ).toBeInTheDocument()
    expect(last(requests).get('q')).toBe('impresora')
  })

  it('busca "#128" como el número de ticket', async () => {
    const requests = mockList()
    await openList()

    await userEvent.setup().type(screen.getByLabelText('Buscar'), '#128{Enter}')

    await waitFor(() => expect(last(requests).get('q')).toBe('128'))
  })
})

describe('filtros', () => {
  it('filtra por estado y prioridad, vuelve a la página 1 y lo refleja en la dirección', async () => {
    const requests = mockList()
    const { router } = await openList(demoAdmin, '/tickets?page=2')
    const user = userEvent.setup()

    await user.selectOptions(screen.getByLabelText('Estado'), 'Abierto')
    await user.selectOptions(screen.getByLabelText('Prioridad'), 'Alta')

    await waitFor(() => expect(router.state.location.search).toBe('?status=open&priority=high'))
    // La dirección cambia primero; la solicitud con los filtros sale al dibujar la pantalla.
    await waitFor(() => {
      expect(last(requests).get('status')).toBe('open')
      expect(last(requests).get('priority')).toBe('high')
      expect(last(requests).get('page')).toBe('1')
    })
  })

  it('filtra por responsable o sin asignar (administradores)', async () => {
    const requests = mockList()
    const { router } = await openList()
    const select = screen.getByLabelText('Responsable')
    await within(select).findByRole('option', { name: 'Marta Soto' })

    await userEvent.setup().selectOptions(select, 'Sin asignar')

    await waitFor(() => expect(router.state.location.search).toBe('?assignee=none'))
    await waitFor(() => expect(last(requests).get('assignee')).toBe('none'))
  })

  it('no ofrece el filtro de responsable a quien no es administrador', async () => {
    mockList()
    await openList(agent)

    expect(screen.getByLabelText('Estado')).toBeInTheDocument()
    expect(screen.queryByLabelText('Responsable')).not.toBeInTheDocument()
  })

  it('al recargar con filtros en la dirección, los muestra seleccionados y los envía', async () => {
    const requests = mockList()
    await openList(demoAdmin, '/tickets?q=vpn&status=in_progress&priority=low')

    expect(screen.getByLabelText('Buscar')).toHaveValue('vpn')
    expect(screen.getByLabelText('Estado')).toHaveValue('in_progress')
    expect(screen.getByLabelText('Prioridad')).toHaveValue('low')
    await waitFor(() => expect(requests).toHaveLength(1))
    expect(requests[0].get('q')).toBe('vpn')
    expect(requests[0].get('status')).toBe('in_progress')
  })

  it('conserva los filtros al cambiar de página', async () => {
    mockList()
    await openList(demoAdmin, '/tickets?status=open')

    expect(await screen.findByRole('link', { name: 'Siguiente' })).toHaveAttribute(
      'href',
      '/tickets?status=open&page=2',
    )
  })

  it('limpia los filtros y el campo de búsqueda', async () => {
    const requests = mockList()
    const { router } = await openList(demoAdmin, '/tickets?q=vpn&status=open')
    const clear = screen.getByRole('button', { name: 'Limpiar filtros' })

    await userEvent.setup().click(clear)

    await waitFor(() => expect(router.state.location.search).toBe(''))
    await waitFor(() => {
      expect(screen.getByLabelText('Buscar')).toHaveValue('')
      expect(screen.getByLabelText('Estado')).toHaveValue('')
      expect(clear).toBeDisabled()
    })
    await waitFor(() => expect(last(requests).get('q')).toBeNull())
  })

  it('al volver atrás, el campo de búsqueda muestra la búsqueda anterior', async () => {
    mockList()
    const { router } = await openList(demoAdmin, '/tickets?q=vpn')
    await userEvent.setup().selectOptions(screen.getByLabelText('Estado'), 'Abierto')
    await waitFor(() => expect(router.state.location.search).toBe('?q=vpn&status=open'))

    await router.navigate('/tickets?q=impresora')

    await waitFor(() => expect(screen.getByLabelText('Buscar')).toHaveValue('impresora'))
  })

  it('al cambiar de pestaña empieza sin filtros', async () => {
    mockList()
    const { router } = await openList(demoAdmin, '/tickets?status=open')

    await userEvent.setup().click(screen.getByRole('link', { name: 'Mis solicitudes' }))

    await waitFor(() => expect(router.state.location.search).toBe('?view=mine'))
    await waitFor(() => expect(screen.getByLabelText('Estado')).toHaveValue(''))
  })
})

describe('sin coincidencias', () => {
  it('dice qué se buscó y permite limpiar', async () => {
    mockList()
    const { router } = await openList(
      demoAdmin,
      '/tickets?q=sin-resultados&status=resolved&priority=high',
    )

    expect(
      await screen.findByRole('heading', { name: 'No hay tickets que coincidan' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'Ningún ticket coincide con «sin-resultados» y los filtros Estado: Resuelto, Prioridad: Alta.',
      ),
    ).toBeInTheDocument()

    const results = screen.getByRole('region', { name: 'Todos los tickets' })
    await userEvent.setup().click(within(results).getByRole('button', { name: 'Limpiar filtros' }))

    await waitFor(() => expect(router.state.location.search).toBe(''))
  })

  it('sin filtros, mantiene el mensaje propio de la vista vacía', async () => {
    server.use(
      signedInAs(),
      http.get('/api/v1/tickets', () => HttpResponse.json(ticketsPage([]))),
    )
    renderApp('/tickets')

    expect(
      await screen.findByRole('heading', { name: 'Todavía no hay tickets' }),
    ).toBeInTheDocument()
  })
})
