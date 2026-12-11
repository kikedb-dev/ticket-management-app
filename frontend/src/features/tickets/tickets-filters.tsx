import { useQuery } from '@tanstack/react-query'
import { Search, SlidersHorizontal, X } from 'lucide-react'
import { type FormEvent, type ReactNode, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigation } from 'react-router'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { useDebouncedCallback } from '@/lib/use-debounced-callback'
import { useIsDesktop } from '@/lib/use-media-query'
import { cn } from '@/lib/utils'
import type { UserRole } from '@/types/api'
import { assigneesQuery } from './controls/assignees-query'
import type { TicketPriority, TicketStatus } from './types'
import { useAppliedFilters } from './use-applied-filters'
import { hasFilters, type ListFilters, NO_FILTERS, SEARCH_MAX_LENGTH } from './views'

/** Espera sin teclear antes de buscar. */
const SEARCH_DELAY_MS = 300

const STATUSES: TicketStatus[] = ['open', 'in_progress', 'resolved']
const PRIORITIES: TicketPriority[] = ['high', 'medium', 'low']

// En el celular los campos miden 44 px de alto, el mínimo cómodo para el dedo (E5-03).
const selectClassName =
  'h-10 max-md:h-11 w-full rounded-lg border border-input bg-card px-2.5 text-sm focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none'

/**
 * Búsqueda y filtros del listado (RF-10). Diseño: lienzo, tablero Main.
 *
 * - La búsqueda se aplica al dejar de escribir (o con Enter); los selectores, al elegir.
 * - El filtro por responsable es solo de administradores.
 * - `replace` indica que el cambio no debe sumar una entrada al historial (cada tecla).
 * - En el celular (tablero Móvil-Filtros) se ven la búsqueda y un botón "Filtros" que abre los
 *   selectores en una hoja inferior; los filtros activos quedan como etiquetas que se quitan
 *   con un toque. `total` es la cantidad de resultados, para el botón "Ver N tickets".
 */
