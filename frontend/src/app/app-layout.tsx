import { useTranslation } from 'react-i18next'
import { Link, Outlet } from 'react-router'
import { useCurrentUser } from '@/features/auth/session'
import { HOME_PATH } from '@/features/auth/sign-in-path'

/** Estructura de la zona privada: barra superior con la cuenta actual y el contenido de la ruta. */
export function AppLayout() {
  const { t } = useTranslation()
  const user = useCurrentUser()

  return (
    <div className="min-h-svh">
      <header className="border-b border-border bg-card">
        <nav
          aria-label={t('app.mainNavigation')}
          className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4"
        >
          <Link to={HOME_PATH} className="font-heading text-lg font-semibold">
            {t('app.name')}
          </Link>
          {user !== undefined && (
            <div className="flex items-center gap-2 text-sm">
              <span className="font-medium">{user.name}</span>
              <span className="rounded-md bg-secondary px-2 py-0.5 text-xs text-muted-foreground">
                {t(`roles.${user.role}`)}
              </span>
            </div>
          )}
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  )
}
