import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { formatDateTime } from '@/lib/dates'
import { PriorityBadge, StatusBadge } from './ticket-badges'
import type { TicketSummary } from './types'

/**
 * El listado en el celular (lienzo, tablero Móvil-Listado): una tarjeta por ticket en vez de
 * una tabla que habría que desplazar de lado. Toda la tarjeta abre el ticket: el enlace es el
 * título, y su área se estira a la tarjeta completa con un pseudo-elemento (after:inset-0),
 * así el lector de pantalla anuncia un solo enlace con un nombre claro.
 */
export function TicketsCards({
  tickets,
  showRequester,
}: {
  tickets: TicketSummary[]
  /** El solicitante siempre se ve a sí mismo, así que para él se oculta "de …". */
  showRequester: boolean
}) {
  const { t, i18n } = useTranslation()

  return (
    <ul className="divide-y divide-[#eef0f3]">
      {tickets.map((ticket) => (
        <li key={ticket.id} className="relative flex flex-col gap-2 px-4 py-3.5 active:bg-muted/60">
          <span className="text-xs text-muted-foreground tabular-nums">
            <span className="font-heading font-semibold">#{ticket.id}</span> ·{' '}
            <time dateTime={ticket.created_at}>
              {formatDateTime(ticket.created_at, i18n.language)}
            </time>
          </span>
          <Link
            to={`/tickets/${ticket.id}`}
            className="text-[15px] leading-snug font-semibold outline-none after:absolute after:inset-0 after:content-[''] focus-visible:after:ring-3 focus-visible:after:ring-ring/50 focus-visible:after:ring-inset"
          >
            {ticket.title}
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={ticket.status} />
            <PriorityBadge priority={ticket.priority} />
            {showRequester && (
              <span className="text-[13px] text-muted-foreground">
                {t('tickets.requestedBy', { name: ticket.requester.name })}
              </span>
            )}
          </div>
        </li>
      ))}
    </ul>
  )
}

/** Tarjetas grises animadas mientras llega la primera página. */
export function TicketsCardsSkeleton() {
  const { t } = useTranslation()

  return (
    <div aria-busy="true" className="flex flex-col p-4">
      <span className="text-[13px] text-muted-foreground">{t('tickets.loading')}</span>
      {[1, 2, 3, 4].map((row) => (
        <div
          key={row}
          aria-hidden="true"
          className="flex animate-pulse flex-col gap-2 border-b border-[#eef0f3] py-3.5 last:border-b-0"
        >
          <span className="h-2.5 w-1/3 rounded-md bg-[#eef0f3]" />
          <span className="h-3.5 w-4/5 rounded-md bg-[#e6e9ee]" />
          <span className="h-5 w-1/2 rounded-full bg-[#eef0f3]" />
        </div>
      ))}
    </div>
  )
}
