import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, HttpResponse, http } from 'msw'
import { describe, expect, it } from 'vitest'
import type { User } from '@/types/api'
import { renderApp } from '@/test/render-app'
import {
  commentsPage,
  demoAdmin,
  makeComment,
  makeTicketDetail,
  server,
  signedInAs,
} from '@/test/server'
import type { TicketComment } from './comments-query'

const requester: User = { ...demoAdmin, id: 4, name: 'Diego Fuentes', role: 'user' }

function commentsRegion() {
  return screen.getByRole('region', { name: 'Comentarios' })
}

/** Lista de comentarios del servidor, que puede cambiar durante la prueba. */
function mockComments(initial: TicketComment[]) {
  const state = { comments: [...initial], requestedPages: [] as string[] }
  server.use(
    http.get('/api/v1/tickets/:id/comments', ({ request }) => {
      state.requestedPages.push(new URL(request.url).searchParams.get('page') ?? '')
      return HttpResponse.json(commentsPage(state.comments))
    }),
  )
  return state
}

async function openTicket(user: User = demoAdmin, path = '/tickets/128') {
  server.use(signedInAs(user))
  const app = renderApp(path)
  await screen.findByRole('region', { name: 'Comentarios' })
  return app
}

async function writeAndSend(text: string) {
  const user = userEvent.setup()
  await user.type(screen.getByLabelText('Agregar comentario'), text)
  await user.click(screen.getByRole('button', { name: 'Comentar' }))
  return user
}

describe('lista de comentarios', () => {
  it('muestra autor, rol, fecha y texto, del más antiguo al más nuevo', async () => {
    mockComments([
      makeComment(),
      makeComment({
        id: 32,
        body: 'Aparece la versión 4.2.\nNo la he actualizado.',
        author: { id: 4, name: 'Diego Fuentes', role: 'user' },
        created_at: '2026-11-26T13:02:00+00:00',
      }),
    ])
    await openTicket()

    const region = commentsRegion()
    expect(await within(region).findByText('2 comentarios')).toBeInTheDocument()
    const items = within(region).getAllByRole('listitem')
    expect(items[0]).toHaveTextContent('Marta Soto')
    expect(items[0]).toHaveTextContent('Agente · 26 nov, 09:40')
    expect(items[1]).toHaveTextContent('Diego Fuentes')
    expect(items[1]).toHaveTextContent('Solicitante · 26 nov, 10:02')
    expect(within(items[1]).getByText(/Aparece la versión/).textContent).toBe(
      'Aparece la versión 4.2.\nNo la he actualizado.',
    )
  })

  it('muestra el texto plano, sin interpretar HTML (RN-08)', async () => {
    mockComments([makeComment({ body: '<b>hola</b><script>alert(1)</script>' })])
    await openTicket()

    const text = await within(commentsRegion()).findByText('<b>hola</b><script>alert(1)</script>')
    expect(text.querySelector('b, script')).toBeNull()
  })

  it('avisa cuando no hay comentarios', async () => {
    await openTicket()

    expect(
      await within(commentsRegion()).findByText('Aún no hay comentarios en este ticket.'),
    ).toBeInTheDocument()
  })

  it('carga más comentarios por páginas', async () => {
    server.use(
      http.get('/api/v1/tickets/:id/comments', ({ request }) => {
        const page = Number(new URL(request.url).searchParams.get('page'))
        return HttpResponse.json(
          commentsPage([makeComment({ id: page, body: `Comentario de la página ${page}` })], {
            current_page: page,
            last_page: 2,
            total: 21,
          }),
        )
      }),
    )
    await openTicket()

    await within(commentsRegion()).findByText('Comentario de la página 1')
    await userEvent.setup().click(screen.getByRole('button', { name: 'Mostrar más comentarios' }))

    expect(await screen.findByText('Comentario de la página 2')).toBeInTheDocument()
    expect(screen.getByText('Comentario de la página 1')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Mostrar más comentarios' }),
    ).not.toBeInTheDocument()
  })
})

