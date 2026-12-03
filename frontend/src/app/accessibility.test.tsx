import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse, http } from 'msw'
import { describe, expect, it } from 'vitest'
import i18n from '@/i18n'
import type { User } from '@/types/api'
import { expectNoAccessibilityViolations } from '@/test/axe'
import { renderApp } from '@/test/render-app'
import {
  commentsPage,
  demoAdmin,
  makeComment,
  makeTicket,
  makeTicketDetail,
  server,
  signedInAs,
  signedOut,
  ticketsPage,
} from '@/test/server'
import { setMobileViewport } from '@/test/viewport'

const can = makeTicketDetail().can
const requester: User = { ...demoAdmin, id: 4, name: 'Diego Fuentes', role: 'user' }

function mockList() {
  server.use(
    http.get('/api/v1/tickets', () =>
      HttpResponse.json(ticketsPage([makeTicket(), makeTicket({ id: 127, title: 'Otro ticket' })])),
    ),
  )
}

/** Detalle completo, como lo ve un administrador: gestión, comentarios e historial. */
function mockAdminDetail() {
  server.use(
    http.get('/api/v1/tickets/:id', () =>
      HttpResponse.json({
        data: makeTicketDetail({
          can: {
            ...can,
            assign: true,
            change_priority: true,
            change_status_to: ['in_progress'],
            view_history: true,
          },
        }),
      }),
    ),
    http.get('/api/v1/tickets/:id/comments', () =>
      HttpResponse.json(commentsPage([makeComment()])),
    ),
  )
}

describe('revisión automática con axe-core', () => {
  it('inicio de sesión', async () => {
    server.use(signedOut())
    renderApp('/sign-in')
    await screen.findByRole('button', { name: 'Iniciar sesión' })

    await expectNoAccessibilityViolations()
  })

  it('listado con filtros, en escritorio', async () => {
    server.use(signedInAs(demoAdmin))
    mockList()
    renderApp('/tickets?status=in_progress')
    await screen.findByRole('link', { name: 'Otro ticket' })

    await expectNoAccessibilityViolations()
  })

  it('listado en el celular, con el menú y la hoja de filtros abiertos', async () => {
    setMobileViewport()
    server.use(signedInAs(demoAdmin))
    mockList()
    renderApp('/tickets?priority=high')
    await screen.findByRole('link', { name: 'Otro ticket' })
    await expectNoAccessibilityViolations()

    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Abrir menú' }))
    await screen.findByRole('dialog', { name: 'Menú' })
    await expectNoAccessibilityViolations()

    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await user.click(screen.getByRole('button', { name: 'Filtros, 1 activo' }))
    await screen.findByRole('dialog', { name: 'Filtros' })
    await expectNoAccessibilityViolations()
  })

  it('detalle con gestión, comentarios e historial', async () => {
    server.use(signedInAs(demoAdmin))
    mockAdminDetail()
    renderApp('/tickets/128')
    await screen.findByRole('region', { name: 'Historial' })
    await screen.findByText(/versión del cliente VPN/)

    await expectNoAccessibilityViolations()
  })

  it('formulario de creación con errores', async () => {
    server.use(signedInAs(requester))
    renderApp('/tickets/new')
    await userEvent.setup().click(await screen.findByRole('button', { name: 'Crear ticket' }))
    await screen.findAllByText(/debe tener entre/)

    await expectNoAccessibilityViolations()
  })

  it('página inexistente', async () => {
    server.use(signedInAs(demoAdmin))
    renderApp('/no-existe')
    await screen.findByRole('heading', { name: 'No encontramos lo que buscas' })

    await expectNoAccessibilityViolations()
  })
})

describe('título de la pestaña', () => {
  it('nombra cada pantalla antes del nombre de la aplicación', async () => {
    server.use(signedInAs(demoAdmin))
    mockList()
    const { router } = renderApp('/tickets')

    await waitFor(() => expect(document.title).toBe('Todos los tickets · Gestión de Tickets'))

    await router.navigate('/tickets/new')
    await waitFor(() => expect(document.title).toBe('Nuevo ticket · Gestión de Tickets'))

    await router.navigate('/tickets/128')
    await waitFor(() =>
      expect(document.title).toBe(
        'Ticket #128 · No puedo acceder a la VPN desde casa · Gestión de Tickets',
      ),
    )

    await router.navigate('/no-existe')
    await waitFor(() =>
      expect(document.title).toBe('No encontramos lo que buscas · Gestión de Tickets'),
    )
  })

  it('en el inicio de sesión y en el idioma de la cuenta', async () => {
    server.use(signedOut())
    renderApp('/sign-in')
    await waitFor(() => expect(document.title).toBe('Iniciar sesión · Gestión de Tickets'))

    await i18n.changeLanguage('en')
    await waitFor(() => expect(document.title).toBe('Sign in · Ticket Management'))
  })
})

describe('teclado y foco', () => {
  it('"Saltar al contenido" es lo primero al pulsar Tab y lleva al contenido', async () => {
    server.use(signedInAs(demoAdmin))
    mockList()
    renderApp('/tickets')
    await screen.findByRole('link', { name: 'Otro ticket' })
    const user = userEvent.setup()

    await user.tab()
    const skip = screen.getByRole('link', { name: 'Saltar al contenido' })
    expect(skip).toHaveFocus()

    await user.keyboard('{Enter}')
    expect(screen.getByRole('main')).toHaveFocus()
  })

  it('al cambiar de pantalla, el foco pasa al contenido principal', async () => {
    server.use(signedInAs(demoAdmin))
    mockList()
    renderApp('/tickets')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('link', { name: 'Otro ticket' }))

    await screen.findByRole('heading', { level: 1, name: 'No puedo acceder a la VPN desde casa' })
    await waitFor(() => expect(screen.getByRole('main')).toHaveFocus())
  })

  it('al filtrar, el foco se queda en el filtro', async () => {
    server.use(signedInAs(demoAdmin))
    mockList()
    const { router } = renderApp('/tickets')
    const user = userEvent.setup()
    const status = within(
      await screen.findByRole('search', { name: 'Filtrar tickets' }),
    ).getByLabelText('Estado')

    await user.selectOptions(status, 'Abierto')

    await waitFor(() => expect(router.state.location.search).toContain('status=open'))
    expect(status).toHaveFocus()
  })
})
