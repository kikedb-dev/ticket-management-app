import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { buttonVariants } from '@/components/ui/button'
import { timeZoneLabel } from '@/lib/dates'
import { cn } from '@/lib/utils'
import type { Paginated } from '@/types/api'

// En el celular los botones miden 44 px de alto, el mínimo cómodo para el dedo (E5-03).
const pageButton = cn(
  buttonVariants({ variant: 'outline', size: 'lg' }),
  'h-9 px-3 text-[13px] max-md:h-11 max-md:px-4',
)

/**
 * Pie del listado: rango, zona horaria y paginación del servidor (RN-14).
 * Los botones son enlaces: cada página tiene su dirección, así "atrás" y recargar funcionan.
 */
export function TicketsPagination({
  meta,
  pathForPage,
}: {
  meta: Paginated<unknown>['meta']
  pathForPage: (page: number) => string
}) {
  const { t, i18n } = useTranslation()
  // La hora se toma una vez al montar: llamar a new Date() mientras React dibuja haría que el
  // resultado cambie entre un dibujo y otro (React exige que dibujar sea una función pura).
  const [now] = useState(() => new Date())
  const hasPrevious = meta.current_page > 1
  const hasNext = meta.current_page < meta.last_page

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3 text-[13px] text-muted-foreground">
      <span>
        {t('tickets.range', { from: meta.from ?? 0, to: meta.to ?? 0, count: meta.total })} ·{' '}
        {t('tickets.timeZone', { zone: timeZoneLabel(now, i18n.language) })}
      </span>
      <nav aria-label={t('tickets.pagination')} className="flex items-center gap-2">
        <PageLink enabled={hasPrevious} to={pathForPage(meta.current_page - 1)}>
          {t('tickets.previous')}
        </PageLink>
        <span className="tabular-nums">
          {t('tickets.page', { page: meta.current_page, pages: meta.last_page })}
        </span>
        <PageLink enabled={hasNext} to={pathForPage(meta.current_page + 1)}>
          {t('tickets.next')}
        </PageLink>
      </nav>
    </div>
  )
}

function PageLink({ enabled, to, children }: { enabled: boolean; to: string; children: string }) {
  if (!enabled) {
    return (
      <span aria-disabled="true" className={cn(pageButton, 'pointer-events-none opacity-50')}>
        {children}
      </span>
    )
  }

  return (
    <Link to={to} className={pageButton}>
      {children}
    </Link>
  )
}
