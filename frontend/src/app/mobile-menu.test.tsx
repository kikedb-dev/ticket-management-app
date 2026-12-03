import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderApp } from '@/test/render-app'
import { demoAdmin, server, signedInAs } from '@/test/server'
import { setMobileViewport, setViewportWidth } from '@/test/viewport'

async function openOnPhone(path = '/tickets') {
  setMobileViewport()
  server.use(signedInAs(demoAdmin))
  const app = renderApp(path)
  const button = await screen.findByRole('button', { name: 'Abrir menú' })
  return { ...app, button }
}

describe('menú del celular', () => {
  it('reemplaza las pestañas y la cuenta por un botón que abre el menú', async () => {
    const { button } = await openOnPhone()

    expect(
      screen.queryByRole('navigation', { name: 'Navegación principal' }),
    ).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Cerrar sesión' })).not.toBeInTheDocument()

    await userEvent.setup().click(button)

    const menu = await screen.findByRole('dialog', { name: 'Menú' })
    expect(
      within(menu).getByRole('navigation', { name: 'Navegación principal' }),
    ).toBeInTheDocument()
    expect(within(menu).getByText('Carla Méndez')).toBeInTheDocument()
    expect(within(menu).getByText('Administrador')).toBeInTheDocument()
    expect(within(menu).getByRole('group', { name: 'Idioma de la interfaz' })).toBeInTheDocument()
    expect(within(menu).getByRole('button', { name: 'Cerrar sesión' })).toBeInTheDocument()
  })

  it('al elegir una pestaña la abre y se cierra', async () => {
    const { button, router } = await openOnPhone()
    const user = userEvent.setup()
    await user.click(button)

    const menu = await screen.findByRole('dialog', { name: 'Menú' })
    await user.click(within(menu).getByRole('link', { name: 'Mis solicitudes' }))

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Mis solicitudes' }),
    ).toBeInTheDocument()
    expect(new URLSearchParams(router.state.location.search).get('view')).toBe('mine')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('se cierra también al elegir la pestaña en la que ya se está', async () => {
    const { button } = await openOnPhone()
    const user = userEvent.setup()
    await user.click(button)

    const menu = await screen.findByRole('dialog', { name: 'Menú' })
    await user.click(within(menu).getByRole('link', { name: 'Todos los tickets' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('se cierra con Escape y devuelve el foco al botón', async () => {
    const { button } = await openOnPhone()
    const user = userEvent.setup()
    await user.click(button)
    await screen.findByRole('dialog', { name: 'Menú' })

    await user.keyboard('{Escape}')

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await waitFor(() => expect(button).toHaveFocus())
  })

  it('se cierra con su botón de cerrar', async () => {
    const { button } = await openOnPhone()
    const user = userEvent.setup()
    await user.click(button)

    const menu = await screen.findByRole('dialog', { name: 'Menú' })
    await user.click(within(menu).getByRole('button', { name: 'Cerrar menú' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('vuelve a la barra completa si la pantalla se ensancha', async () => {
    await openOnPhone()

    act(() => setViewportWidth(1024))

    expect(
      await screen.findByRole('navigation', { name: 'Navegación principal' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cerrar sesión' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Abrir menú' })).not.toBeInTheDocument()
  })
})
