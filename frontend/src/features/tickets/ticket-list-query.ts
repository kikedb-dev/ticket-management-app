import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import { http } from '@/services/http'
import type { Paginated } from '@/types/api'
import type { TicketSummary } from './types'
import { apiFilters, apiView, type ListParams, NO_FILTERS } from './views'

/**
 * Una página del listado (RF-04, RF-10). Cada combinación de vista, filtros y página tiene su
 * propia entrada en la caché, así volver a una página o búsqueda ya vista es instantáneo.
 *
 * keepPreviousData: al cambiar de página se sigue mostrando la anterior hasta que llega la
 * nueva, en lugar de reemplazarla por el esqueleto de carga.
 */
export function ticketListQuery({ view, page, filters = NO_FILTERS }: ListParams) {
  return queryOptions({
    queryKey: ['tickets', 'list', { view, page, filters }],
    queryFn: async ({ signal }) => {
      const response = await http.get<Paginated<TicketSummary>>('/api/v1/tickets', {
        params: { view: apiView(view), ...apiFilters(filters), page },
        signal,
      })
      return response.data
    },
    placeholderData: keepPreviousData,
  })
}
