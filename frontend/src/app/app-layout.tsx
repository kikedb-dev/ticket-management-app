import { LogOut } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, Outlet } from 'react-router'
import { BrandMark } from '@/components/brand-mark'
import { Button } from '@/components/ui/button'
import { useCurrentUser } from '@/features/auth/session'
import { HOME_PATH } from '@/features/auth/sign-in-path'
import { useSignOut } from '@/features/auth/use-sign-out'
import { initials } from '@/lib/initials'
import type { User } from '@/types/api'

/**
 * Estructura de la zona privada: barra superior y contenido de la ruta.
 * Diseño: lienzo, componente Barra superior. La navegación por rol llega en E4-03 y el
 * selector de idioma en E4-06.
 */
export function AppLayout() {
  const { t } = useTranslation()
  const user = useCurrentUser()

  return (
    <div className="min-h-svh">
      <header className="border-b border-border bg-card">
        <nav
          aria-label={t('app.mainNavigation')}
          className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-2.5 sm:px-8"
        >
          <Link to={HOME_PATH} className="flex items-center gap-2.5">
            <BrandMark size="sm" />
            <span className="font-heading text-[17px] font-semibold">{t('app.name')}</span>
          </Link>
          {user !== undefined && <AccountMenu user={user} />}
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
        <Outlet />
      </main>
    </div>
  )
}

function AccountMenu({ user }: { user: User }) {
  const { t } = useTranslation()
  const signOut = useSignOut()

  return (
    <div className="flex flex-wrap items-center gap-3.5">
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
