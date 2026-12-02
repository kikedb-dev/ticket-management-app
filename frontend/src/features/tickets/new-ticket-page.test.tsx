import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, HttpResponse, http } from 'msw'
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

const requester: User = { ...demoAdmin, id: 4, name: 'Diego Fuentes', role: 'user' }
const validTitle = 'No puedo acceder a la VPN desde casa'
const validDescription = 'Desde ayer la conexión a la VPN falla al validar el usuario.'

/** Respuesta 201 del servidor, con el ticket creado. */
function createdTicket(id = 129) {
  return { data: makeTicketDetail({ id, title: validTitle, description: validDescription }) }
}

function mockCreate(respond: () => Response | Promise<Response>) {
  const bodies: unknown[] = []
  server.use(
    http.post('/api/v1/tickets', async ({ request }) => {
      bodies.push(await request.json())
      return respond()
    }),
  )
  return bodies
}

async function openForm(user: User = demoAdmin) {
  server.use(signedInAs(user))
  const app = renderApp('/tickets/new')
  await screen.findByRole('heading', { name: 'Nuevo ticket' })
  return app
}

async function fill(title: string, description: string) {
  const user = userEvent.setup()
  if (title !== '') await user.type(screen.getByLabelText('Título'), title)
  if (description !== '') await user.type(screen.getByLabelText('Descripción'), description)
  await user.click(screen.getByRole('button', { name: 'Crear ticket' }))
  return user
}

