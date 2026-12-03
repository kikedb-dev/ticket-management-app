import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse, http } from 'msw'
import { describe, expect, it } from 'vitest'
import type { User } from '@/types/api'
import { renderApp } from '@/test/render-app'
import { demoAdmin, makeTicketDetail, server, signedInAs } from '@/test/server'
import type { TicketDetail } from '../types'

const agent: User = { ...demoAdmin, id: 2, name: 'Marta Soto', role: 'agent' }
const requester: User = { ...demoAdmin, id: 4, name: 'Diego Fuentes', role: 'user' }
const can = makeTicketDetail().can

/** Ticket que vive "en el servidor" y cambia con cada PUT, como la API real. */
function mockTicket(initial: TicketDetail) {
  const state = { ticket: initial, puts: [] as { path: string; body: unknown }[], detailGets: 0 }

  server.use(
    http.get('/api/v1/tickets/:id', () => {
      state.detailGets += 1
      return HttpResponse.json({ data: state.ticket })
    }),
    http.put('/api/v1/tickets/:id/:action', async ({ params, request }) => {
      const body = (await request.json()) as Record<string, unknown>
      state.puts.push({ path: String(params.action), body })
      state.ticket = {
        ...state.ticket,
        version: state.ticket.version + 1,
        ...applied(params.action, body),
      }
      return HttpResponse.json({ data: state.ticket })
    }),
  )

  return state
}

function applied(action: unknown, body: Record<string, unknown>): Partial<TicketDetail> {
  if (action === 'status') {
    const status = body.status as TicketDetail['status']
    return {
      status,
      resolved_at: status === 'resolved' ? '2026-12-02T15:00:00+00:00' : null,
      can: { ...can, comment: status !== 'resolved', change_status_to: [] },
    }
  }
  if (action === 'priority') {
    return { priority: body.priority as TicketDetail['priority'] }
  }
  const names: Record<number, string> = { 1: 'Carla Méndez', 2: 'Marta Soto', 3: 'Javier Rojas' }
  const id = body.assignee_id as number | null
  return { assignee: id === null ? null : { id, name: names[id] } }
}

async function openAs(user: User) {
  server.use(signedInAs(user))
  renderApp('/tickets/128')
  await screen.findByRole('region', { name: 'Detalles' })
}

function detailValue(label: string) {
  const details = screen.getByRole('region', { name: 'Detalles' })
  return within(details)
    .getAllByText(label)
    .find((element) => element.tagName === 'DT')?.nextElementSibling
}

describe('quién ve los controles', () => {
  it('el solicitante no ve controles de atención', async () => {
    mockTicket(makeTicketDetail())
    await openAs(requester)

    expect(screen.queryByRole('region', { name: 'Atención' })).not.toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Gestión' })).not.toBeInTheDocument()
  })

  it('un agente que no es el responsable no ve controles ni pide la lista de responsables', async () => {
    let assigneesRequested = false
    server.use(
      http.get('/api/v1/assignees', () => {
        assigneesRequested = true
        return HttpResponse.json({ data: [] })
      }),
    )
    mockTicket(makeTicketDetail({ assignee: { id: 3, name: 'Javier Rojas' } }))
    await openAs(agent)

    expect(screen.queryByRole('region', { name: 'Atención' })).not.toBeInTheDocument()
    expect(assigneesRequested).toBe(false)
  })
})

