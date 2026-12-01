import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router'

/** Detalle de un ticket. Provisional: el detalle real llega en E4-05. */
export function TicketDetailPage() {
  const { t } = useTranslation()
  const { ticketId } = useParams()

  return (
    <section className="flex flex-col gap-2">
      <h1 className="font-heading text-2xl font-semibold">
        {t('tickets.detailTitle', { id: ticketId })}
      </h1>
      <p className="text-muted-foreground">{t('tickets.detailPending')}</p>
    </section>
  )
}
