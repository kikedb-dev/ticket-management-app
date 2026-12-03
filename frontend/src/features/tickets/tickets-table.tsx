import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { formatDateTime } from '@/lib/dates'
import { cn } from '@/lib/utils'
import { PriorityBadge, StatusBadge } from './ticket-badges'
import type { TicketSummary } from './types'

const headerCell = 'border-b border-border px-4 py-3 text-xs font-semibold text-muted-foreground'
const cell = 'px-4 py-3.5'

/**
 * Tabla del listado (lienzo, tablero Main), desde 768 px de ancho. Si la ventana es un poco más
 * angosta que la tabla, se desplaza de lado; en el celular se usan tarjetas (tickets-cards.tsx).
 */
export function TicketsTable({
  tickets,
  showRequester,
}: {
  tickets: TicketSummary[]
  /** El solicitante siempre se ve a sí mismo en esta columna, así que para él se oculta. */
  showRequester: boolean
}) {
  const { t, i18n } = useTranslation()

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[900px] border-collapse text-sm">
        <thead>
          <tr className="bg-[#f9fafb] text-left">
            <th scope="col" className={cn(headerCell, 'w-[72px]')}>
              {t('tickets.columns.id')}
            </th>
            <th scope="col" className={headerCell}>
              {t('tickets.columns.title')}
            </th>
            <th scope="col" className={headerCell}>
              {t('tickets.columns.status')}
            </th>
            <th scope="col" className={headerCell}>
              {t('tickets.columns.priority')}
            </th>
            <th scope="col" className={headerCell}>
              {t('tickets.columns.assignee')}
            </th>
            {showRequester && (
              <th scope="col" className={headerCell}>
                {t('tickets.columns.requester')}
              </th>
            )}
            <th scope="col" className={headerCell}>
              {t('tickets.columns.created')}
            </th>
          </tr>
        </thead>
        <tbody>
          {tickets.map((ticket) => (
            <tr key={ticket.id} className="border-b border-[#eef0f3] last:border-b-0">
              <td
                className={cn(
                  cell,
                  'font-heading font-semibold text-muted-foreground tabular-nums',
                )}
              >
                #{ticket.id}
              </td>
              <td className={cn(cell, 'font-medium')}>
                <Link
                  to={`/tickets/${ticket.id}`}
                  className="hover:text-primary hover:underline focus-visible:underline"
                >
                  {ticket.title}
                </Link>
              </td>
              <td className={cell}>
                <StatusBadge status={ticket.status} />
              </td>
              <td className={cell}>
                <PriorityBadge priority={ticket.priority} />
              </td>
              <td className={cell}>
                {ticket.assignee === null ? (
                  <span className="text-muted-foreground italic">{t('tickets.unassigned')}</span>
                ) : (
                  ticket.assignee.name
                )}
              </td>
              {showRequester && (
                <td className={cn(cell, 'text-[#3b414b]')}>{ticket.requester.name}</td>
              )}
              <td className={cn(cell, 'whitespace-nowrap text-muted-foreground tabular-nums')}>
                <time dateTime={ticket.created_at}>
                  {formatDateTime(ticket.created_at, i18n.language)}
                </time>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** Filas grises animadas mientras llega la primera página (lienzo, tablero Estados). */
export function TicketsTableSkeleton() {
  const { t } = useTranslation()

  return (
    <div aria-busy="true" className="flex flex-col gap-3 p-5">
      <span className="text-[13px] text-muted-foreground">{t('tickets.loading')}</span>
      {[1, 2, 3, 4, 5].map((row) => (
        <div
          key={row}
          aria-hidden="true"
          className="flex animate-pulse flex-col gap-2 border-b border-[#eef0f3] py-3"
        >
          <span className="h-2.5 w-2/5 rounded-md bg-[#e6e9ee]" />
          <span className="h-3 w-4/5 rounded-md bg-[#e6e9ee]" />
          <span className="h-2.5 w-1/2 rounded-md bg-[#eef0f3]" />
        </div>
      ))}
    </div>
  )
}