describe('publicar comentarios', () => {
  it('publica, avisa, vacía el campo y actualiza la lista', async () => {
    const state = mockComments([])
    let body: unknown
    server.use(
      http.post('/api/v1/tickets/:id/comments', async ({ request }) => {
        body = await request.json()
        const created = makeComment({ id: 40, body: 'Aparece la versión 4.2.' })
        state.comments.push(created)
        return HttpResponse.json({ data: created }, { status: 201 })
      }),
    )
    await openTicket()

    await writeAndSend('  Aparece la versión 4.2.  ')

    expect(await screen.findByText('Comentario publicado.')).toBeInTheDocument()
    expect(await within(commentsRegion()).findByText('Aparece la versión 4.2.')).toBeInTheDocument()
    expect(screen.getByLabelText('Agregar comentario')).toHaveValue('')
    expect(body).toEqual({ body: 'Aparece la versión 4.2.' })
  })

  it.each([
    ['vacío', '', 'Escribe un comentario antes de publicarlo.'],
    ['solo espacios', '   ', 'El comentario no puede contener solo espacios.'],
  ])('valida un comentario %s sin llamar a la API', async (_case, text, message) => {
    let posted = false
    server.use(
      http.post('/api/v1/tickets/:id/comments', () => {
        posted = true
        return HttpResponse.json({}, { status: 201 })
      }),
    )
    await openTicket()
    const user = userEvent.setup()

    if (text !== '') await user.type(screen.getByLabelText('Agregar comentario'), text)
    await user.click(screen.getByRole('button', { name: 'Comentar' }))

    expect(await screen.findByText(message)).toBeInTheDocument()
    expect(posted).toBe(false)
  })

  it('rechaza más de 5.000 caracteres y lo marca en el contador', async () => {
    await openTicket()
    const user = userEvent.setup()

    await user.click(screen.getByLabelText('Agregar comentario'))
    await user.paste('a'.repeat(5001))
    await user.click(screen.getByRole('button', { name: 'Comentar' }))

    expect(
      await screen.findByText('El comentario puede tener hasta 5.000 caracteres.'),
    ).toBeInTheDocument()
    expect(screen.getByText('5.001 / 5.000')).toHaveClass('text-destructive')
  })

  it('muestra bajo el campo el error 422 del servidor', async () => {
    server.use(
      http.post('/api/v1/tickets/:id/comments', () =>
        HttpResponse.json(
          { message: 'x', errors: { body: ['El campo comentario es obligatorio.'] } },
          { status: 422 },
        ),
      ),
    )
    await openTicket()

    await writeAndSend('Hola')

    expect(await screen.findByText('El campo comentario es obligatorio.')).toBeInTheDocument()
  })

  it('conserva el texto si falla el servidor', async () => {
    server.use(
      http.post('/api/v1/tickets/:id/comments', () => HttpResponse.json({}, { status: 500 })),
    )
    await openTicket()

    await writeAndSend('Texto importante')

    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos publicar el comentario.')
    expect(screen.getByLabelText('Agregar comentario')).toHaveValue('Texto importante')
  })

  it('deshabilita el botón mientras publica', async () => {
    server.use(
      http.post('/api/v1/tickets/:id/comments', async () => {
        await delay(100)
        return HttpResponse.json({ data: makeComment() }, { status: 201 })
      }),
    )
    await openTicket()

    await writeAndSend('Hola')

    expect(await screen.findByRole('button', { name: 'Publicando…' })).toBeDisabled()
  })
})

describe('tickets resueltos (RN-08)', () => {
  it('no ofrece el formulario si la API no permite comentar', async () => {
    server.use(
      http.get('/api/v1/tickets/:id', () =>
        HttpResponse.json({
          data: makeTicketDetail({
            status: 'resolved',
            can: { ...makeTicketDetail().can, comment: false },
          }),
        }),
      ),
    )
    await openTicket()

    expect(
      await screen.findByText('Ticket resuelto: no admite nuevos comentarios.'),
    ).toBeInTheDocument()
    expect(screen.queryByLabelText('Agregar comentario')).not.toBeInTheDocument()
  })

  it('si el ticket se resuelve mientras se escribe, muestra el texto y recarga el detalle', async () => {
    let resolved = false
    server.use(
      http.get('/api/v1/tickets/:id', () =>
        HttpResponse.json({
          data: makeTicketDetail({
            status: resolved ? 'resolved' : 'open',
            can: { ...makeTicketDetail().can, comment: !resolved },
          }),
        }),
      ),
      http.post('/api/v1/tickets/:id/comments', () => {
        resolved = true
        return HttpResponse.json({ message: 'No tienes permiso.' }, { status: 403 })
      }),
    )
    await openTicket()

    await writeAndSend('Mi aporte de último minuto')

    expect(
      await screen.findByText(/Este ticket se resolvió mientras escribías/),
    ).toBeInTheDocument()
    expect(screen.getByText('Mi aporte de último minuto')).toBeInTheDocument()
    expect(screen.queryByLabelText('Agregar comentario')).not.toBeInTheDocument()
    // El detalle se recargó: la etiqueta de estado ya dice Resuelto.
    await waitFor(() =>
      expect(screen.getByRole('region', { name: 'Detalles' })).toHaveTextContent('Resuelto'),
    )
  })
})

describe('borrador del comentario', () => {
  it('restaura el texto sin enviar al volver al ticket, por ejemplo tras una sesión expirada', async () => {
    const first = await openTicket(requester)
    await userEvent.setup().type(screen.getByLabelText('Agregar comentario'), 'Texto a medias')
    first.router.dispose()
    document.body.innerHTML = ''

    await openTicket(requester)

    expect(screen.getByLabelText('Agregar comentario')).toHaveValue('Texto a medias')
    expect(
      screen.getByText('Recuperamos el comentario que no alcanzaste a enviar.'),
    ).toBeInTheDocument()
  })

  it('no muestra el borrador de una cuenta a otra', async () => {
    const first = await openTicket(requester)
    await userEvent.setup().type(screen.getByLabelText('Agregar comentario'), 'Texto de Diego')
    first.router.dispose()
    document.body.innerHTML = ''

    await openTicket(demoAdmin)

    expect(screen.getByLabelText('Agregar comentario')).toHaveValue('')
  })

  it('borra el borrador al publicar', async () => {
    server.use(
      http.post('/api/v1/tickets/:id/comments', () =>
        HttpResponse.json({ data: makeComment() }, { status: 201 }),
      ),
    )
    await openTicket(requester)

    await writeAndSend('Publicado')
    await screen.findByText('Comentario publicado.')

    expect(sessionStorage.getItem(`comment-draft:${requester.id}:128`)).toBeNull()
  })

  it('borra los borradores al cerrar sesión', async () => {
    server.use(http.post('/logout', () => new HttpResponse(null, { status: 204 })))
    await openTicket(requester)
    const user = userEvent.setup()
    await user.type(screen.getByLabelText('Agregar comentario'), 'No debe quedar')
    expect(sessionStorage.getItem(`comment-draft:${requester.id}:128`)).toBe('No debe quedar')

    await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }))
    await screen.findByRole('heading', { name: 'Cerraste sesión' })

    expect(sessionStorage.getItem(`comment-draft:${requester.id}:128`)).toBeNull()
  })
})
