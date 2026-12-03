import { useTranslation } from 'react-i18next'
import { Link, Outlet } from 'react-router'
import { BrandMark } from '@/components/brand-mark'
import { useCurrentUser } from '@/features/auth/session'
import { HOME_PATH } from '@/features/auth/sign-in-path'
import { useIsDesktop } from '@/lib/use-media-query'
import type { User } from '@/types/api'
import { LanguageSwitcher } from './language-switcher'
import { MobileMenu } from './mobile-menu'
import { AccountIdentity, SignOutButton, ViewTabs } from './navigation'

/**
 * Estructura de la zona privada: barra superior y contenido de la ruta.
 * Diseño: lienzo, componente Barra superior, con el selector de idioma (E4-08).
 * En el celular la barra muestra solo la marca y el botón ☰ (tablero Móvil-Listado, E5-03).
 */
export function AppLayout() {
  const { t } = useTranslation()
  const user = useCurrentUser()
  const isDesktop = useIsDesktop()

  return (
    <div className="min-h-svh">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-2.5 sm:px-8">
          <div className="flex flex-wrap items-center gap-x-7 gap-y-2">
            <Link to={HOME_PATH} className="flex items-center gap-2.5">
              <BrandMark size="sm" />
              <span className="font-heading text-[17px] font-semibold">{t('app.name')}</span>
            </Link>
            {user !== undefined && isDesktop && <ViewTabs role={user.role} />}
          </div>
          {user !== undefined &&
            (isDesktop ? <AccountMenu user={user} /> : <MobileMenu user={user} />)}
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-8 md:py-8">
        <Outlet />
      </main>
    </div>
  )
}

function AccountMenu({ user }: { user: User }) {
  return (
    <div className="flex flex-wrap items-center gap-3.5">
      <LanguageSwitcher />
      <AccountIdentity user={user} />
      <SignOutButton />
    </div>
  )
}
