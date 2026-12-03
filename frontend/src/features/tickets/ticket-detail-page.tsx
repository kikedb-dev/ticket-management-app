import { useQuery } from '@tanstack/react-query'
import { Info } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router'
import { PageTitle } from '@/components/page-title'
import { ErrorScreen, errorActionClassName } from '@/components/error-screen'
import { Notice } from '@/components/notice'
import { Button } from '@/components/ui/button'
import { useCurrentUser } from '@/features/auth/session'
import { isApiError } from '@/services/api-error'
import { formatDateTime, timeZoneLabel } from '@/lib/dates'
import { useIsDesktop } from '@/lib/use-media-query'
import type { UserRole } from '@/types/api'
import { CommentsSection } from './comments/comments-section'
import { TicketControls } from './controls/ticket-controls'
import { HistoryPanel } from './history/history-panel'
import { PriorityBadge, StatusBadge } from './ticket-badges'
import { parseTicketId, ticketDetailQuery } from './ticket-detail-query'
import type { TicketDetail } from './types'
import { listPath, viewLabelKey, viewsFor } from './views'

/**
 * Detalle de un ticket, solo lectura (RF-05). Diseño: lienzo, tablero TicketDetail.
 * Incluye los comentarios (E4-06), los controles de atención (E4-07) y el historial (E5-02).
 * En el celular, una sola columna (tablero Móvil-Detalle, E5-03).
 */
export function TicketDetailPage() {
  const user = useCurrentUser()
  const id = parseTicketId(useParams().ticketId)

  if (user === undefined) {
    return null
  }

  // Una dirección como /tickets/abc no puede ser un ticket: no se consulta la API.
  if (id === null) {
    return <TicketNotFound role={user.role} />
  }

  return <TicketDetailView id={id} role={user.role} userId={user.id} />
}

function TicketDetailView({ id, role, userId }: { id: number; role: UserRole; userId: number }) {
  const { t } = useTranslation()
  const ticket = useQuery(ticketDetailQuery(id))

  if (isApiError(ticket.error, 'notFound')) {
    return <TicketNotFound role={role} />
  }

  return (
    <div className="flex flex-col gap-5">
      <PageTitle
        title={
          ticket.isSuccess
            ? `${t('ticketDetail.title', { id })} · ${ticket.data.title}`
            : t('ticketDetail.title', { id })
        }
      />
      <Breadcrumb role={role} current={t('ticketDetail.title', { id })} />

      {ticket.isPending ? (
        <p aria-busy="true" className="text-sm text-muted-foreground">
          {t('ticketDetail.loading')}
        </p>
      ) : ticket.isError ? (
        <div className="flex flex-col items-start gap-3">
          <Notice tone="danger">{t('ticketDetail.loadError')}</Notice>
          <Button variant="outline" size="lg" onClick={() => void ticket.refetch()}>
            {t('actions.retry')}
          </Button>
        </div>
      ) : (
        <TicketContent ticket={ticket.data} role={role} userId={userId} />
      )}
    </div>
  )
}

function TicketContent({
  ticket,
  role,
  userId,
}: {
  ticket: TicketDetail
  role: UserRole
  userId: number
}) {
  const { t } = useTranslation()
  const isDesktop = useIsDesktop()

  const description = (
    <section
      aria-labelledby="ticket-description"
      className="flex flex-col gap-2.5 rounded-xl border border-border bg-card p-5 md:p-6"
    >
      <h2
        id="ticket-description"
        className="text-[13px] font-semibold tracking-wide text-muted-foreground uppercase"
      >
        {t('ticketDetail.description')}
      </h2>
      {/* Texto plano (RN-08): React escapa el HTML y pre-wrap conserva los saltos de línea. */}
      <p className="text-[15px] leading-relaxed break-words whitespace-pre-wrap text-[#23272e]">
        {ticket.description}
      </p>
    </section>
  )
  const comments = (
    <CommentsSection ticketId={ticket.id} userId={userId} canComment={ticket.can.comment} />
  )
  const details = <TicketDetails ticket={ticket} />
  const controls = <TicketControls ticket={ticket} role={role} userId={userId} />
  const history = ticket.can.view_history && <HistoryPanel ticketId={ticket.id} />
  const requesterNote = role === 'user' && (
    <section className="flex gap-3 rounded-xl bg-[#f3f6fd] px-[18px] py-4 text-[13px] leading-normal text-[#263a6b]">
      <Info aria-hidden="true" className="mt-px size-[18px] flex-none" />
      <span>{t('ticketDetail.requesterNote')}</span>
    </section>
  )

  return (
    <>
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-heading text-[15px] font-semibold text-muted-foreground">
            #{ticket.id}
          </span>
          <StatusBadge status={ticket.status} />
          <PriorityBadge
            priority={ticket.priority}
            label={t(`ticketDetail.priorityChip.${ticket.priority}`)}
          />
        </div>
        <h1 className="font-heading text-[24px] font-semibold tracking-tight text-balance md:text-[30px]">
          {ticket.title}
        </h1>
      </div>

      {isDesktop ? (
        <div className="flex flex-wrap items-start gap-6">
          <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-5">
            {description}
            {comments}
          </div>
          <aside className="flex max-w-[380px] min-w-0 flex-[1_1_300px] flex-col gap-4">
            {details}
            {controls}
            {history}
            {requesterNote}
          </aside>
        </div>
      ) : (
        // En el celular, primero lo que se usa para atender (los controles) y lo que se
        // consulta de un vistazo; el historial, que es largo, al final.
        <div className="flex flex-col gap-4">
          {controls}
          {details}
          {requesterNote}
          {description}
          {comments}
          {history}
        </div>
      )}
    </>
  )
}

