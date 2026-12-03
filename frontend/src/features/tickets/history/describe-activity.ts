import type { TFunction } from 'i18next'
import type { TicketActivity } from './activities-query'

/**
 * Frase de un evento, sin el nombre de quien actuó (que la pantalla muestra en negrita antes).
 * Ejemplo: "cambió el estado de Abierto a En progreso".
 *
 * El switch sobre "event" es exhaustivo: si la API agregara un tipo de evento nuevo,
 * TypeScript marcaría este archivo hasta que se le dé su frase.
 */
export function describeActivity(activity: TicketActivity, t: TFunction): string {
  switch (activity.event) {
    case 'created':
      return t('history.events.created')

    case 'assignee_changed': {
      const { from, to } = activity.changes

      if (from === null && to !== null) {
        return t('history.events.assigned', { to: to.name })
      }
      if (from !== null && to === null) {
        return t('history.events.unassigned', { from: from.name })
      }
      return t('history.events.reassigned', { from: from?.name ?? '—', to: to?.name ?? '—' })
    }

    case 'status_changed':
      return t('history.events.status', {
        from: t(`tickets.status.${activity.changes.from}`),
        to: t(`tickets.status.${activity.changes.to}`),
      })

    case 'priority_changed':
      return t('history.events.priority', {
        from: t(`tickets.priority.${activity.changes.from}`),
        to: t(`tickets.priority.${activity.changes.to}`),
      })
  }
}
