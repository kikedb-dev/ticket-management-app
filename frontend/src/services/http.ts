import axios from 'axios'
import { toApiError } from './api-error'

/**
 * Cliente HTTP único de la aplicación (DEC-003, docs/architecture.md).
 *
 * - Usa rutas relativas: en desarrollo Vite las reenvía a Laravel, así que la página y la API
 *   comparten origen y la cookie de sesión viaja sola. No hace falta withCredentials.
 * - CSRF: en solicitudes del mismo origen, axios copia la cookie XSRF-TOKEN de Laravel en la
 *   cabecera X-XSRF-TOKEN de forma automática. La cookie se obtiene con ensureCsrfCookie().
 * - Todo error sale de aquí convertido en ApiError, así ninguna pantalla depende de axios.
 */
export const http = axios.create({
  headers: { Accept: 'application/json' },
})

http.interceptors.response.use(
  (response) => response,
  (error: unknown) => Promise.reject(toApiError(error)),
)

/** Pide a Laravel la cookie XSRF-TOKEN. Se llama antes de iniciar sesión. */
export async function ensureCsrfCookie(): Promise<void> {
  await http.get('/sanctum/csrf-cookie')
}