describe('agente responsable', () => {
  it('inicia la atención con la versión vigente', async () => {
    const state = mockTicket(
      makeTicketDetail({
        assignee: { id: 2, name: 'Marta Soto' },
        version: 3,
        can: { ...can, change_status_to: ['in_progress'] },
      }),
    )
    await openAs(agent)

    const panel = screen.getByRole('region', { name: 'Atención' })
    expect(panel).toHaveTextContent('Te asignaron este ticket.')
    await userEvent.setup().click(within(panel).getByRole('button', { name: 'Iniciar atención' }))

    expect(await screen.findByText('Atención iniciada.')).toBeInTheDocument()
    expect(state.puts).toEqual([{ path: 'status', body: { status: 'in_progress', version: 3 } }])
    // La respuesta actualiza el detalle sin volver a pedirlo.
    expect(detailValue('Estado')).toHaveTextContent('En progreso')
    expect(state.detailGets).toBe(1)
  })

  it('pide confirmación antes de resolver y no envía nada si se cancela', async () => {
    const state = mockTicket(
      makeTicketDetail({
        status: 'in_progress',
        assignee: { id: 2, name: 'Marta Soto' },
        can: { ...can, change_status_to: ['resolved'] },
      }),
    )
    await openAs(agent)
    const user = userEvent.setup()
    const panel = screen.getByRole('region', { name: 'Atención' })

    expect(
      within(panel).queryByRole('button', { name: 'Devolver a Abierto' }),
    ).not.toBeInTheDocument()
    await user.click(within(panel).getByRole('button', { name: 'Marcar como resuelto' }))

    const dialog = await screen.findByRole('alertdialog')
    expect(dialog).toHaveTextContent('¿Marcar el ticket #128 como resuelto?')
    expect(dialog).toHaveTextContent('Ya no se podrán agregar comentarios.')
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }))

    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(state.puts).toEqual([])
  })

  it('resuelve al confirmar y el ticket deja de admitir comentarios', async () => {
    const state = mockTicket(
      makeTicketDetail({
        status: 'in_progress',
        assignee: { id: 2, name: 'Marta Soto' },
        can: { ...can, change_status_to: ['resolved'] },
      }),
    )
    await openAs(agent)
    const user = userEvent.setup()

    await user.click(screen.getByRole('button', { name: 'Marcar como resuelto' }))
    await user.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Resolver' }),
    )

    expect(await screen.findByText('Ticket marcado como resuelto.')).toBeInTheDocument()
    expect(state.puts[0]).toEqual({ path: 'status', body: { status: 'resolved', version: 1 } })
    expect(detailValue('Resuelto')).toHaveTextContent('2 dic 2026, 12:00')
    expect(screen.getByText('Ticket resuelto: no admite nuevos comentarios.')).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Atención' })).toHaveTextContent(
      'Solo un administrador puede reabrirlo.',
    )
  })
})

describe('administrador', () => {
  it('asigna un responsable', async () => {
    const state = mockTicket(
      makeTicketDetail({ can: { ...can, assign: true, change_priority: true } }),
    )
    await openAs(demoAdmin)
    const user = userEvent.setup()
    const panel = screen.getByRole('region', { name: 'Gestión' })
    const select = within(panel).getByLabelText('Responsable')

    await waitFor(() => expect(select).toBeEnabled())
    expect(within(panel).getByRole('button', { name: 'Asignar' })).toBeDisabled()
    await user.selectOptions(select, 'Marta Soto (agente)')
    await user.click(within(panel).getByRole('button', { name: 'Asignar' }))

    expect(await screen.findByText('Responsable actualizado: Marta Soto.')).toBeInTheDocument()
    expect(state.puts).toEqual([{ path: 'assignee', body: { assignee_id: 2, version: 1 } }])
    expect(detailValue('Responsable')).toHaveTextContent('Marta Soto')
  })

  it('no permite quitar el responsable de un ticket en progreso (RN-06)', async () => {
    mockTicket(
      makeTicketDetail({
        status: 'in_progress',
        assignee: { id: 2, name: 'Marta Soto' },
        can: {
          ...can,
          assign: true,
          change_priority: true,
          change_status_to: ['resolved', 'open'],
        },
      }),
    )
    await openAs(demoAdmin)

    const panel = screen.getByRole('region', { name: 'Gestión' })
    expect(within(panel).getByRole('option', { name: 'Sin responsable' })).toBeDisabled()
    expect(
      await within(panel).findByText('En progreso no admite quitar al responsable.'),
    ).toBeInTheDocument()
  })

  it('en un ticket resuelto deshabilita el responsable y ofrece reabrir con confirmación', async () => {
    const state = mockTicket(
      makeTicketDetail({
        status: 'resolved',
        assignee: { id: 3, name: 'Javier Rojas' },
        resolved_at: '2026-11-27T19:40:00+00:00',
        can: {
          ...can,
          comment: false,
          assign: false,
          change_priority: true,
          change_status_to: ['open'],
        },
      }),
    )
    await openAs(demoAdmin)
    const user = userEvent.setup()
    const panel = screen.getByRole('region', { name: 'Gestión' })

    expect(within(panel).getByLabelText('Responsable')).toBeDisabled()
    expect(panel).toHaveTextContent('Para reasignar, primero reabre el ticket.')
    await user.click(within(panel).getByRole('button', { name: 'Reabrir ticket' }))

    const dialog = await screen.findByRole('alertdialog')
    expect(dialog).toHaveTextContent(
      'Volverá a Abierto, se borrará la fecha de resolución y Javier Rojas seguirá como responsable.',
    )
    await user.click(within(dialog).getByRole('button', { name: 'Reabrir' }))

    expect(await screen.findByText('Ticket reabierto.')).toBeInTheDocument()
    expect(state.puts[0]).toEqual({ path: 'status', body: { status: 'open', version: 1 } })
  })

  it('cambia la prioridad', async () => {
    const state = mockTicket(
      makeTicketDetail({ can: { ...can, assign: true, change_priority: true } }),
    )
    await openAs(demoAdmin)
    const user = userEvent.setup()
    const panel = screen.getByRole('region', { name: 'Gestión' })

    expect(within(panel).getByRole('button', { name: 'Cambiar' })).toBeDisabled()
    await user.selectOptions(within(panel).getByLabelText('Prioridad'), 'Alta')
    await user.click(within(panel).getByRole('button', { name: 'Cambiar' }))

    expect(await screen.findByText('Prioridad cambiada a Alta.')).toBeInTheDocument()
    expect(state.puts).toEqual([{ path: 'priority', body: { priority: 'high', version: 1 } }])
    expect(screen.getByText('Prioridad alta')).toBeInTheDocument()
  })

  it('deshabilita "Iniciar atención" sin responsable y explica por qué', async () => {
    mockTicket(makeTicketDetail({ can: { ...can, assign: true, change_priority: true } }))
    await openAs(demoAdmin)

    const panel = screen.getByRole('region', { name: 'Gestión' })
    expect(within(panel).getByRole('button', { name: 'Iniciar atención' })).toBeDisabled()
    expect(panel).toHaveTextContent('Asigna un responsable para pasar el ticket a En progreso.')
  })

  it('devuelve a Abierto sin confirmación', async () => {
    const state = mockTicket(
      makeTicketDetail({
        status: 'in_progress',
        assignee: { id: 2, name: 'Marta Soto' },
        can: {
          ...can,
          assign: true,
          change_priority: true,
          change_status_to: ['resolved', 'open'],
        },
      }),
    )
    await openAs(demoAdmin)

    await userEvent.setup().click(screen.getByRole('button', { name: 'Devolver a Abierto' }))

    expect(await screen.findByText('Ticket devuelto a Abierto.')).toBeInTheDocument()
    expect(state.puts[0]).toEqual({ path: 'status', body: { status: 'open', version: 1 } })
  })
})