describe('crear ticket', () => {
  it('se abre desde el botón "Nuevo ticket" del listado', async () => {
    server.use(signedInAs(requester))
    const { router } = renderApp('/tickets')

    await userEvent.setup().click(await screen.findByRole('link', { name: 'Nuevo ticket' }))

    expect(await screen.findByRole('heading', { name: 'Nuevo ticket' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/tickets/new')
    const breadcrumb = screen.getByRole('navigation', { name: 'Ruta' })
    expect(within(breadcrumb).getByRole('link', { name: 'Mis tickets' })).toHaveAttribute(
      'href',
      '/tickets',
    )
  })

  it('informa que el ticket nace abierto y con prioridad media (RN-02)', async () => {
    await openForm()

    expect(screen.getByText(/El ticket se registrará como/).closest('span')).toHaveTextContent(
      'El ticket se registrará como Abierto y con prioridad Media. Un administrador revisará la prioridad y asignará a la persona responsable.',
    )
  })

  it('valida los campos sin llamar a la API', async () => {
    const bodies = mockCreate(() => HttpResponse.json(createdTicket(), { status: 201 }))
    await openForm()

    await fill('VPN', '   ')

    expect(
      await screen.findByText('El título debe tener entre 5 y 150 caracteres.'),
    ).toBeInTheDocument()
    expect(screen.getByText('La descripción no puede contener solo espacios.')).toBeInTheDocument()
    expect(screen.getByLabelText('Título')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByLabelText('Título')).toHaveAttribute(
      'aria-describedby',
      'title-error title-count',
    )
    expect(bodies).toEqual([])
  })

  it('pide la descripción mínima', async () => {
    mockCreate(() => HttpResponse.json(createdTicket(), { status: 201 }))
    await openForm()

    await fill(validTitle, 'Corta')

    expect(
      await screen.findByText('La descripción debe tener entre 10 y 10.000 caracteres.'),
    ).toBeInTheDocument()
  })

  it('cuenta los caracteres como el servidor, sin espacios en los extremos', async () => {
    await openForm()
    const user = userEvent.setup()

    await user.type(screen.getByLabelText('Título'), '  Hola 🙂  ')

    // "Hola 🙂" son 6 caracteres; "🙂".length en JavaScript sería 2.
    expect(screen.getByText('6 / 150')).toBeInTheDocument()
    expect(screen.getByText('0 / 10.000')).toBeInTheDocument()
  })

  it('crea el ticket, avisa y abre su detalle', async () => {
    const bodies = mockCreate(() => HttpResponse.json(createdTicket(129), { status: 201 }))
    const { router } = await openForm(requester)

    await fill(`  ${validTitle}  `, validDescription)

    expect(
      await screen.findByText('Ticket #129 creado. Lo verás en Mis tickets.'),
    ).toBeInTheDocument()
    expect(await screen.findByText('Ticket #129')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/tickets/129')
    // Se envían solo título y descripción, ya recortados.
    expect(bodies).toEqual([{ title: validTitle, description: validDescription }])
  })

  it('abre el detalle del ticket creado sin una segunda solicitud', async () => {
    mockCreate(() => HttpResponse.json(createdTicket(129), { status: 201 }))
    const detailRequests: string[] = []
    server.use(
      http.get('/api/v1/tickets/:id', ({ params }) => {
        detailRequests.push(String(params.id))
        return HttpResponse.json(createdTicket(129))
      }),
    )
    await openForm()

    await fill(validTitle, validDescription)

    expect(await screen.findByRole('heading', { name: validTitle })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Descripción' })).toHaveTextContent(validDescription)
    expect(detailRequests).toEqual([])
  })

  it('reemplaza el formulario en el historial: volver atrás no lo muestra de nuevo', async () => {
    mockCreate(() => HttpResponse.json(createdTicket(129), { status: 201 }))
    server.use(signedInAs())
    const { router } = renderApp('/tickets')
    const user = userEvent.setup()
    await user.click(await screen.findByRole('link', { name: 'Nuevo ticket' }))
    await screen.findByRole('heading', { name: 'Nuevo ticket' })

    await fill(validTitle, validDescription)
    await screen.findByText('Ticket #129')
    await router.navigate(-1)

    expect(await screen.findByRole('heading', { name: 'Todos los tickets' })).toBeInTheDocument()
  })

  it('actualiza el listado después de crear', async () => {
    let created = false
    mockCreate(() => {
      created = true
      return HttpResponse.json(createdTicket(129), { status: 201 })
    })
    server.use(
      signedInAs(),
      http.get('/api/v1/tickets', () =>
        HttpResponse.json(
          ticketsPage(created ? [makeTicket({ id: 129, title: 'Ticket recién creado' })] : []),
        ),
      ),
    )
    const { router } = renderApp('/tickets')
    await screen.findByRole('heading', { name: 'Todavía no hay tickets' })

    await userEvent.setup().click(screen.getByRole('link', { name: 'Nuevo ticket' }))
    await screen.findByRole('heading', { name: 'Nuevo ticket' })
    await fill(validTitle, validDescription)
    await screen.findByText('Ticket #129')
    await router.navigate('/tickets')

    expect(await screen.findByRole('link', { name: 'Ticket recién creado' })).toBeInTheDocument()
  })

  it('muestra bajo cada campo los errores 422 del servidor', async () => {
    mockCreate(() =>
      HttpResponse.json(
        {
          message: 'El campo título debe contener al menos 5 caracteres.',
          errors: { title: ['El campo título debe contener al menos 5 caracteres.'] },
        },
        { status: 422 },
      ),
    )
    await openForm()

    await fill(validTitle, validDescription)

    expect(
      await screen.findByText('El campo título debe contener al menos 5 caracteres.'),
    ).toBeInTheDocument()
    await waitFor(() => expect(screen.getByLabelText('Título')).toHaveFocus())
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('conserva lo escrito si falla el servidor', async () => {
    mockCreate(() => HttpResponse.json({ message: 'x' }, { status: 500 }))
    await openForm()

    await fill(validTitle, validDescription)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No pudimos crear el ticket. Lo que escribiste sigue aquí',
    )
    expect(screen.getByLabelText('Título')).toHaveValue(validTitle)
    expect(screen.getByLabelText('Descripción')).toHaveValue(validDescription)
  })

  it('deshabilita el botón mientras envía', async () => {
    mockCreate(async () => {
      await delay(100)
      return HttpResponse.json(createdTicket(), { status: 201 })
    })
    await openForm()

    await fill(validTitle, validDescription)

    expect(await screen.findByRole('button', { name: 'Creando ticket…' })).toBeDisabled()
    expect(await screen.findByText('Ticket #129')).toBeInTheDocument()
  })

  it('vuelve al listado con Cancelar', async () => {
    const { router } = await openForm()

    await userEvent.setup().click(screen.getByRole('link', { name: 'Cancelar' }))

    expect(await screen.findByRole('heading', { name: 'Todos los tickets' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/tickets')
  })
})
