import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse, http } from 'msw'
import { describe, expect, it } from 'vitest'
import i18n from '@/i18n'
import type { Paginated, User } from '@/types/api'
import { renderApp } from '@/test/render-app'
import { demoAdmin, makeTicketDetail, server, signedInAs } from '@/test/server'
import type { TicketActivity } from './activities-query'

const agent: User = { ...demoAdmin, id: 2, name: 'Marta Soto', role: 'agent' }
const carla = { id: 1, name: 'Carla Méndez' }
const marta = { id: 2, name: 'Marta Soto' }
const javier = { id: 3, name: 'Javier Rojas' }
const can = makeTicketDetail().can

function page(activities: TicketActivity[], meta: Partial<Paginated<TicketActivity>['meta']> = {}) {
  return {
    data: activities,
    meta: {
      current_page: 1,
      last_page: 1,
      per_page: 20,
      total: activities.length,
      from: 1,
      to: activities.length,
      ...meta,
    },
  }
}

/** Del más reciente al más antiguo, como los entrega la API. */
const events: TicketActivity[] = [
  {
    id: 7,
    event: 'assignee_changed',
    actor: carla,
    changes: { from: javier, to: null },
    created_at: '2026-11-26T13:00:00+00:00',
  },
  {
    id: 6,
    event: 'assignee_changed',
    actor: carla,
    changes: { from: marta, to: javier },
    created_at: '2026-11-26T12:50:00+00:00',
  },
  {
    id: 5,
    event: 'status_changed',
    actor: marta,
    changes: { from: 'open', to: 'in_progress' },
    created_at: '2026-11-26T12:38:00+00:00',
  },
  {
    id: 4,
    event: 'assignee_changed',
    actor: carla,
    changes: { from: null, to: marta },
    created_at: '2026-11-26T12:23:00+00:00',
  },
  {
    id: 3,
    event: 'priority_changed',
    actor: carla,
    changes: { from: 'medium', to: 'high' },
    created_at: '2026-11-26T12:22:00+00:00',
  },
  {
    id: 2,
    event: 'created',
    actor: { id: 4, name: 'Diego Fuentes' },
    changes: null,
    created_at: '2026-11-26T12:15:00+00:00',
  },
]

function mockHistory(respond: (pageNumber: number) => ReturnType<typeof page>) {
  const requested: number[] = []
  server.use(
    http.get('/api/v1/tickets/:id/activities', ({ request }) => {
      const pageNumber = Number(new URL(request.url).searchParams.get('page'))
      requested.push(pageNumber)
      return HttpResponse.json(respond(pageNumber))
    }),
  )
  return requested
}

function mockTicket(viewHistory: boolean) {
  server.use(
    http.get('/api/v1/tickets/:id', () =>
      HttpResponse.json({
        data: makeTicketDetail({
          can: {
            ...can,
            assign: viewHistory,
            change_priority: viewHistory,
            view_history: viewHistory,
          },
        }),
      }),
    ),
  )
}

async function openAsAdmin() {
  server.use(signedInAs(demoAdmin))
  renderApp('/tickets/128')
  return screen.findByRole('region', { name: 'Historial' })
}