describe('respuestas del servidor', () => {
  const adminTicket = () =>
    makeTicketDetail({ can: { ...can, assign: true, change_priority: true } })

  it('ante un conflicto 409 avisa y permite ver la información actualizada (DEC-011)', async () => {
    const state = mockTicket(adminTicket())
    server.use(
      http.put('/api/v1/tickets/:id/priority', () => {
        state.ticket = { ...state.ticket, priority: 'low', version: 2 }
        return HttpResponse.json({ message: 'x', current_version: 2 }, { status: 409 })
      }),
    )
    await openAs(demoAdmin)
    const user = userEvent.setup()

    await user.selectOptions(screen.getByLabelText('Prioridad'), 'Alta')
    await user.click(screen.getByRole('button', { name: 'Cambiar' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Alguien actualizó este ticket mientras lo editabas. No aplicamos tu cambio.',
    )
    await user.click(screen.getByRole('button', { name: 'Ver información actualizada' }))

    await waitFor(() => expect(detailValue('Prioridad')).toHaveTextContent('Baja'))
    expect(screen.queryByText(/Alguien actualizó este ticket/)).not.toBeInTheDocument()
    // El selector vuelve al valor vigente.
    expect(screen.getByLabelText('Prioridad')).toHaveValue('low')
  })

  it('ante un 403 avisa y recarga el detalle', async () => {
    const state = mockTicket(
      makeTicketDetail({
        status: 'in_progress',
        assignee: { id: 2, name: 'Marta Soto' },
        can: { ...can, change_status_to: ['resolved'] },
      }),
    )
    server.use(
      http.put('/api/v1/tickets/:id/status', () =>
        HttpResponse.json({ message: 'No tienes permiso.' }, { status: 403 }),
      ),
    )
    await openAs(agent)
    const user = userEvent.setup()

    await user.click(screen.getByRole('button', { name: 'Marcar como resuelto' }))
    await user.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Resolver' }),
    )

    expect(await screen.findByText(/ya no tienes permiso sobre este ticket/)).toBeInTheDocument()
    await waitFor(() => expect(state.detailGets).toBe(2))
  })

  it('muestra el motivo de una regla de negocio (422)', async () => {
    mockTicket(adminTicket())
    server.use(
      http.put('/api/v1/tickets/:id/assignee', () =>
        HttpResponse.json(
          {
            message: 'No se puede cambiar el responsable de un ticket resuelto. Reábrelo primero.',
            errors: {
              assignee_id: [
                'No se puede cambiar el responsable de un ticket resuelto. Reábrelo primero.',
              ],
            },
          },
          { status: 422 },
        ),
      ),
    )
    await openAs(demoAdmin)
    const user = userEvent.setup()
    const select = screen.getByLabelText('Responsable')

    await waitFor(() => expect(select).toBeEnabled())
    await user.selectOptions(select, 'Javier Rojas (agente)')
    await user.click(screen.getByRole('button', { name: 'Asignar' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se puede cambiar el responsable de un ticket resuelto. Reábrelo primero.',
    )
  })
})
