import { HttpResponse, http as mock } from 'msw'
import { afterEach, describe, expect, it } from 'vitest'
import { server } from '@/test/server'
import { ApiError, isApiError } from './api-error'
import { ensureCsrfCookie, http } from './http'

async function requestError(): Promise<ApiError> {
  try {
    await http.get('/api/v1/example')
  } catch (error) {
    if (error instanceof ApiError) {
      return error
    }
    throw new Error('Se esperaba un ApiError', { cause: error })
  }
  throw new Error('La solicitud debía fallar')
}

describe('cliente HTTP', () => {
  it.each([
    [401, 'unauthenticated'],
    [403, 'forbidden'],
    [404, 'notFound'],
    [419, 'sessionExpired'],
    [500, 'unexpected'],
    [503, 'unexpected'],
    [418, 'unexpected'],
  ] as const)('convierte un %i en el tipo "%s"', async (status, kind) => {
    server.use(mock.get('/api/v1/example', () => HttpResponse.json({ message: 'x' }, { status })))

    const error = await requestError()

    expect(error.kind).toBe(kind)
    expect(error.status).toBe(status)
  })

  it('conserva los errores por campo de un 422', async () => {
    server.use(
      mock.get('/api/v1/example', () =>
        HttpResponse.json(
          {
            message: 'El campo título es obligatorio.',
            errors: { title: ['El campo título es obligatorio.'] },
          },
          { status: 422 },
        ),
      ),
    )

    const error = await requestError()

    expect(error.kind).toBe('validation')
    expect(error.message).toBe('El campo título es obligatorio.')
    expect(error.fieldErrors).toEqual({ title: ['El campo título es obligatorio.'] })
  })

  it('conserva la versión vigente de un 409', async () => {
    server.use(
      mock.get('/api/v1/example', () =>
        HttpResponse.json(
          { message: 'Alguien actualizó este ticket.', current_version: 6 },
          { status: 409 },
        ),
      ),
    )

    const error = await requestError()

    expect(error.kind).toBe('conflict')
    expect(error.currentVersion).toBe(6)
  })

  it('lee los segundos de espera de un 429', async () => {
    server.use(
      mock.get('/api/v1/example', () =>
        HttpResponse.json(
          { message: 'Demasiados intentos.' },
          { status: 429, headers: { 'Retry-After': '42' } },
        ),
      ),
    )

    const error = await requestError()

    expect(error.kind).toBe('tooManyRequests')
    expect(error.retryAfter).toBe(42)
  })

  it('trata una falla de red como error inesperado, sin código HTTP', async () => {
    server.use(mock.get('/api/v1/example', () => HttpResponse.error()))

    const error = await requestError()

    expect(error.kind).toBe('unexpected')
    expect(error.status).toBeNull()
  })

  it('no expone el mensaje interno de un error del servidor', async () => {
    server.use(
      mock.get('/api/v1/example', () =>
        HttpResponse.json({ message: 'SQLSTATE[HY000] connection refused' }, { status: 500 }),
      ),
    )

    const error = await requestError()

    expect(error.message).not.toContain('SQLSTATE')
  })

  it('ignora errores por campo con un formato inesperado', async () => {
    server.use(
      mock.get('/api/v1/example', () =>
        HttpResponse.json({ message: 'x', errors: { title: 'no es una lista' } }, { status: 422 }),
      ),
    )

    expect((await requestError()).fieldErrors).toEqual({})
  })

  it('reconoce los errores por tipo', () => {
    const error = new ApiError({ kind: 'notFound', status: 404 })

    expect(isApiError(error)).toBe(true)
    expect(isApiError(error, 'notFound')).toBe(true)
    expect(isApiError(error, 'forbidden')).toBe(false)
    expect(isApiError(new Error('otro'))).toBe(false)
  })
})

describe('CSRF', () => {
  afterEach(() => {
    document.cookie = 'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/'
  })

  it('envía la cookie XSRF-TOKEN como cabecera X-XSRF-TOKEN y pide JSON', async () => {
    let headers: Headers | undefined
    server.use(
      mock.post('/logout', ({ request }) => {
        headers = request.headers
        return new HttpResponse(null, { status: 204 })
      }),
    )
    document.cookie = 'XSRF-TOKEN=token%3Dde-prueba; path=/'

    await http.post('/logout')

    expect(headers?.get('X-XSRF-TOKEN')).toBe('token=de-prueba')
    expect(headers?.get('Accept')).toContain('application/json')
  })

  it('pide la cookie CSRF a Sanctum', async () => {
    let requested = false
    server.use(
      mock.get('/sanctum/csrf-cookie', () => {
        requested = true
        return new HttpResponse(null, { status: 204 })
      }),
    )

    await ensureCsrfCookie()

    expect(requested).toBe(true)
  })
})
