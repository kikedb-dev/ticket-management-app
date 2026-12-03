import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import type { TicketPriority, TicketStatus } from './types'

// Colores del lienzo de diseño (tablero Main). El texto oscuro sobre fondo claro cumple
// contraste AA; el color nunca es la única señal, porque la etiqueta siempre lleva texto.
const chip =
  'inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold whitespace-nowrap'

const statusStyles: Record<TicketStatus, { chip: string; dot: string }> = {
  open: { chip: 'bg-[#e7eefd] text-[#1d3f9e]', dot: 'bg-[#1f4fd1]' },
  in_progress: { chip: 'bg-[#fdf0da] text-[#7a4300]', dot: 'bg-[#c77700]' },
  resolved: { chip: 'bg-[#e2f3e8] text-[#1b6436]', dot: 'bg-[#2e8b57]' },
}

const priorityStyles: Record<TicketPriority, string> = {
  high: 'bg-[#fce9e7] text-[#a1261b]',
  medium: 'bg-[#eef0f3] text-[#3b414b]',
  low: 'bg-white text-[#545b66] ring-1 ring-inset ring-[#cdd2da]',
}

export function StatusBadge({ status }: { status: TicketStatus }) {
  const { t } = useTranslation()
  const style = statusStyles[status]

  return (
    <span className={cn(chip, style.chip)}>
      <span aria-hidden="true" className={cn('size-[7px] rounded-full', style.dot)} />
      {t(`tickets.status.${status}`)}
    </span>
  )
}

/** label permite otro texto para la misma etiqueta, por ejemplo "Prioridad media" en el detalle. */
export function PriorityBadge({ priority, label }: { priority: TicketPriority; label?: string }) {
  const { t } = useTranslation()

  return (
    <span className={cn(chip, priorityStyles[priority])}>
      {label ?? t(`tickets.priority.${priority}`)}
    </span>
  )
}