describe('historial del ticket', () => {
  it('muestra cada evento con quién lo hizo, la frase y la fecha, del más reciente al más antiguo', async () => {
    mockTicket(true)
    mockHistory(() => page(events))

    const panel = await openAsAdmin()

    const items = await within(panel).findAllByRole('listitem')
    expect(items.map((item) => item.querySelector('div > span')?.textContent)).toEqual([
      'Carla Méndez quitó a Javier Rojas como responsable',
      'Carla Méndez reasignó el ticket de Marta Soto a Javier Rojas',
      'Marta Soto cambió el estado de Abierto a En progreso',
      'Carla Méndez asignó el ticket a Marta Soto',
      'Carla Méndez cambió la prioridad de Media a Alta',
      'Diego Fuentes creó el ticket',
    ])
    expect(within(items[2]).getByText('26 nov 2026, 09:38')).toHaveAttribute(
      'datetime',
      '2026-11-26T12:38:00+00:00',
    )
    expect(within(items[0]).getByText('Carla Méndez').tagName).toBe('STRONG')
  })

  it('traduce las frases, estados y prioridades', async () => {
    await i18n.changeLanguage('en')
    mockTicket(true)
    mockHistory(() => page([events[2], events[4]]))
    server.use(signedInAs({ ...demoAdmin, locale: 'en' }))
    renderApp('/tickets/128')

    const panel = await screen.findByRole('region', { name: 'History' })
    expect(
      await within(panel).findByText('changed the status from Open to In progress'),
    ).toBeInTheDocument()
    expect(within(panel).getByText('changed the priority from Medium to High')).toBeInTheDocument()
  })

  it('carga más eventos por páginas', async () => {
    mockTicket(true)
    const requested = mockHistory((pageNumber) =>
      page([pageNumber === 1 ? events[0] : events[5]], {
        current_page: pageNumber,
        last_page: 2,
        total: 21,
      }),
    )

    const panel = await openAsAdmin()
    await within(panel).findByText(/quitó a Javier Rojas/)
    await userEvent
      .setup()
      .click(within(panel).getByRole('button', { name: 'Mostrar más eventos' }))

    expect(await within(panel).findByText(/creó el ticket/)).toBeInTheDocument()
    expect(requested).toEqual([1, 2])
    expect(
      within(panel).queryByRole('button', { name: 'Mostrar más eventos' }),
    ).not.toBeInTheDocument()
  })

  it('no lo muestra ni lo pide si la API no lo permite', async () => {
    mockTicket(false)
    const requested = mockHistory(() => page(events))
    server.use(signedInAs(agent))
    renderApp('/tickets/128')

    await screen.findByRole('region', { name: 'Detalles' })
    expect(screen.queryByRole('region', { name: 'Historial' })).not.toBeInTheDocument()
    expect(requested).toEqual([])
  })

  it('muestra un error con reintento', async () => {
    mockTicket(true)
    let failing = true
    server.use(
      http.get('/api/v1/tickets/:id/activities', () =>
        failing ? HttpResponse.json({}, { status: 500 }) : HttpResponse.json(page([events[5]])),
      ),
    )

    const panel = await openAsAdmin()
    expect(await within(panel).findByRole('alert')).toHaveTextContent(
      'No pudimos cargar el historial.',
    )

    failing = false
    await userEvent.setup().click(within(panel).getByRole('button', { name: 'Reintentar' }))

    expect(await within(panel).findByText(/creó el ticket/)).toBeInTheDocument()
  })

  it('se actualiza solo después de un cambio desde Gestión', async () => {
    let ticket = makeTicketDetail({
      can: { ...can, assign: true, change_priority: true, view_history: true },
    })
    let history: TicketActivity[] = [events[5]]
    server.use(
      http.get('/api/v1/tickets/:id', () => HttpResponse.json({ data: ticket })),
      http.get('/api/v1/tickets/:id/activities', () => HttpResponse.json(page(history))),
      http.put('/api/v1/tickets/:id/priority', () => {
        ticket = { ...ticket, priority: 'high', version: 2 }
        history = [events[4], ...history]
        return HttpResponse.json({ data: ticket })
      }),
    )

    const panel = await openAsAdmin()
    await within(panel).findByText(/creó el ticket/)
    const user = userEvent.setup()
    await user.selectOptions(screen.getByLabelText('Prioridad'), 'Alta')
    await user.click(screen.getByRole('button', { name: 'Cambiar' }))

    await waitFor(() =>
      expect(within(panel).getByText(/cambió la prioridad de Media a Alta/)).toBeInTheDocument(),
    )
  })
})
