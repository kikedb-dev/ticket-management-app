import { useInfiniteQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Notice } from '@/components/notice'
import { Button } from '@/components/ui/button'
import { formatDateTime } from '@/lib/dates'
import { activitiesQuery } from './activities-query'
import { describeActivity } from './describe-activity'

/**
 * Historial del ticket para administradores (RF-14). Diseño: lienzo, tablero TicketDetail.
 * Se muestra solo si la API lo permite (can.view_history).
 */
export function HistoryPanel({ ticketId }: { ticketId: number }) {
  const { t, i18n } = useTranslation()
  const activities = useInfiniteQuery(activitiesQuery(ticketId))

  return (
    <section
      aria-labelledby="ticket-history"
      className="flex flex-col gap-3.5 rounded-xl border border-border bg-card p-5"
    >
      <h2 id="ticket-history" className="text-[15px] font-semibold">
        {t('history.title')}
      </h2>

      {activities.isPending ? (
        <p aria-busy="true" className="text-[13px] text-muted-foreground">
          {t('history.loading')}
        </p>
      ) : activities.isError ? (
        <div className="flex flex-col items-start gap-2.5">
          <Notice tone="danger">{t('history.loadError')}</Notice>
          <Button
            variant="outline"
            className="max-md:h-11 max-md:px-4"
            onClick={() => void activities.refetch()}
          >
            {t('actions.retry')}
          </Button>
        </div>
      ) : (
        <>
          <ol className="flex flex-col">
            {activities.data.pages
              .flatMap((page) => page.data)
              .map((activity) => (
                <li key={activity.id} className="flex gap-3 pb-3.5 last:pb-0">
                  <span
                    aria-hidden="true"
                    className="mt-1.5 size-[9px] flex-none rounded-full bg-card shadow-[inset_0_0_0_2px_#8a9099]"
                  />
                  <div className="flex flex-col gap-0.5 text-[13px] leading-snug">
                    <span>
                      <strong className="font-semibold">{activity.actor.name}</strong>{' '}
                      {describeActivity(activity, t)}
                    </span>
                    <time dateTime={activity.created_at} className="text-xs text-muted-foreground">
                      {formatDateTime(activity.created_at, i18n.language, { withYear: true })}
                    </time>
                  </div>
                </li>
              ))}
          </ol>
          {activities.hasNextPage && (
            <Button
              variant="outline"
              className="self-start max-md:h-11 max-md:px-4"
              disabled={activities.isFetchingNextPage}
              onClick={() => void activities.fetchNextPage()}
            >
              {activities.isFetchingNextPage ? t('history.loadingMore') : t('history.showMore')}
            </Button>
          )}
        </>
      )}
    </section>
  )
}
