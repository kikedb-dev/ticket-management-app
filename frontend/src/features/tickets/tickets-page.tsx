import { useQuery } from '@tanstack/react-query'
import { Plus, Search, Ticket } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { PageTitle } from '@/components/page-title'
import { Notice } from '@/components/notice'
import { Button, buttonVariants } from '@/components/ui/button'
import { useCurrentUser } from '@/features/auth/session'
import { useIsDesktop } from '@/lib/use-media-query'
import { cn } from '@/lib/utils'
import type { UserRole } from '@/types/api'
import { ticketListQuery } from './ticket-list-query'
import { TicketsCards, TicketsCardsSkeleton } from './tickets-cards'
import { TicketsFilters } from './tickets-filters'
import { TicketsPagination } from './tickets-pagination'
import { TicketsTable, TicketsTableSkeleton } from './tickets-table'
import { useAppliedFilters } from './use-applied-filters'
import {
  hasFilters,
  type ListFilters,
  listPath,
  NO_FILTERS,
  parseListParams,
  type TicketView,
  viewLabelKey,
} from './views'

/**
 * Listado de tickets visibles para la cuenta (RF-04). Diseño: lienzo, tableros Main y Estados.
 * En el celular, tarjetas en vez de tabla (tablero Móvil-Listado, E5-03).
 */
export function TicketsPage() {
  const user = useCurrentUser()

  // La zona privada garantiza la cuenta (requireSession); esto solo satisface a TypeScript.
  if (user === undefined) {
    return null
  }

  return <TicketsList role={user.role} />
}

function TicketsList({ role }: { role: UserRole }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { view, page, filters } = parseListParams(searchParams, role)
  const list = useQuery(ticketListQuery({ view, page, filters }))
  const isDesktop = useIsDesktop()
  const showRequester = role !== 'user'

  // Cambiar un filtro vuelve a la página 1: la página anterior podría no existir con el filtro.
  const changeFilters = (next: ListFilters, options: { replace?: boolean } = {}) => {
    void navigate(listPath({ view, page: 1, filters: next }, role), { replace: options.replace })
  }

  return (
    <div className="flex flex-col gap-5">
      <div
        className={cn(
          'flex justify-between gap-4',
          isDesktop ? 'flex-wrap items-end' : 'items-start',
        )}
      >
        <div className="flex flex-col gap-1">
          <PageTitle title={t(viewLabelKey(view, role))} />
          <h1 className="font-heading text-[24px] font-semibold tracking-tight md:text-[28px]">
            {t(viewLabelKey(view, role))}
          </h1>
          <p className="text-sm text-muted-foreground">{t(`tickets.subtitles.${view}`)}</p>
        </div>
        {/* En el celular el botón dice solo "Nuevo"; su nombre accesible sigue completo. */}
        <Link
          to="/tickets/new"
          aria-label={isDesktop ? undefined : t('tickets.newTicket')}
          className={cn(
            buttonVariants({ size: 'lg' }),
            'h-11 gap-2 font-semibold',
            isDesktop ? 'px-[18px]' : 'px-3.5',
          )}
        >
          <Plus aria-hidden="true" strokeWidth={2.2} />
          {isDesktop ? t('tickets.newTicket') : t('tickets.newTicketShort')}
        </Link>
      </div>

      <TicketsFilters
        role={role}
        filters={filters}
        onChange={changeFilters}
        // Mientras llega el resultado de un filtro nuevo, el total anterior ya no vale.
        total={list.isPlaceholderData ? undefined : list.data?.meta.total}
      />

      <section
        aria-label={t(viewLabelKey(view, role))}
        aria-busy={list.isFetching}
        className="overflow-hidden rounded-[10px] border border-border bg-card"
      >
        {list.isPending ? (
          isDesktop ? (
            <TicketsTableSkeleton />
          ) : (
            <TicketsCardsSkeleton />
          )
        ) : list.isError ? (
          <div className="flex flex-col items-start gap-3 p-5">
            <Notice tone="danger">{t('tickets.loadError')}</Notice>
            <Button variant="outline" size="lg" onClick={() => void list.refetch()}>
              {t('actions.retry')}
            </Button>
          </div>
        ) : list.data.data.length === 0 ? (
          list.data.meta.total === 0 ? (
            hasFilters(filters) ? (
              <NoMatches filters={filters} onClear={() => changeFilters(NO_FILTERS)} />
            ) : (
              <EmptyView view={view} />
            )
          ) : (
            <div className="flex flex-col items-start gap-3 p-5">
              <p className="text-sm">{t('tickets.pageOutOfRange')}</p>
              <Link
                to={listPath({ view, page: 1, filters }, role)}
                className={buttonVariants({ variant: 'outline', size: 'lg' })}
              >
                {t('tickets.firstPage')}
              </Link>
            </div>
          )
        ) : (
          // Mientras llega otra página se atenúa la anterior, que sigue visible.
          <div className={cn('transition-opacity', list.isPlaceholderData && 'opacity-60')}>
            {isDesktop ? (
              <TicketsTable tickets={list.data.data} showRequester={showRequester} />
            ) : (
              <TicketsCards tickets={list.data.data} showRequester={showRequester} />
            )}
            <TicketsPagination
              meta={list.data.meta}
              pathForPage={(target) => listPath({ view, page: target, filters }, role)}
            />
          </div>
        )}
      </section>
    </div>
  )
}

function EmptyView({ view }: { view: TicketView }) {
  const { t } = useTranslation()

  return (
    <div className="flex flex-col items-center gap-3.5 px-7 py-12 text-center">
      <span
        aria-hidden="true"
        className="grid size-[52px] place-items-center rounded-[14px] bg-accent text-primary"
      >
        <Ticket className="size-[26px]" strokeWidth={1.8} />
      </span>
      <h2 className="text-[17px] font-semibold">{t(`tickets.empty.${view}.title`)}</h2>
      <p className="max-w-sm text-sm leading-normal text-muted-foreground">
        {t(`tickets.empty.${view}.description`)}
      </p>
    </div>
  )
}

/** Sin resultados con filtros activos (lienzo, tablero Estados): dice qué se buscó. */
function NoMatches({ filters, onClear }: { filters: ListFilters; onClear: () => void }) {
  const { t } = useTranslation()
  const applied = useAppliedFilters(filters)
    .map(({ name, value }) => t('tickets.filters.applied', { name, value }))
    .join(', ')

  const description =
    filters.q !== '' && applied !== ''
      ? t('tickets.noMatches.queryAndFilters', { q: filters.q, filters: applied })
      : filters.q !== ''
        ? t('tickets.noMatches.query', { q: filters.q })
        : t('tickets.noMatches.filters', { filters: applied })

  return (
    <div className="flex flex-col items-center gap-3.5 px-7 py-12 text-center">
      <span
        aria-hidden="true"
        className="grid size-[52px] place-items-center rounded-[14px] bg-[#f1f2f5] text-muted-foreground"
      >
        <Search className="size-[26px]" strokeWidth={1.8} />
      </span>
      <h2 className="text-[17px] font-semibold">{t('tickets.noMatches.title')}</h2>
      <p className="max-w-md text-sm leading-normal text-muted-foreground">{description}</p>
      <Button
        variant="outline"
        size="lg"
        className="h-11 px-[18px] font-semibold"
        onClick={onClear}
      >
        {t('tickets.filters.clear')}
      </Button>
    </div>
  )
}