function TicketDetails({ ticket }: { ticket: TicketDetail }) {
  const { t, i18n } = useTranslation()
  // La hora se toma una vez al montar: dibujar debe ser una función pura.
  const [now] = useState(() => new Date())
  const date = (iso: string | null) =>
    iso === null
      ? t('ticketDetail.notResolved')
      : formatDateTime(iso, i18n.language, { withYear: true })

  return (
    <section
      aria-labelledby="ticket-details"
      className="flex flex-col gap-3.5 rounded-xl border border-border bg-card p-5"
    >
      <h2 id="ticket-details" className="text-[15px] font-semibold">
        {t('ticketDetail.details')}
      </h2>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-3 text-sm">
        <Row label={t('tickets.columns.status')}>{t(`tickets.status.${ticket.status}`)}</Row>
        <Row label={t('tickets.columns.priority')}>{t(`tickets.priority.${ticket.priority}`)}</Row>
        <Row label={t('tickets.columns.assignee')}>
          {ticket.assignee === null ? (
            <span className="font-normal text-muted-foreground italic">
              {t('tickets.unassigned')}
            </span>
          ) : (
            ticket.assignee.name
          )}
        </Row>
        <Row label={t('tickets.columns.requester')}>{ticket.requester.name}</Row>
        <Row label={t('tickets.columns.created')} plain>
          <time dateTime={ticket.created_at}>{date(ticket.created_at)}</time>
        </Row>
        <Row label={t('ticketDetail.updated')} plain>
          <time dateTime={ticket.updated_at}>{date(ticket.updated_at)}</time>
        </Row>
        <Row label={t('ticketDetail.resolved')} plain>
          {ticket.resolved_at === null ? (
            date(null)
          ) : (
            <time dateTime={ticket.resolved_at}>{date(ticket.resolved_at)}</time>
          )}
        </Row>
      </dl>
      <span className="text-xs text-muted-foreground">
        {t('tickets.timeZone', { zone: timeZoneLabel(now, i18n.language) })}
      </span>
    </section>
  )
}

function Row({
  label,
  plain = false,
  children,
}: {
  label: string
  plain?: boolean
  children: ReactNode
}) {
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      {/* Las fechas no se parten en dos líneas: "29 nov 2026, 06:37" se lee de corrido. */}
      <dd className={plain ? 'whitespace-nowrap' : 'font-medium'}>{children}</dd>
    </>
  )
}

function Breadcrumb({ role, current }: { role: UserRole; current: string }) {
  const { t } = useTranslation()
  const homeView = viewsFor(role)[0]

  return (
    <nav aria-label={t('newTicket.breadcrumb')} className="flex items-center gap-2 text-[13px]">
      <Link to={listPath({ view: homeView, page: 1 }, role)} className="text-primary">
        {t(viewLabelKey(homeView, role))}
      </Link>
      <span aria-hidden="true" className="text-muted-foreground">
        /
      </span>
      <span aria-current="page" className="font-medium">
        {current}
      </span>
    </nav>
  )
}

/** Inexistente o fuera del ámbito visible: el mismo mensaje en ambos casos (RF-02). */
function TicketNotFound({ role }: { role: UserRole }) {
  const { t } = useTranslation()

  return (
    <ErrorScreen
      title={t('ticketDetail.notFound.title')}
      description={t('ticketDetail.notFound.description')}
      action={
        <Link
          to={listPath({ view: viewsFor(role)[0], page: 1 }, role)}
          className={errorActionClassName}
        >
          {t('ticketDetail.notFound.back')}
        </Link>
      }
    />
  )
}
