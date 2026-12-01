import { useTranslation } from 'react-i18next'

/** Listado de tickets. Provisional: el listado real llega en E4-03. */
export function TicketsPage() {
  const { t } = useTranslation()

  return (
    <section className="flex flex-col gap-2">
      <h1 className="font-heading text-2xl font-semibold">{t('tickets.title')}</h1>
      <p className="text-muted-foreground">{t('tickets.pending')}</p>
    </section>
  )
}
