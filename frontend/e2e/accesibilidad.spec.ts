import { createRequire } from 'node:module'
import { expect, type Page, test } from '@playwright/test'
import { accounts, signIn } from './support'

/**
 * axe-core en un navegador real (RNF-06). A diferencia de las pruebas de Vitest, aquí hay
 * estilos y diseño, así que también se revisa el contraste de colores.
 */
const axePath = createRequire(import.meta.url).resolve('axe-core/axe.min.js')

interface AxeResults {
  violations: { id: string; help: string; nodes: { target: string[] }[] }[]
}

async function expectNoViolations(page: Page): Promise<void> {
  await page.addScriptTag({ path: axePath })
  const results = await page.evaluate(() =>
    (window as unknown as { axe: { run: () => Promise<AxeResults> } }).axe.run(),
  )
  const problems = results.violations.flatMap((violation) =>
    violation.nodes.map((node) => `${violation.id}: ${violation.help} → ${node.target.join(' ')}`),
  )
  expect(problems).toEqual([])
}

test('inicio de sesión, listado y detalle sin problemas de accesibilidad', async ({ page }) => {
  await page.goto('/sign-in')
  await expect(page.getByRole('button', { name: 'Iniciar sesión' })).toBeVisible()
  await expectNoViolations(page)

  await signIn(page, accounts.admin)
  await expect(
    page.getByRole('link', { name: 'No puedo acceder a la VPN desde casa' }),
  ).toBeVisible()
  await expectNoViolations(page)

  await page.getByRole('link', { name: 'No puedo acceder a la VPN desde casa' }).click()
  await expect(page.getByRole('region', { name: 'Historial' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Comentarios' })).toContainText('Recibido.')
  await expectNoViolations(page)
})
