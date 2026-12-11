import { expect, test } from '@playwright/test'

/**
 * Protección CSRF con el stack real (RNF-01). Pest no puede comprobarla: Laravel desactiva a
 * propósito la verificación CSRF mientras corren sus pruebas, así que aquí se prueba contra el
 * backend del entorno aislado, igual que lo usa el navegador.
 */
test('la API rechaza un inicio de sesión sin el token CSRF (419)', async ({ page }) => {
  await page.goto('/sign-in')
  // Referer: como en el navegador, la solicitud dice venir de la aplicación (Sanctum).
  const fromApp = { Accept: 'application/json', Referer: page.url() }
  // Cuenta inexistente: la prueba no toca las cuentas de demostración ni su límite de intentos.
  const credentials = { email: 'sin-cuenta@demo.test', password: 'no-es-la-clave' }

  await page.request.get('/sanctum/csrf-cookie', { headers: fromApp })
  const token = (await page.context().cookies()).find((cookie) => cookie.name === 'XSRF-TOKEN')
  expect(token).toBeDefined()

  // Sin la cabecera X-XSRF-TOKEN, aunque la cookie de sesión viaje: 419 con el mensaje propio.
  const withoutToken = await page.request.post('/login', { headers: fromApp, data: credentials })
  expect(withoutToken.status()).toBe(419)
  expect(await withoutToken.json()).toEqual({
    message: 'Tu sesión expiró. Vuelve a iniciar sesión.',
  })

  // Con la cabecera, la solicitud pasa la protección y llega a validar las credenciales.
  const withToken = await page.request.post('/login', {
    headers: { ...fromApp, 'X-XSRF-TOKEN': decodeURIComponent(token?.value ?? '') },
    data: credentials,
  })
  expect(withToken.status()).toBe(422)
})