export function TicketsFilters({
  role,
  filters,
  onChange,
  total,
}: {
  role: UserRole
  filters: ListFilters
  onChange: (filters: ListFilters, options?: { replace?: boolean }) => void
  total?: number
}) {
  const { t } = useTranslation()
  const isDesktop = useIsDesktop()
  const [text, setText] = useState(filters.q)
  // Última búsqueda que envió este campo, y última búsqueda de la URL ya considerada.
  const [sentQ, setSentQ] = useState(filters.q)
  const [syncedQ, setSyncedQ] = useState(filters.q)

  const sendSearch = (q: string, options?: { replace?: boolean }) => {
    setSentQ(q)
    onChange({ ...filters, q }, options)
  }
  // Navegación en curso: al abrir un ticket, la pantalla de detalle puede tardar en descargarse.
  const navigation = useNavigation()
  const { pathname } = useLocation()
  const search = useDebouncedCallback((q: string) => {
    // Si la persona ya va hacia otra pantalla (abrió un ticket antes de que terminara la espera),
    // la búsqueda pendiente se descarta: navegar al listado cancelaría la que ella eligió.
    if (navigation.location !== undefined && navigation.location.pathname !== pathname) {
      return
    }
    sendSearch(q, { replace: true })
  }, SEARCH_DELAY_MS)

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

  const submit = (event: FormEvent) => {
    // Enter aplica la búsqueda sin esperar.
    event.preventDefault()
    apply({})
  }

  const searchField = (
    <div className="flex min-w-0 flex-[2_1_280px] flex-col gap-1.5">
      {/* En el celular la etiqueta no se ve (el campo lo explica su ícono y su texto de ayuda),
          pero sigue ahí para los lectores de pantalla. */}
      <Label htmlFor="filter-q" className="text-xs font-semibold text-[#3b414b] max-md:sr-only">
        {t('tickets.filters.search')}
      </Label>
      <div className="flex h-10 items-center gap-2 rounded-lg border border-input bg-card px-3 focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 max-md:h-11">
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
  )

  const fields = <FilterFields role={role} filters={filters} apply={apply} />

  if (!isDesktop) {
    return (
      <div className="flex flex-col gap-3">
        <form
          role="search"
          aria-label={t('tickets.filters.label')}
          onSubmit={submit}
          className="flex items-center gap-2"
        >
          {searchField}
          <MobileFiltersSheet filters={filters} apply={apply} total={total}>
            {fields}
          </MobileFiltersSheet>
        </form>
        <AppliedFilterChips filters={filters} apply={apply} />
      </div>
    )
  }

  return (
    <form
      role="search"
      aria-label={t('tickets.filters.label')}
      onSubmit={submit}
      className="flex flex-wrap items-end gap-3 rounded-[10px] border border-border bg-card p-4"
    >
      {searchField}
      {fields}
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

type Apply = (next: Partial<ListFilters>) => void

/** Los selectores de estado, prioridad y responsable (este último, solo para administradores). */
function FilterFields({
  role,
  filters,
  apply,
}: {
  role: UserRole
  filters: ListFilters
  apply: Apply
}) {
  const { t } = useTranslation()

  return (
    <>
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
    </>
  )
}

/** Quitar los tres filtros de selector; la búsqueda se mantiene. */
const NO_SELECT_FILTERS = {
  status: null,
  priority: null,
  assignee: null,
} satisfies Partial<ListFilters>

/**
 * Hoja inferior con los selectores (celular). Cada cambio se aplica al instante, así el listado
 * de fondo y el botón "Ver N tickets" muestran el resultado real antes de cerrar la hoja.
 */
function MobileFiltersSheet({
  filters,
  apply,
  total,
  children,
}: {
  filters: ListFilters
  apply: Apply
  total?: number
  children: ReactNode
}) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const count = useAppliedFilters(filters).length

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="h-11 flex-none gap-2 px-3.5 font-medium"
            aria-label={
              count > 0 ? t('tickets.filters.openWithCount', { count }) : t('tickets.filters.open')
            }
          />
        }
      >
        <SlidersHorizontal aria-hidden="true" />
        {t('tickets.filters.open')}
        {count > 0 && (
          <span
            aria-hidden="true"
            className="grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1.5 text-[11px] font-bold text-primary-foreground"
          >
            {count}
          </span>
        )}
      </SheetTrigger>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        className="max-h-[85svh] gap-0 rounded-t-2xl"
      >
        <div className="flex items-center justify-between border-b border-border py-2 pr-2 pl-4">
          <SheetTitle className="text-[15px] font-semibold">{t('tickets.filters.open')}</SheetTitle>
          <SheetClose
            render={
              <Button
                variant="ghost"
                size="icon-lg"
                className="size-11"
                aria-label={t('tickets.filters.close')}
              />
            }
          >
            <X aria-hidden="true" className="size-5" />
          </SheetClose>
        </div>
        <div className="flex flex-col gap-4 overflow-y-auto p-4">{children}</div>
        <div className="flex gap-2 border-t border-border p-4">
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="h-11 px-4 font-medium"
            disabled={count === 0}
            onClick={() => apply(NO_SELECT_FILTERS)}
          >
            {t('tickets.filters.clearShort')}
          </Button>
          <SheetClose render={<Button size="lg" className="h-11 flex-1 px-4 font-semibold" />}>
            {total === undefined
              ? t('tickets.filters.showResultsPending')
              : t('tickets.filters.showResults', { count: total })}
          </SheetClose>
        </div>
      </SheetContent>
    </Sheet>
  )
}

/** Filtros activos como etiquetas: tocar una la quita (celular). */
function AppliedFilterChips({ filters, apply }: { filters: ListFilters; apply: Apply }) {
  const { t } = useTranslation()
  const applied = useAppliedFilters(filters)

  if (applied.length === 0) {
    return null
  }

  return (
    <ul aria-label={t('tickets.filters.active')} className="flex flex-wrap gap-2">
      {applied.map((filter) => (
        <li key={filter.key}>
          <button
            type="button"
            aria-label={t('tickets.filters.remove', { name: filter.name, value: filter.value })}
            onClick={() => {
              const cleared: Partial<ListFilters> = {}
              cleared[filter.key] = null
              apply(cleared)
            }}
            className={cn(
              'relative inline-flex h-9 items-center gap-1.5 rounded-full bg-accent pr-2.5 pl-3.5 text-[13px] font-semibold text-accent-foreground',
              // El área que responde al toque es más alta que la etiqueta: 44 px.
              "after:absolute after:inset-x-0 after:-inset-y-1 after:content-['']",
            )}
          >
            {filter.value}
            <X aria-hidden="true" className="size-3.5" />
          </button>
        </li>
      ))}
    </ul>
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
