import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, HttpResponse, http } from 'msw'
import { describe, expect, it } from 'vitest'
import type { User } from '@/types/api'
import { renderApp } from '@/test/render-app'
import { demoAdmin, makeTicket, server, signedInAs, ticketsPage } from '@/test/server'

const englishAdmin: User = { ...demoAdmin, locale: 'en' }

function switcher() {
  return screen.getByRole('group', { name: /Idioma de la interfaz|Interface language/ })
}

/** PATCH /api/v1/me/locale: responde la cuenta con el idioma pedido y registra los envíos. */
function mockLocaleUpdate(respond?: () => Response | Promise<Response>) {
  const bodies: unknown[] = []
  server.use(
    http.patch('/api/v1/me/locale', async ({ request }) => {
      const body = (await request.json()) as { locale: 'es' | 'en' }
      bodies.push(body)
      return respond
        ? respond()
        : HttpResponse.json({ data: { ...demoAdmin, locale: body.locale } })
    }),
  )
  return bodies
}

describe('selector de idioma', () => {
  it('muestra el idioma de la cuenta como activo', async () => {
    server.use(signedInAs())
    renderApp('/tickets')

    await screen.findByRole('heading', { name: 'Todos los tickets' })
    expect(within(switcher()).getByRole('button', { name: 'ES Español' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(within(switcher()).getByRole('button', { name: 'EN English' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
  })

  it('cambia la interfaz al instante y guarda la preferencia en la cuenta', async () => {
    server.use(
      signedInAs(),
      http.get('/api/v1/tickets', () => HttpResponse.json(ticketsPage([makeTicket()]))),
    )
    const bodies = mockLocaleUpdate()
    renderApp('/tickets')
    await screen.findByRole('heading', { name: 'Todos los tickets' })

    await userEvent.setup().click(within(switcher()).getByRole('button', { name: 'EN English' }))

    expect(await screen.findByRole('heading', { name: 'All tickets' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeInTheDocument()
    // Etiquetas, fechas y rol también cambian de idioma.
    expect(within(screen.getByRole('table')).getByText('In progress')).toBeInTheDocument()
    expect(within(screen.getByRole('table')).getByText('Nov 26, 09:15')).toBeInTheDocument()
    expect(within(screen.getByRole('banner')).getByText('Administrator')).toBeInTheDocument()
    expect(document.documentElement.lang).toBe('en')
    expect(bodies).toEqual([{ locale: 'en' }])
    expect(within(switcher()).getByRole('button', { name: 'EN English' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('vuelve al idioma anterior y avisa si no se pudo guardar', async () => {
    server.use(signedInAs())
    mockLocaleUpdate(async () => {
      await delay(20)
      return HttpResponse.json({ message: 'x' }, { status: 500 })
    })
    renderApp('/tickets')
    await screen.findByRole('heading', { name: 'Todos los tickets' })

    await userEvent.setup().click(within(switcher()).getByRole('button', { name: 'EN English' }))

    expect(
      await screen.findByText('No pudimos guardar el idioma. Inténtalo de nuevo en unos momentos.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Todos los tickets' })).toBeInTheDocument()
    expect(document.documentElement.lang).toBe('es')
  })
})

describe('idioma de la cuenta', () => {
  it('abre la zona privada en el idioma guardado en la cuenta', async () => {
    server.use(signedInAs(englishAdmin))
    renderApp('/tickets')

    expect(await screen.findByRole('heading', { name: 'All tickets' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Todos los tickets' })).not.toBeInTheDocument()
  })

  it('aplica el idioma de la cuenta al iniciar sesión', async () => {
    server.use(
      http.get('/api/v1/me', () => HttpResponse.json({ message: 'x' }, { status: 401 })),
      http.get('/sanctum/csrf-cookie', () => new HttpResponse(null, { status: 204 })),
      http.post('/login', () => HttpResponse.json({ data: englishAdmin })),
    )
    renderApp('/sign-in')
    const user = userEvent.setup()

    // Antes de iniciar sesión, la interfaz está en español (DEC-010).
    await user.type(await screen.findByLabelText('Correo electrónico'), 'admin@demo.test')
    await user.type(screen.getByLabelText('Contraseña'), 'contraseña-de-prueba')
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }))

    expect(await screen.findByRole('heading', { name: 'All tickets' })).toBeInTheDocument()
  })

  it('vuelve a español al cerrar sesión', async () => {
    server.use(
      signedInAs(englishAdmin),
      http.post('/logout', () => new HttpResponse(null, { status: 204 })),
    )
    renderApp('/tickets')
    await screen.findByRole('heading', { name: 'All tickets' })

    await userEvent.setup().click(screen.getByRole('button', { name: 'Sign out' }))

    expect(await screen.findByRole('heading', { name: 'Cerraste sesión' })).toBeInTheDocument()
    expect(document.documentElement.lang).toBe('es')
  })

  it('vuelve a español si la sesión expira', async () => {
    let active = true
    server.use(
      http.get('/api/v1/me', () =>
        active
          ? HttpResponse.json({ data: englishAdmin })
          : HttpResponse.json({ message: 'x' }, { status: 401 }),
      ),
      http.get('/api/v1/tickets', () =>
        active
          ? HttpResponse.json(ticketsPage([]))
          : HttpResponse.json({ message: 'x' }, { status: 401 }),
      ),
    )
    const { router } = renderApp('/tickets')
    await screen.findByRole('heading', { name: 'All tickets' })

    active = false
    await router.navigate('/tickets?view=mine')

    expect(
      await screen.findByText('Tu sesión expiró. Vuelve a iniciar sesión para continuar.'),
    ).toBeInTheDocument()
    await waitFor(() => expect(document.documentElement.lang).toBe('es'))
  })
})
