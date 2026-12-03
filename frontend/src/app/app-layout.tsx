import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Outlet, useLocation } from 'react-router'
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
 *
 * Accesibilidad (E5-04): un enlace "Saltar al contenido" es lo primero al pulsar Tab, y al
 * cambiar de pantalla el foco pasa al contenido principal.
 */
export function AppLayout() {
  const { t } = useTranslation()
  const user = useCurrentUser()
  const isDesktop = useIsDesktop()
  const main = useRef<HTMLElement>(null)
  const { pathname } = useLocation()
  const shownPath = useRef(pathname)

  // En una aplicación de una sola página el navegador no recarga al cambiar de pantalla, así que
  // el foco se queda en el enlace que se usó, que quizás ya no existe. Quien navega con teclado
  // o lector de pantalla no se enteraría del cambio: se lleva el foco al contenido nuevo.
  // Solo cuenta la ruta (pathname): filtrar o paginar cambia la dirección, pero no la pantalla,
  // y mover el foco sacaría a la persona del campo de búsqueda mientras escribe.
  // Es un efecto porque mover el foco es tocar el navegador, algo externo a React.
  useEffect(() => {
    if (shownPath.current !== pathname) {
      shownPath.current = pathname
      main.current?.focus()
    }
  }, [pathname])

  return (
    <div className="min-h-svh">
      {/* Oculto hasta recibir el foco. Se evita la navegación por "#": se mueve el foco directo. */}
      <a
        href="#main-content"
        onClick={(event) => {
          event.preventDefault()
          main.current?.focus()
        }}
        className="sr-only rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50"
      >
        {t('app.skipToContent')}
      </a>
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
      {/* tabIndex={-1}: puede recibir el foco desde el código, pero no al pulsar Tab. */}
      <main
        ref={main}
        id="main-content"
        tabIndex={-1}
        className="mx-auto max-w-6xl px-4 py-6 outline-none sm:px-8 md:py-8"
      >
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
