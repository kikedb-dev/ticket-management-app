import { LogOut } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useSearchParams } from 'react-router'
import { Button } from '@/components/ui/button'
import { HOME_PATH } from '@/features/auth/sign-in-path'
import { useSignOut } from '@/features/auth/use-sign-out'
import { listPath, parseListParams, viewLabelKey, viewsFor } from '@/features/tickets/views'
import { initials } from '@/lib/initials'
import { cn } from '@/lib/utils'
import type { User, UserRole } from '@/types/api'

/**
 * Piezas de la barra superior que se usan en dos lugares: en la barra (escritorio) y dentro
 * del menú lateral (celular). Se escriben una vez y cada lugar decide cómo ordenarlas.
 */

/**
 * Pestañas del listado según el rol: "Todos los tickets", "Asignados a mí", "Mis tickets"...
 * En el menú del celular van una debajo de otra (vertical) y avisan al elegir una
 * (onNavigate), para que el menú se cierre.
 */
export function ViewTabs({
  role,
  vertical = false,
  onNavigate,
}: {
  role: UserRole
  vertical?: boolean
  onNavigate?: () => void
}) {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const [searchParams] = useSearchParams()
  const current = pathname === HOME_PATH ? parseListParams(searchParams, role).view : null

  return (
    <nav
      aria-label={t('app.mainNavigation')}
      className={cn('flex gap-1', vertical ? 'flex-col' : 'flex-wrap')}
    >
      {viewsFor(role).map((view) => {
        const active = view === current

        return (
          <Link
            key={view}
            to={listPath({ view, page: 1 }, role)}
            aria-current={active ? 'page' : undefined}
            onClick={onNavigate}
            className={cn(
              'inline-flex items-center rounded-lg px-3 text-sm',
              vertical ? 'h-11' : 'h-9',
              active
                ? 'bg-accent font-semibold text-accent-foreground'
                : 'font-medium text-[#3b414b] hover:bg-muted',
            )}
          >
            {t(viewLabelKey(view, role))}
          </Link>
        )
      })}
    </nav>
  )
}

/** Iniciales, nombre y rol de la cuenta. */
export function AccountIdentity({ user }: { user: User }) {
  const { t } = useTranslation()

  return (
    <div className="flex items-center gap-2.5">
      <span
        aria-hidden="true"
        className="grid size-8 place-items-center rounded-full bg-accent text-xs font-bold text-accent-foreground"
      >
        {initials(user.name)}
      </span>
      <div className="flex flex-col leading-tight">
        <span className="text-sm font-semibold">{user.name}</span>
        <span className="text-xs text-muted-foreground">{t(`roles.${user.role}`)}</span>
      </div>
    </div>
  )
}

/** Botón "Cerrar sesión" con su aviso de error. fullWidth lo estira (menú del celular). */
export function SignOutButton({ fullWidth = false }: { fullWidth?: boolean }) {
  const { t } = useTranslation()
  const signOut = useSignOut()

  return (
    <>
      <Button
        variant="outline"
        size="lg"
        className={cn('px-3 text-[13px]', fullWidth ? 'h-11 w-full' : 'h-9')}
        disabled={signOut.isPending}
        onClick={() => signOut.mutate()}
      >
        <LogOut aria-hidden="true" />
        {signOut.isPending ? t('signOut.pending') : t('signOut.action')}
      </Button>
      {signOut.isError && (
        <p role="alert" className="w-full text-[13px] text-destructive sm:w-auto">
          {t('signOut.failed')}
        </p>
      )}
    </>
  )
}
