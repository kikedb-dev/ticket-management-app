import { expect, test } from '@playwright/test'
import { accounts, signIn } from './support'

/**
 * Abrir un ticket mientras la búsqueda todavía espera (300 ms sin teclear) debe llevar al ticket.
 * La pantalla de detalle se descarga al visitarla por primera vez (E5-04). Aquí esa descarga se
 * retrasa, como en una conexión lenta, para que la búsqueda pendiente se cumpla durante la
 * navegación: antes de E5-05c, esa búsqueda devolvía al listado.
 */
test('abrir un ticket mientras la búsqueda espera lleva al ticket', async ({ page }) => {
  await page.route(/\/assets\/ticket-detail-page-[^/]+\.js$/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1000))
    await route.continue()
  })
  await signIn(page, accounts.admin)
  const title = 'No puedo acceder a la VPN desde casa'
  const ticket = page.getByRole('link', { name: title })
  await expect(ticket).toBeVisible()

  await page.getByLabel('Buscar').fill('VPN')
  await ticket.click()

  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()
  await expect(page).toHaveURL(/\/tickets\/\d+$/)
})
