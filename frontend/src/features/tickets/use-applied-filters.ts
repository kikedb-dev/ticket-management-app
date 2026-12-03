import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { assigneesQuery } from './controls/assignees-query'
import type { ListFilters } from './views'

/** Un filtro de selector aplicado, con su nombre y su valor ya traducidos. */
export interface AppliedFilter {
  key: 'status' | 'priority' | 'assignee'
  name: string
  value: string
}

/**
 * Los filtros de selector activos (estado, prioridad, responsable), listos para mostrar:
 * en el mensaje "sin resultados" y en las etiquetas que se pueden quitar del celular.
 * La búsqueda no se incluye: ya se ve escrita en su campo.
 * El nombre del responsable se pide a la API solo si el filtro es una persona.
 */
export function useAppliedFilters(filters: ListFilters): AppliedFilter[] {
  const { t } = useTranslation()
  const assignees = useQuery({ ...assigneesQuery, enabled: typeof filters.assignee === 'number' })
  const applied: AppliedFilter[] = []

  if (filters.status !== null) {
    applied.push({
      key: 'status',
      name: t('tickets.filters.status'),
      value: t(`tickets.status.${filters.status}`),
    })
  }
  if (filters.priority !== null) {
    applied.push({
      key: 'priority',
      name: t('tickets.filters.priority'),
      value: t(`tickets.priority.${filters.priority}`),
    })
  }
  if (filters.assignee !== null) {
    applied.push({
      key: 'assignee',
      name: t('tickets.filters.assignee'),
      value:
        filters.assignee === 'none'
          ? t('tickets.unassigned')
          : (assignees.data?.find((person) => person.id === filters.assignee)?.name ??
            `#${filters.assignee}`),
    })
  }

  return applied
}
