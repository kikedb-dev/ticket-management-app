import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, HttpResponse, http } from 'msw'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderApp } from '@/test/render-app'
import { demoAdmin, server, signedOut } from '@/test/server'

/** Registra el orden de las solicitudes de inicio de sesión y responde con éxito por defecto. */
function mockSignIn(
  loginResponse: () => Response | Promise<Response> = () => HttpResponse.json({ data: demoAdmin }),
) {
  const calls: string[] = []
  let body: unknown

  server.use(
    signedOut(),
    http.get('/sanctum/csrf-cookie', () => {
      calls.push('csrf')
      return new HttpResponse(null, { status: 204 })
    }),
    http.post('/login', async ({ request }) => {
      calls.push('login')
      body = await request.json()
      return loginResponse()
    }),
  )

  return { calls, body: () => body }
}

async function fillAndSubmit(email: string, password: string) {
  const user = userEvent.setup()
  if (email !== '') await user.type(screen.getByLabelText('Correo electrónico'), email)
  if (password !== '') await user.type(screen.getByLabelText('Contraseña'), password)
  await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }))
  return user
}

describe('formulario de inicio de sesión', () => {
  it('muestra los campos con etiquetas y autocompletado', async () => {
    mockSignIn()
    renderApp('/sign-in')

    expect(await screen.findByRole('heading', { name: 'Gestión de Tickets' })).toBeInTheDocument()
    expect(screen.getByLabelText('Correo electrónico')).toHaveAttribute('autocomplete', 'username')
    expect(screen.getByLabelText('Contraseña')).toHaveAttribute('autocomplete', 'current-password')
  })

  it('valida los campos sin llamar a la API', async () => {
    const { calls } = mockSignIn()
    renderApp('/sign-in')
    await screen.findByRole('button', { name: 'Iniciar sesión' })

    await fillAndSubmit('', '')

    expect(await screen.findByText('Ingresa tu correo electrónico.')).toBeInTheDocument()
    expect(screen.getByText('Ingresa tu contraseña.')).toBeInTheDocument()
    expect(screen.getByLabelText('Correo electrónico')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByLabelText('Correo electrónico')).toHaveFocus()
    expect(calls).toEqual([])
  })

  it('rechaza un correo con formato inválido', async () => {
    const { calls } = mockSignIn()
    renderApp('/sign-in')
    await screen.findByRole('button', { name: 'Iniciar sesión' })

    await fillAndSubmit('diego.fuentes', 'secreta')

    expect(await screen.findByText('Ingresa un correo electrónico válido.')).toBeInTheDocument()
    expect(calls).toEqual([])
  })

  it('pide la cookie CSRF, inicia sesión y abre los tickets sin volver a consultar la sesión', async () => {
    const mock = mockSignIn()
    let sessionChecks = 0
    server.use(
      http.get('/api/v1/me', () => {
        sessionChecks += 1
        return HttpResponse.json({ message: 'x' }, { status: 401 })
      }),
    )
    const { router } = renderApp('/sign-in')
    await screen.findByRole('button', { name: 'Iniciar sesión' })

    await fillAndSubmit('  admin@demo.test ', 'contraseña-de-prueba')

    expect(await screen.findByRole('heading', { name: 'Todos los tickets' })).toBeInTheDocument()
    expect(within(screen.getByRole('banner')).getByText(demoAdmin.name)).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/tickets')
    expect(mock.calls).toEqual(['csrf', 'login'])
    expect(mock.body()).toEqual({ email: 'admin@demo.test', password: 'contraseña-de-prueba' })
    expect(sessionChecks).toBe(1)
  })

  it('vuelve a la ruta que se había pedido', async () => {
    mockSignIn()
    renderApp('/sign-in?redirect=%2Ftickets%2F42')
    await screen.findByRole('button', { name: 'Iniciar sesión' })

    await fillAndSubmit('admin@demo.test', 'contraseña-de-prueba')

    expect(await screen.findByText('Ticket #42')).toBeInTheDocument()
  })

  it('ignora un regreso a otro sitio', async () => {
    mockSignIn()
    const { router } = renderApp('/sign-in?redirect=https%3A%2F%2Fsitio-falso.example')
    await screen.findByRole('button', { name: 'Iniciar sesión' })

    await fillAndSubmit('admin@demo.test', 'contraseña-de-prueba')

    await screen.findByRole('heading', { name: 'Todos los tickets' })
    expect(router.state.location.pathname).toBe('/tickets')
  })

  it('avisa credenciales incorrectas, vacía la contraseña y la deja con el foco', async () => {
    mockSignIn(() =>
      HttpResponse.json(
        {
          message: 'Estas credenciales no coinciden con nuestros registros.',
          errors: { email: ['Estas credenciales no coinciden con nuestros registros.'] },
        },
        { status: 422 },
      ),
    )
    renderApp('/sign-in')
    await screen.findByRole('button', { name: 'Iniciar sesión' })

    await fillAndSubmit('admin@demo.test', 'equivocada')

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'El correo o la contraseña no son correctos. Revisa los datos e inténtalo de nuevo.',
    )
    expect(screen.getByLabelText('Correo electrónico')).toHaveValue('admin@demo.test')
    expect(screen.getByLabelText('Contraseña')).toHaveValue('')
    expect(screen.getByLabelText('Contraseña')).toHaveFocus()
    expect(screen.getByLabelText('Contraseña')).toHaveAttribute('aria-invalid', 'true')
  })

  it('muestra un error inesperado sin detalles técnicos', async () => {
    mockSignIn(() => HttpResponse.json({ message: 'SQLSTATE[HY000]' }, { status: 500 }))
    renderApp('/sign-in')
    await screen.findByRole('button', { name: 'Iniciar sesión' })

    await fillAndSubmit('admin@demo.test', 'contraseña-de-prueba')

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No pudimos iniciar sesión. Inténtalo de nuevo en unos momentos.',
    )
    expect(screen.queryByText(/SQLSTATE/)).not.toBeInTheDocument()
  })

  it('deshabilita el botón mientras envía', async () => {
    mockSignIn(async () => {
      await delay(100)
      return HttpResponse.json({ data: demoAdmin })
    })
    renderApp('/sign-in')
    await screen.findByRole('button', { name: 'Iniciar sesión' })

    await fillAndSubmit('admin@demo.test', 'contraseña-de-prueba')

    expect(await screen.findByRole('button', { name: 'Iniciando sesión…' })).toBeDisabled()
    expect(await screen.findByRole('heading', { name: 'Todos los tickets' })).toBeInTheDocument()
  })

  it('muestra el aviso de sesión expirada', async () => {
    mockSignIn()
    renderApp('/sign-in?reason=expired')
    await screen.findByRole('button', { name: 'Iniciar sesión' })

    expect(screen.getByRole('status')).toHaveTextContent(
      'Tu sesión expiró. Vuelve a iniciar sesión para continuar.',
    )
  })
})

describe('bloqueo por demasiados intentos', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('bloquea el botón con una cuenta regresiva y lo libera al terminar', async () => {
    // Solo se simula el reloj de la cuenta regresiva; MSW sigue usando temporizadores reales.
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] })
    mockSignIn(() =>
      HttpResponse.json(
        { message: 'Demasiados intentos.' },
        { status: 429, headers: { 'Retry-After': '3' } },
      ),
    )
    renderApp('/sign-in')
    await screen.findByRole('button', { name: 'Iniciar sesión' })

    await fillAndSubmit('admin@demo.test', 'equivocada')

    expect(await screen.findByRole('alert')).toHaveTextContent('Demasiados intentos.')
    expect(screen.getByRole('button', { name: 'Reintentar en 0:03' })).toBeDisabled()

    await act(async () => {
      vi.advanceTimersByTime(1000)
    })
    expect(screen.getByRole('button', { name: 'Reintentar en 0:02' })).toBeDisabled()

    await act(async () => {
      vi.advanceTimersByTime(2000)
    })
    expect(screen.getByRole('button', { name: 'Iniciar sesión' })).toBeEnabled()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
