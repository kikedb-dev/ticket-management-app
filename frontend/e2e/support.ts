import { readFileSync } from 'node:fs'
import { expect, type Page } from '@playwright/test'

/**
 * Cuentas de demostración que crea DemoSeeder. La contraseña cambia en cada ejecución: el
 * backend del entorno aislado la genera y la deja en un archivo que solo lee este contenedor.
 */
export const accounts = {
  admin: 'admin@demo.test',
  marta: 'marta.soto@demo.test',
  diego: 'diego.fuentes@demo.test',
  laura: 'laura.pino@demo.test',
} as const

function demoPassword(): string {
  const file = process.env.E2E_PASSWORD_FILE
  if (file === undefined) {
    throw new Error('Falta E2E_PASSWORD_FILE: el recorrido se ejecuta con compose.e2e.yaml.')
  }
  return readFileSync(file, 'utf8').trim()
}

/** Inicia sesión desde la pantalla de acceso, como lo haría una persona. */
export async function signIn(page: Page, email: string): Promise<void> {
  await page.goto('/sign-in')
  await page.getByLabel('Correo electrónico').fill(email)
  await page.getByLabel('Contraseña').fill(demoPassword())
  await page.getByRole('button', { name: 'Iniciar sesión' }).click()
  // Sale de la pantalla de acceso. No se buscan textos: la cuenta puede tener otro idioma.
  await page.waitForURL((url) => !url.pathname.startsWith('/sign-in'))
  await expect(page.getByRole('main')).toBeVisible()
}

/** Abre un ticket del listado buscándolo por su número, como "#13". */
export async function openTicketFromSearch(page: Page, id: string, title: string): Promise<void> {
  await page.getByLabel('Buscar').fill(`#${id}`)
  await page.getByRole('link', { name: title }).click()
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()
}
