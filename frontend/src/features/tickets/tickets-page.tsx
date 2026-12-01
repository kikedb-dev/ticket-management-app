import { useQuery } from '@tanstack/react-query'
import { Plus, Ticket } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router'
import { Notice } from '@/components/notice'
import { Button, buttonVariants } from '@/components/ui/button'
import { useCurrentUser } from '@/features/auth/session'
import { cn } from '@/lib/utils'
import type { UserRole } from '@/types/api'
import { ticketListQuery } from './ticket-list-query'
import { TicketsPagination } from './tickets-pagination'
import { TicketsTable, TicketsTableSkeleton } from './tickets-table'
import { listPath, parseListParams, type TicketView, viewLabelKey } from './views'

/** Listado de tickets visibles para la cuenta (RF-04). Diseño: lienzo, tableros Main y Estados. */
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
  const [searchParams] = useSearchParams()
  const { view, page } = parseListParams(searchParams, role)
  const list = useQuery(ticketListQuery({ view, page }))

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-[28px] font-semibold tracking-tight">
            {t(viewLabelKey(view, role))}
          </h1>
          <p className="text-sm text-muted-foreground">{t(`tickets.subtitles.${view}`)}</p>
        </div>
        <Link
          to="/tickets/new"
          className={cn(buttonVariants({ size: 'lg' }), 'h-11 gap-2 px-[18px] font-semibold')}
        >
          <Plus aria-hidden="true" strokeWidth={2.2} />
          {t('tickets.newTicket')}
        </Link>
      </div>

      <section
        aria-label={t(viewLabelKey(view, role))}
        aria-busy={list.isFetching}
        className="overflow-hidden rounded-[10px] border border-border bg-card"
      >
        {list.isPending ? (
          <TicketsTableSkeleton />
        ) : list.isError ? (
          <div className="flex flex-col items-start gap-3 p-5">
            <Notice tone="danger">{t('tickets.loadError')}</Notice>
            <Button variant="outline" size="lg" onClick={() => void list.refetch()}>
              {t('actions.retry')}
            </Button>
          </div>
        ) : list.data.data.length === 0 ? (
          list.data.meta.total === 0 ? (
            <EmptyView view={view} />
          ) : (
            <div className="flex flex-col items-start gap-3 p-5">
              <p className="text-sm">{t('tickets.pageOutOfRange')}</p>
              <Link
                to={listPath({ view, page: 1 }, role)}
                className={buttonVariants({ variant: 'outline', size: 'lg' })}
              >
                {t('tickets.firstPage')}
              </Link>
            </div>
          )
        ) : (
          // Mientras llega otra página se atenúa la anterior, que sigue visible.
          <div className={cn('transition-opacity', list.isPlaceholderData && 'opacity-60')}>
            <TicketsTable tickets={list.data.data} showRequester={role !== 'user'} />
            <TicketsPagination
              meta={list.data.meta}
              pathForPage={(target) => listPath({ view, page: target }, role)}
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
