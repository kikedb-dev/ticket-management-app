import type { UserRole } from '@/types/api'

/**
 * Vistas del listado, que la barra superior muestra como pestañas (lienzo, Barra superior).
 *
 * - all: todo el ámbito visible (solo administradores).
 * - assigned: tickets de los que la cuenta es responsable (agentes).
 * - mine: tickets que la cuenta solicitó.
 */
export type TicketView = 'all' | 'assigned' | 'mine'

const viewsByRole: Record<UserRole, TicketView[]> = {
  user: ['mine'],
  agent: ['assigned', 'mine'],
  admin: ['all', 'mine'],
}

/** Vistas disponibles para el rol, en el orden de las pestañas. La primera es la inicial. */
export function viewsFor(role: UserRole): TicketView[] {
  return viewsByRole[role]
}

export interface ListParams {
  view: TicketView
  page: number
}

/**
 * Lee la vista y la página de la URL. Un valor inválido (page=abc, una vista que el rol no
 * tiene) se reemplaza por el valor por defecto en lugar de terminar en un error de la API.
 */
export function parseListParams(search: URLSearchParams, role: UserRole): ListParams {
  const views = viewsFor(role)
  const requestedView = search.get('view')
  const view = views.find((candidate) => candidate === requestedView) ?? views[0]

  const requestedPage = search.get('page') ?? ''
  const page = /^[1-9]\d{0,5}$/.test(requestedPage) ? Number(requestedPage) : 1

  return { view, page }
}

/** Dirección del listado. Omite los valores por defecto: /tickets en vez de /tickets?view=all&page=1. */
export function listPath({ view, page }: ListParams, role: UserRole): string {
  const params = new URLSearchParams()

  if (view !== viewsFor(role)[0]) {
    params.set('view', view)
  }

  if (page > 1) {
    params.set('page', String(page))
  }

  const query = params.toString()
  return query === '' ? '/tickets' : `/tickets?${query}`
}

/** Nombre de la vista: "Mis tickets" para el solicitante, "Mis solicitudes" para el resto. */
export function viewLabelKey(view: TicketView, role: UserRole) {
  if (view === 'mine' && role === 'user') {
    return 'tickets.views.mineRequester' as const
  }

  return `tickets.views.${view}` as const
}

/** Parámetro "view" de la API: "all" no se envía, porque es el ámbito visible completo. */
export function apiView(view: TicketView): 'mine' | 'assigned' | undefined {
  return view === 'all' ? undefined : view
}
