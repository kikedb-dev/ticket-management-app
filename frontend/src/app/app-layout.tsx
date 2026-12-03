import { LogOut } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, Outlet, useLocation, useSearchParams } from 'react-router'
import { BrandMark } from '@/components/brand-mark'
import { Button } from '@/components/ui/button'
import { useCurrentUser } from '@/features/auth/session'
import { HOME_PATH } from '@/features/auth/sign-in-path'
import { useSignOut } from '@/features/auth/use-sign-out'
import { listPath, parseListParams, viewLabelKey, viewsFor } from '@/features/tickets/views'
import { initials } from '@/lib/initials'
import { cn } from '@/lib/utils'
import type { User, UserRole } from '@/types/api'
import { LanguageSwitcher } from './language-switcher'

/**
 * Estructura de la zona privada: barra superior y contenido de la ruta.
 * Diseño: lienzo, componente Barra superior, con el selector de idioma (E4-08).
 */
export function AppLayout() {
  const { t } = useTranslation()
  const user = useCurrentUser()

  return (
    <div className="min-h-svh">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-2.5 sm:px-8">
          <div className="flex flex-wrap items-center gap-x-7 gap-y-2">
            <Link to={HOME_PATH} className="flex items-center gap-2.5">
              <BrandMark size="sm" />
              <span className="font-heading text-[17px] font-semibold">{t('app.name')}</span>
            </Link>
            {user !== undefined && <ViewTabs role={user.role} />}
          </div>
          {user !== undefined && <AccountMenu user={user} />}
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
        <Outlet />
      </main>
    </div>
  )
}

/** Pestañas del listado según el rol: "Todos los tickets", "Asignados a mí", "Mis tickets"... */
function ViewTabs({ role }: { role: UserRole }) {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const [searchParams] = useSearchParams()
  const current = pathname === HOME_PATH ? parseListParams(searchParams, role).view : null

  return (
    <nav aria-label={t('app.mainNavigation')} className="flex flex-wrap gap-1">
      {viewsFor(role).map((view) => {
        const active = view === current

        return (
          <Link
            key={view}
            to={listPath({ view, page: 1 }, role)}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'inline-flex h-9 items-center rounded-lg px-3 text-sm',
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

function AccountMenu({ user }: { user: User }) {
  const { t } = useTranslation()
  const signOut = useSignOut()

  return (
    <div className="flex flex-wrap items-center gap-3.5">
      <LanguageSwitcher />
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
      <Button
        variant="outline"
        size="lg"
        className="h-9 px-3 text-[13px]"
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
    </div>
  )
}
