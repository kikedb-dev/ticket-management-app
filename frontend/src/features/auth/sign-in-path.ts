export const SIGN_IN_PATH = '/sign-in'
export const SIGNED_OUT_PATH = '/signed-out'
export const HOME_PATH = '/tickets'

/** Motivo por el que se llega al inicio de sesión. Sin motivo, es una visita normal. */
export type SignInReason = 'expired'

/**
 * Ruta de inicio de sesión que recuerda a dónde volver después.
 * Ejemplo: /sign-in?redirect=%2Ftickets%2F128&reason=expired
 */
export function signInPath(options: { redirectTo?: string; reason?: SignInReason } = {}): string {
  const params = new URLSearchParams()
  const redirectTo = safeRedirect(options.redirectTo)

  if (redirectTo !== HOME_PATH) {
    params.set('redirect', redirectTo)
  }

  if (options.reason !== undefined) {
    params.set('reason', options.reason)
  }

  const query = params.toString()
  return query === '' ? SIGN_IN_PATH : `${SIGN_IN_PATH}?${query}`
}

/**
 * Acepta solo rutas internas de la aplicación. Evita que un enlace manipulado
 * (?redirect=https://sitio-falso) envíe a alguien fuera después de iniciar sesión.
 */
export function safeRedirect(path: string | null | undefined): string {
  if (
    typeof path !== 'string' ||
    !path.startsWith('/') ||
    path.startsWith('//') ||
    path.startsWith('/\\') ||
    path.startsWith(SIGN_IN_PATH)
  ) {
    return HOME_PATH
  }

  return path
}
