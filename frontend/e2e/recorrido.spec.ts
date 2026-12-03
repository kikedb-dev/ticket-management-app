import { expect, test } from '@playwright/test'
import { accounts, openTicketFromSearch, signIn } from './support'

/**
 * Recorrido integral del MVP en escritorio, con los tres roles y un mismo ticket:
 * el solicitante lo crea, la administradora lo prioriza y lo asigna, la agente lo atiende y
 * lo resuelve, y el solicitante ve el resultado. Cada paso entra con su propia sesión.
 *
 * Las pruebas comparten el ticket creado, así que corren en orden y, si una falla, las
 * siguientes no se ejecutan (modo serial).
 */
test.describe.configure({ mode: 'serial' })

const title = 'Recorrido integral: la cámara del notebook no funciona'
const description =
  'Desde la actualización de ayer la cámara no aparece en las videollamadas. Probé reiniciando.'
let ticketId = ''

test('el solicitante crea un ticket y comenta', async ({ page }) => {
  await signIn(page, accounts.diego)
  await expect(page.getByRole('heading', { level: 1, name: 'Mis tickets' })).toBeVisible()
  await expect(page).toHaveTitle('Mis tickets · Gestión de Tickets')

  await page.getByRole('link', { name: 'Nuevo ticket' }).click()
  await page.getByLabel('Título').fill(title)
  await page.getByLabel('Descripción').fill(description)
  await page.getByRole('button', { name: 'Crear ticket' }).click()

  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()
  ticketId = /\/tickets\/(\d+)$/.exec(page.url())?.[1] ?? ''
  expect(ticketId).not.toBe('')
  // RF-03: el servidor fija estado Abierto, prioridad Media y sin responsable.
  const details = page.getByRole('region', { name: 'Detalles' })
  await expect(details).toContainText('Abierto')
  await expect(details).toContainText('Media')
  await expect(details).toContainText('Sin asignar')
  // El solicitante no gestiona el ticket.
  await expect(page.getByRole('region', { name: 'Gestión' })).toHaveCount(0)
  await expect(page.getByRole('region', { name: 'Atención' })).toHaveCount(0)

  await page.getByLabel('Agregar comentario').fill('Adjunto: ocurre en Teams y en Meet.')
  await page.getByRole('button', { name: 'Comentar' }).click()
  await expect(
    page
      .getByRole('region', { name: 'Comentarios' })
      .getByText('Adjunto: ocurre en Teams y en Meet.'),
  ).toBeVisible()

  await page.getByRole('link', { name: 'Mis tickets' }).first().click()
  await expect(page.getByRole('link', { name: title })).toBeVisible()
})

test('el solicitante no accede a tickets ajenos por listado, búsqueda ni número', async ({
  page,
}) => {
  const othersTicket = 'La impresora del segundo piso imprime hojas en blanco'
  await signIn(page, accounts.diego)

  // Listado: solo sus tickets.
  await expect(
    page.getByRole('link', { name: 'No puedo acceder a la VPN desde casa' }),
  ).toBeVisible()
  await expect(page.getByRole('link', { name: othersTicket })).toHaveCount(0)

  // Búsqueda: el ticket de otra persona no aparece.
  await page.getByLabel('Buscar').fill('impresora')
  await expect(page.getByRole('heading', { name: 'No hay tickets que coincidan' })).toBeVisible()

  // Número directo, en la interfaz y en la API: la misma respuesta que un ticket inexistente.
  await page.goto('/tickets/2')
  await expect(page.getByRole('heading', { name: 'No encontramos este ticket' })).toBeVisible()
  await expect(page.getByText(othersTicket)).toHaveCount(0)
  // Referer: Sanctum usa la cookie de sesión solo en solicitudes que dicen venir de la
  // aplicación, como las del navegador. Sin él, la API respondería 401 sin mirar la sesión.
  const response = await page.request.get('/api/v1/tickets/2', {
    headers: { Accept: 'application/json', Referer: page.url() },
  })
  expect(response.status()).toBe(404)
})

test('la administradora encuentra el ticket, lo prioriza y lo asigna', async ({ page }) => {
  await signIn(page, accounts.admin)
  await expect(page.getByRole('heading', { level: 1, name: 'Todos los tickets' })).toBeVisible()
  await openTicketFromSearch(page, ticketId, title)

  const management = page.getByRole('region', { name: 'Gestión' })
  await management.getByLabel('Prioridad').selectOption({ label: 'Alta' })
  await management.getByRole('button', { name: 'Cambiar' }).click()
  await expect(page.getByText('Prioridad cambiada a Alta.')).toBeVisible()

  await management.getByLabel('Responsable').selectOption({ label: 'Marta Soto (agente)' })
  await management.getByRole('button', { name: 'Asignar' }).click()
  await expect(page.getByText('Responsable actualizado: Marta Soto.')).toBeVisible()

  // RF-14: el historial registra quién hizo cada cambio.
  const history = page.getByRole('region', { name: 'Historial' })
  await expect(history).toContainText('Carla Méndez asignó el ticket a Marta Soto')
  await expect(history).toContainText('Carla Méndez cambió la prioridad de Media a Alta')
  await expect(history).toContainText('Diego Fuentes creó el ticket')
})

test('la agente lo atiende, comenta y lo resuelve', async ({ page }) => {
  await signIn(page, accounts.marta)
  await expect(page.getByRole('heading', { level: 1, name: 'Asignados a mí' })).toBeVisible()
  await page.getByRole('link', { name: title }).click()

  const attention = page.getByRole('region', { name: 'Atención' })
  await attention.getByRole('button', { name: 'Iniciar atención' }).click()
  await expect(page.getByText('Atención iniciada.')).toBeVisible()

  await page.getByLabel('Agregar comentario').fill('Reinstalé el controlador de la cámara.')
  await page.getByRole('button', { name: 'Comentar' }).click()
  await expect(
    page.getByRole('region', { name: 'Comentarios' }).getByText('Reinstalé el controlador'),
  ).toBeVisible()

  await attention.getByRole('button', { name: 'Marcar como resuelto' }).click()
  const confirm = page.getByRole('alertdialog', {
    name: `¿Marcar el ticket #${ticketId} como resuelto?`,
  })
  await confirm.getByRole('button', { name: 'Resolver' }).click()
  await expect(page.getByText('Ticket marcado como resuelto.')).toBeVisible()
  await expect(page.getByRole('region', { name: 'Detalles' })).toContainText('Resuelto')
})

test('el solicitante ve el resultado y su idioma se mantiene entre sesiones', async ({ page }) => {
  await signIn(page, accounts.diego)
  await page.getByRole('link', { name: title }).click()

  // RN-08: un ticket resuelto no admite comentarios.
  await expect(page.getByText('Ticket resuelto: no admite nuevos comentarios.')).toBeVisible()
  await expect(page.getByLabel('Agregar comentario')).toHaveCount(0)
  await expect(page.getByRole('region', { name: 'Comentarios' })).toContainText(
    'Reinstalé el controlador de la cámara.',
  )

  // RF-16: cambia a inglés y la preferencia queda en su cuenta.
  await page.getByRole('button', { name: 'EN English' }).click()
  await expect(page.getByText('Resolved ticket: it no longer accepts comments.')).toBeVisible()
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page.getByRole('heading', { name: 'Cerraste sesión' })).toBeVisible()

  await signIn(page, accounts.diego)
  await expect(page.getByRole('heading', { level: 1, name: 'My tickets' })).toBeVisible()
  await expect(page).toHaveTitle('My tickets · Ticket Management')
})
