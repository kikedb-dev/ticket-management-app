import { useQuery } from '@tanstack/react-query'
import { Search } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { useDebouncedCallback } from '@/lib/use-debounced-callback'
import type { UserRole } from '@/types/api'
import { assigneesQuery } from './controls/assignees-query'
import type { TicketPriority, TicketStatus } from './types'
import { hasFilters, type ListFilters, NO_FILTERS, SEARCH_MAX_LENGTH } from './views'

/** Espera sin teclear antes de buscar. */
const SEARCH_DELAY_MS = 300

const STATUSES: TicketStatus[] = ['open', 'in_progress', 'resolved']
const PRIORITIES: TicketPriority[] = ['high', 'medium', 'low']

const selectClassName =
  'h-10 w-full rounded-lg border border-input bg-card px-2.5 text-sm focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none'

/**
 * Búsqueda y filtros del listado (RF-10). Diseño: lienzo, tablero Main.
 *
 * - La búsqueda se aplica al dejar de escribir (o con Enter); los selectores, al elegir.
 * - El filtro por responsable es solo de administradores.
 * - `replace` indica que el cambio no debe sumar una entrada al historial (cada tecla).
 */
export function TicketsFilters({
  role,
  filters,
  onChange,
}: {
  role: UserRole
  filters: ListFilters
  onChange: (filters: ListFilters, options?: { replace?: boolean }) => void
}) {
  const { t } = useTranslation()
  const [text, setText] = useState(filters.q)
  // Última búsqueda que envió este campo, y última búsqueda de la URL ya considerada.
  const [sentQ, setSentQ] = useState(filters.q)
  const [syncedQ, setSyncedQ] = useState(filters.q)

  const sendSearch = (q: string, options?: { replace?: boolean }) => {
    setSentQ(q)
    onChange({ ...filters, q }, options)
  }
  const search = useDebouncedCallback(
    (q: string) => sendSearch(q, { replace: true }),
    SEARCH_DELAY_MS,
  )

  // Si la búsqueda de la URL cambia desde fuera ("atrás", un enlace), el campo la refleja.
  // Si es el eco de lo que este campo envió, no se toca: la persona pudo seguir escribiendo
  // mientras la navegación terminaba, y reemplazar el texto borraría esas letras.
  // Se ajusta durante el dibujo, el patrón que recomienda React para derivar estado de una prop.
  if (filters.q !== syncedQ) {
    setSyncedQ(filters.q)
    if (filters.q !== sentQ) {
      setText(filters.q)
      setSentQ(filters.q)
    }
  }

  const apply = (next: Partial<ListFilters>) => {
    search.cancel()
    const q = text.trim().slice(0, SEARCH_MAX_LENGTH)
    setSentQ(q)
    onChange({ ...filters, q, ...next })
  }

  return (
    <form
      role="search"
      aria-label={t('tickets.filters.label')}
      onSubmit={(event) => {
        // Enter aplica la búsqueda sin esperar.
        event.preventDefault()
        apply({})
      }}
      className="flex flex-wrap items-end gap-3 rounded-[10px] border border-border bg-card p-4"
    >
      <div className="flex min-w-0 flex-[2_1_280px] flex-col gap-1.5">
        <Label htmlFor="filter-q" className="text-xs font-semibold text-[#3b414b]">
          {t('tickets.filters.search')}
        </Label>
        <div className="flex h-10 items-center gap-2 rounded-lg border border-input bg-card px-3 focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
          <Search aria-hidden="true" className="size-4 flex-none text-muted-foreground" />
          <input
            id="filter-q"
            type="search"
            maxLength={SEARCH_MAX_LENGTH}
            placeholder={t('tickets.filters.searchPlaceholder')}
            value={text}
            onChange={(event) => {
              setText(event.target.value)
              search.run(event.target.value.trim())
            }}
            className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </div>
      </div>

      <FilterSelect id="filter-status" label={t('tickets.filters.status')} grow="flex-[1_1_150px]">
        <select
          id="filter-status"
          className={selectClassName}
          value={filters.status ?? ''}
          onChange={(event) =>
            apply({ status: (event.target.value || null) as TicketStatus | null })
          }
        >
          <option value="">{t('tickets.filters.allStatuses')}</option>
          {STATUSES.map((status) => (
            <option key={status} value={status}>
              {t(`tickets.status.${status}`)}
            </option>
          ))}
        </select>
      </FilterSelect>

      <FilterSelect
        id="filter-priority"
        label={t('tickets.filters.priority')}
        grow="flex-[1_1_150px]"
      >
        <select
          id="filter-priority"
          className={selectClassName}
          value={filters.priority ?? ''}
          onChange={(event) =>
            apply({ priority: (event.target.value || null) as TicketPriority | null })
          }
        >
          <option value="">{t('tickets.filters.allPriorities')}</option>
          {PRIORITIES.map((priority) => (
            <option key={priority} value={priority}>
              {t(`tickets.priority.${priority}`)}
            </option>
          ))}
        </select>
      </FilterSelect>

      {role === 'admin' && (
        <AssigneeFilter value={filters.assignee} onSelect={(assignee) => apply({ assignee })} />
      )}

      <Button
        type="button"
        variant="outline"
        size="lg"
        className="h-10 px-3.5 font-medium"
        disabled={!hasFilters(filters) && text.trim() === ''}
        onClick={() => {
          search.cancel()
          setText('')
          setSentQ('')
          onChange(NO_FILTERS)
        }}
      >
        {t('tickets.filters.clear')}
      </Button>
    </form>
  )
}

function FilterSelect({
  id,
  label,
  grow,
  children,
}: {
  id: string
  label: string
  grow: string
  children: ReactNode
}) {
  return (
    <div className={`flex min-w-0 flex-col gap-1.5 ${grow}`}>
      <Label htmlFor={id} className="text-xs font-semibold text-[#3b414b]">
        {label}
      </Label>
      {children}
    </div>
  )
}

function AssigneeFilter({
  value,
  onSelect,
}: {
  value: ListFilters['assignee']
  onSelect: (assignee: ListFilters['assignee']) => void
}) {
  const { t } = useTranslation()
  const assignees = useQuery(assigneesQuery)

  return (
    <FilterSelect
      id="filter-assignee"
      label={t('tickets.filters.assignee')}
      grow="flex-[1_1_170px]"
    >
      <select
        id="filter-assignee"
        className={selectClassName}
        value={value === null ? '' : String(value)}
        onChange={(event) => {
          const selected = event.target.value
          onSelect(selected === '' ? null : selected === 'none' ? 'none' : Number(selected))
        }}
      >
        <option value="">{t('tickets.filters.anyAssignee')}</option>
        <option value="none">{t('tickets.unassigned')}</option>
        {assignees.data?.map((person) => (
          <option key={person.id} value={String(person.id)}>
            {person.name}
          </option>
        ))}
      </select>
    </FilterSelect>
  )
}
