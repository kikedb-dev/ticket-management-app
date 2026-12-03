import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, HttpResponse, http } from 'msw'
import { describe, expect, it } from 'vitest'
import type { User } from '@/types/api'
import { renderApp } from '@/test/render-app'
import { demoAdmin, makeTicketDetail, server, signedInAs } from '@/test/server'
import type { TicketDetail } from './types'

const requester: User = { ...demoAdmin, id: 4, name: 'Diego Fuentes', role: 'user' }

/** Valor (dd) de un campo de "Detalles", buscado por su nombre (dt). */
function detailValue(label: string): HTMLElement | null {
  const details = screen.getByRole('region', { name: 'Detalles' })
  const term = within(details)
    .getAllByText(label)
    .find((element) => element.tagName === 'DT')
  return (term?.nextElementSibling as HTMLElement | null) ?? null
}

function mockDetail(ticket: TicketDetail) {
  const requests: string[] = []
  server.use(
    http.get('/api/v1/tickets/:id', ({ params }) => {
      requests.push(String(params.id))
      return HttpResponse.json({ data: ticket })
    }),
  )
  return requests
}

describe('detalle del ticket', () => {
  it('muestra título, etiquetas, descripción y detalles', async () => {
    server.use(signedInAs())
    mockDetail(
      makeTicketDetail({
        id: 128,
        title: 'No puedo acceder a la VPN desde casa',
        status: 'in_progress',
        priority: 'high',
        assignee: { id: 2, name: 'Marta Soto' },
        requester: { id: 4, name: 'Diego Fuentes' },
        created_at: '2026-11-26T12:15:00+00:00',
        updated_at: '2026-11-26T13:15:00+00:00',
      }),
    )

    renderApp('/tickets/128')

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'No puedo acceder a la VPN desde casa',
      }),
    ).toBeInTheDocument()
    expect(screen.getByText('#128')).toBeInTheDocument()
    expect(screen.getByText('Prioridad alta')).toBeInTheDocument()

    const details = screen.getByRole('region', { name: 'Detalles' })
    expect(detailValue('Estado')).toHaveTextContent('En progreso')
    expect(detailValue('Prioridad')).toHaveTextContent('Alta')
    expect(detailValue('Responsable')).toHaveTextContent('Marta Soto')
    expect(detailValue('Solicitante')).toHaveTextContent('Diego Fuentes')
    // Fechas en hora de Chile, con año.
    expect(detailValue('Creado')).toHaveTextContent('26 nov 2026, 09:15')
    expect(detailValue('Actualizado')).toHaveTextContent('26 nov 2026, 10:15')
    expect(detailValue('Resuelto')).toHaveTextContent('—')
    expect(within(details).getByText(/Horas en GMT-[34]/)).toBeInTheDocument()
  })

  it('muestra la fecha de resolución y "Sin asignar"', async () => {
    server.use(signedInAs())
    mockDetail(
      makeTicketDetail({
        status: 'resolved',
        assignee: null,
        resolved_at: '2026-11-27T19:40:00+00:00',
      }),
    )

    renderApp('/tickets/128')

    await screen.findByRole('region', { name: 'Detalles' })
    expect(detailValue('Estado')).toHaveTextContent('Resuelto')
    expect(detailValue('Responsable')).toHaveTextContent('Sin asignar')
    expect(detailValue('Resuelto')).toHaveTextContent('27 nov 2026, 16:40')
  })

  it('muestra la descripción como texto plano y conserva los saltos de línea (RN-08)', async () => {
    server.use(signedInAs())
    const description =
      "Primera línea\nSegunda línea <b>sin negrita</b> <script>alert('x')</script>"
    mockDetail(makeTicketDetail({ description }))

    renderApp('/tickets/128')

    const section = await screen.findByRole('region', { name: 'Descripción' })
    const paragraph = within(section).getByText(/Primera línea/)
    expect(paragraph.textContent).toBe(description)
    expect(paragraph.querySelector('b, script')).toBeNull()
    expect(paragraph).toHaveClass('whitespace-pre-wrap')
  })

  it('enlaza la ruta de migas con la vista inicial del rol', async () => {
    server.use(signedInAs(requester))

    renderApp('/tickets/128')

    const breadcrumb = await screen.findByRole('navigation', { name: 'Ruta' })
    expect(within(breadcrumb).getByRole('link', { name: 'Mis tickets' })).toHaveAttribute(
      'href',
      '/tickets',
    )
    expect(within(breadcrumb).getByText('Ticket #128')).toHaveAttribute('aria-current', 'page')
  })

  it('muestra al solicitante cómo sigue su ticket', async () => {
    server.use(signedInAs(requester))

    renderApp('/tickets/128')

    expect(
      await screen.findByText(/El equipo de soporte actualiza el estado de tu ticket/),
    ).toBeInTheDocument()
  })

  it('no muestra esa nota a agentes ni administradores', async () => {
    server.use(signedInAs(demoAdmin))

    renderApp('/tickets/128')

    await screen.findByRole('region', { name: 'Detalles' })
    expect(screen.queryByText(/El equipo de soporte actualiza/)).not.toBeInTheDocument()
  })

  it('muestra "No encontramos este ticket" ante un 404, sin revelar si existe', async () => {
    server.use(
      signedInAs(),
      http.get('/api/v1/tickets/:id', () =>
        HttpResponse.json({ message: 'No encontramos lo que buscas.' }, { status: 404 }),
      ),
    )

    renderApp('/tickets/999')

    expect(
      await screen.findByRole('heading', { name: 'No encontramos este ticket' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Volver al listado' })).toHaveAttribute(
      'href',
      '/tickets',
    )
    // La barra superior se conserva.
    expect(within(screen.getByRole('banner')).getByText(demoAdmin.name)).toBeInTheDocument()
  })

  it('no consulta la API con una dirección que no es un número de ticket', async () => {
    server.use(signedInAs())
    const requests = mockDetail(makeTicketDetail())

    renderApp('/tickets/abc')

    expect(
      await screen.findByRole('heading', { name: 'No encontramos este ticket' }),
    ).toBeInTheDocument()
    expect(requests).toEqual([])
  })

  it('muestra la carga y, si falla el servidor, permite reintentar', async () => {
    let failing = true
    server.use(
      signedInAs(),
      http.get('/api/v1/tickets/:id', async () => {
        await delay(30)
        return failing
          ? HttpResponse.json({ message: 'x' }, { status: 500 })
          : HttpResponse.json({ data: makeTicketDetail({ title: 'Ticket recuperado' }) })
      }),
    )

    renderApp('/tickets/128')

    expect(await screen.findByText('Cargando ticket…')).toBeInTheDocument()
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No pudimos cargar el ticket. Revisa tu conexión e inténtalo de nuevo.',
    )

    failing = false
    await userEvent.setup().click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(await screen.findByRole('heading', { name: 'Ticket recuperado' })).toBeInTheDocument()
  })

  it('abre desde el listado al hacer clic en el título', async () => {
    server.use(
      signedInAs(),
      http.get('/api/v1/tickets', () =>
        HttpResponse.json({
          data: [makeTicketDetail({ id: 7, title: 'Ticket del listado' })],
          meta: { current_page: 1, last_page: 1, per_page: 20, total: 1, from: 1, to: 1 },
        }),
      ),
    )
    mockDetail(makeTicketDetail({ id: 7, title: 'Ticket del listado' }))
    const { router } = renderApp('/tickets')

    await userEvent.setup().click(await screen.findByRole('link', { name: 'Ticket del listado' }))

    expect(await screen.findByRole('region', { name: 'Detalles' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/tickets/7')
  })
})
