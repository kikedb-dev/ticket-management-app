import { Ticket } from 'lucide-react'
import { cn } from '@/lib/utils'

/** Ícono de la aplicación: un ticket blanco sobre un cuadrado oscuro (lienzo de diseño). */
export function BrandMark({ size = 'md' }: { size?: 'sm' | 'md' }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'grid place-items-center bg-brand text-white',
        size === 'sm' ? 'size-8 rounded-lg' : 'size-11 rounded-xl',
      )}
    >
      <Ticket className={size === 'sm' ? 'size-4' : 'size-5'} />
    </span>
  )
}
