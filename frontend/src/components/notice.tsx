import { CircleAlert, Clock, Info, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

type NoticeTone = 'danger' | 'warning' | 'info'

const tones: Record<NoticeTone, { icon: LucideIcon; className: string }> = {
  danger: { icon: CircleAlert, className: 'bg-danger-soft text-danger-strong' },
  warning: { icon: Clock, className: 'bg-warning-soft text-warning-strong' },
  info: { icon: Info, className: 'bg-accent text-accent-foreground' },
}

/**
 * Aviso dentro de una pantalla o formulario. Los errores usan role="alert" para que un lector
 * de pantalla los anuncie apenas aparecen; la información usa role="status", más discreto.
 */
export function Notice({ tone, children }: { tone: NoticeTone; children: ReactNode }) {
  const { icon: Icon, className } = tones[tone]

  return (
    <div
      role={tone === 'info' ? 'status' : 'alert'}
      className={cn('flex gap-2.5 rounded-lg px-3.5 py-3 text-[13px] leading-normal', className)}
    >
      <Icon aria-hidden="true" className="mt-px size-[18px] flex-none" />
      <span>{children}</span>
    </div>
  )
}
