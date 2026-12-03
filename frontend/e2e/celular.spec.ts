import { expect, test } from '@playwright/test'
import { accounts, signIn } from './support'

/**
 * Las acciones principales en un teléfono (RF-15), con el ancho y el modo táctil de un
 * Pixel 7: menú, listado en tarjetas, filtros en hoja inferior, detalle y creación.
 * Usa la cuenta de Laura: el recorrido de escritorio deja a Diego con la interfaz en inglés.
 */
test('el solicitante usa la aplicación desde el celular', async ({ page }) => {
  await signIn(page, accounts.laura)

  // Listado en tarjetas, sin tabla ni desplazamiento lateral.
  await expect(
    page.getByRole('link', { name: 'La impresora del segundo piso imprime hojas en blanco' }),
  ).toBeVisible()
  await expect(page.getByRole('table')).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    page.viewportSize()?.width ?? 0,
  )

  // Menú ☰ con las pestañas y la cuenta.
  await page.getByRole('button', { name: 'Abrir menú' }).click()
  const menu = page.getByRole('dialog', { name: 'Menú' })
  await expect(menu.getByRole('link', { name: 'Mis tickets' })).toBeVisible()
  await expect(menu.getByText('Laura Pino')).toBeVisible()
  await menu.getByRole('button', { name: 'Cerrar menú' }).click()
  await expect(menu).toHaveCount(0)

  // Filtros en la hoja inferior y etiqueta del filtro activo.
  await page.getByRole('button', { name: 'Filtros' }).click()
  const sheet = page.getByRole('dialog', { name: 'Filtros' })
  await sheet.getByLabel('Estado').selectOption({ label: 'Resuelto' })
  await sheet.getByRole('button', { name: /^Ver \d+ tickets?$/ }).click()
  await expect(sheet).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Quitar filtro Estado: Resuelto' })).toBeVisible()
  await expect(
    page.getByRole('link', { name: 'La pantalla de la sala de reuniones B parpadea' }),
  ).toBeVisible()
  await expect(
    page.getByRole('link', { name: 'La impresora del segundo piso imprime hojas en blanco' }),
  ).toHaveCount(0)
  await page.getByRole('button', { name: 'Quitar filtro Estado: Resuelto' }).click()

  // Detalle en una columna: detalles, descripción y comentarios, uno debajo del otro.
  await page.getByRole('link', { name: 'El monitor tiene píxeles muertos' }).click()
  const top = async (name: string) =>
    (await page.getByRole('region', { name }).boundingBox())?.y ?? Number.NaN
  const [details, descriptionTop, comments] = [
    await top('Detalles'),
    await top('Descripción'),
    await top('Comentarios'),
  ]
  expect(details).toBeLessThan(descriptionTop)
  expect(descriptionTop).toBeLessThan(comments)

  // Crear un ticket desde el teléfono.
  await page.getByRole('link', { name: 'Mis tickets' }).first().click()
  await page.getByRole('link', { name: 'Nuevo ticket' }).click()
  await page.getByLabel('Título').fill('Desde el celular: no carga la intranet')
  await page
    .getByLabel('Descripción')
    .fill('La intranet queda en blanco al abrirla desde el teléfono.')
  await page.getByRole('button', { name: 'Crear ticket' }).click()
  await expect(
    page.getByRole('heading', { level: 1, name: 'Desde el celular: no carga la intranet' }),
  ).toBeVisible()
})
