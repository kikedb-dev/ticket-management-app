import { isAxiosError } from 'axios'

/**
 * Tipos de error que la interfaz distingue (RF-12). Cada pantalla decide qué mostrar
 * según el tipo, sin revisar códigos HTTP ni el formato de axios.
 */
export type ApiErrorKind =
  | 'unauthenticated' // 401: no hay sesión
  | 'sessionExpired' // 419: el token CSRF o la sesión expiraron
  | 'forbidden' // 403
  | 'notFound' // 404: inexistente o fuera del ámbito visible
  | 'conflict' // 409: otra persona modificó el ticket (DEC-011)
  | 'validation' // 422: errores por campo o de reglas de negocio
  | 'tooManyRequests' // 429: demasiados intentos de acceso
  | 'unexpected' // 5xx, sin red o respuesta desconocida

export type FieldErrors = Record<string, string[]>

const kindByStatus: Record<number, ApiErrorKind> = {
  401: 'unauthenticated',
  403: 'forbidden',
  404: 'notFound',
  409: 'conflict',
  419: 'sessionExpired',
  422: 'validation',
  429: 'tooManyRequests',
}

export class ApiError extends Error {
  readonly kind: ApiErrorKind
  /** null cuando no hubo respuesta (sin red o solicitud cancelada). */
  readonly status: number | null
  /** Mensajes por campo de un 422, ya traducidos por el servidor al idioma de la cuenta. */
  readonly fieldErrors: FieldErrors
  /** Versión vigente del ticket en un 409. */
  readonly currentVersion: number | null
  /** Segundos de espera de un 429. */
  readonly retryAfter: number | null

  constructor(init: {
    kind: ApiErrorKind
    status: number | null
    message?: string
    fieldErrors?: FieldErrors
    currentVersion?: number | null
    retryAfter?: number | null
  }) {
    super(init.message ?? init.kind)
    this.name = 'ApiError'
    this.kind = init.kind
    this.status = init.status
    this.fieldErrors = init.fieldErrors ?? {}
    this.currentVersion = init.currentVersion ?? null
    this.retryAfter = init.retryAfter ?? null
  }
}

export function isApiError(error: unknown, kind?: ApiErrorKind): error is ApiError {
  return error instanceof ApiError && (kind === undefined || error.kind === kind)
}

/** Convierte cualquier error de una solicitud en un ApiError. Nunca expone detalles internos. */
export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error
  }

  if (!isAxiosError(error) || error.response === undefined) {
    return new ApiError({ kind: 'unexpected', status: null })
  }

  const { status, data, headers } = error.response
  const body = isRecord(data) ? data : {}

  return new ApiError({
    kind: kindByStatus[status] ?? 'unexpected',
    status,
    message: typeof body.message === 'string' && status < 500 ? body.message : undefined,
    fieldErrors: isFieldErrors(body.errors) ? body.errors : undefined,
    currentVersion: typeof body.current_version === 'number' ? body.current_version : null,
    retryAfter: parseSeconds(headers['retry-after']),
  })
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isFieldErrors(value: unknown): value is FieldErrors {
  return (
    isRecord(value) &&
    Object.values(value).every(
      (messages) => Array.isArray(messages) && messages.every((m) => typeof m === 'string'),
    )
  )
}

function parseSeconds(value: unknown): number | null {
  const seconds = Number(value)
  return value !== undefined && value !== null && Number.isFinite(seconds) ? seconds : null
}
