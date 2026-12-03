import type { UserRole } from '@/types/api'
import type { TicketPriority, TicketStatus } from './types'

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

/** Filtros del listado (RF-10). Un valor null significa "sin filtrar". */
export interface ListFilters {
  /** Texto o número de ticket; ya recortado. */
  q: string
  status: TicketStatus | null
  priority: TicketPriority | null
  /** Solo administradores: una cuenta o "none" (sin responsable). */
  assignee: number | 'none' | null
}

export const NO_FILTERS: ListFilters = { q: '', status: null, priority: null, assignee: null }

/** Límite de la API para la búsqueda (ListTicketsRequest). */
export const SEARCH_MAX_LENGTH = 150

export interface ListParams {
  view: TicketView
  page: number
  filters?: ListFilters
}

const STATUSES: TicketStatus[] = ['open', 'in_progress', 'resolved']
const PRIORITIES: TicketPriority[] = ['low', 'medium', 'high']

/**
 * Lee la vista, la página y los filtros de la URL. Un valor inválido (page=abc, una vista o un
 * filtro que el rol no tiene) se reemplaza por el valor por defecto en lugar de terminar en un
 * error de la API.
 */
export function parseListParams(search: URLSearchParams, role: UserRole): Required<ListParams> {
  const views = viewsFor(role)
  const requestedView = search.get('view')
  const view = views.find((candidate) => candidate === requestedView) ?? views[0]

  const requestedPage = search.get('page') ?? ''
  const page = /^[1-9]\d{0,5}$/.test(requestedPage) ? Number(requestedPage) : 1

  const status = STATUSES.find((candidate) => candidate === search.get('status')) ?? null
  const priority = PRIORITIES.find((candidate) => candidate === search.get('priority')) ?? null
  const requestedAssignee = search.get('assignee') ?? ''
  // El filtro por responsable es solo de administradores: la lista de responsables es suya.
  const assignee =
    role !== 'admin'
      ? null
      : requestedAssignee === 'none'
        ? 'none'
        : /^[1-9]\d{0,9}$/.test(requestedAssignee)
          ? Number(requestedAssignee)
          : null

  return {
    view,
    page,
    filters: {
      q: (search.get('q') ?? '').trim().slice(0, SEARCH_MAX_LENGTH),
      status,
      priority,
      assignee,
    },
  }
}

/** ¿Hay algún filtro activo? */
export function hasFilters(filters: ListFilters): boolean {
  return (
    filters.q !== '' ||
    filters.status !== null ||
    filters.priority !== null ||
    filters.assignee !== null
  )
}

/**
 * Dirección del listado. Omite los valores por defecto: /tickets en vez de /tickets?view=all&page=1.
 * Ejemplo con filtros: /tickets?view=mine&q=vpn&status=open
 */
export function listPath({ view, page, filters = NO_FILTERS }: ListParams, role: UserRole): string {
  const params = new URLSearchParams()

  if (view !== viewsFor(role)[0]) {
    params.set('view', view)
  }

  if (filters.q !== '') params.set('q', filters.q)
  if (filters.status !== null) params.set('status', filters.status)
  if (filters.priority !== null) params.set('priority', filters.priority)
  if (filters.assignee !== null) params.set('assignee', String(filters.assignee))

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

/**
 * Parámetros de filtro para la API. "#128" se busca como 128: así se muestra el número en la
 * pantalla, y la API reconoce el número exacto cuando el texto es solo dígitos.
 */
export function apiFilters(filters: ListFilters): Record<string, string | number | undefined> {
  const q = /^#\d+$/.test(filters.q) ? filters.q.slice(1) : filters.q

  return {
    q: q === '' ? undefined : q,
    status: filters.status ?? undefined,
    priority: filters.priority ?? undefined,
    assignee: filters.assignee ?? undefined,
  }
}
