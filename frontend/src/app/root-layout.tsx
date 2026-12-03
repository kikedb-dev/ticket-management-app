import { useTranslation } from 'react-i18next'
import { Outlet, useNavigation } from 'react-router'
import { Toaster } from '@/components/toaster'

/**
 * Raíz de todas las pantallas. Mientras una navegación espera a su loader (por ejemplo, al ir
 * al inicio de sesión se consulta si hay sesión), muestra una barra fina arriba: sin ella, un
 * clic parecería no hacer nada hasta que la API responda.
 */
export function RootLayout() {
  const { t } = useTranslation()
  const navigation = useNavigation()

  return (
    <>
      {navigation.state === 'loading' && (
        <div
          role="progressbar"
          aria-label={t('app.loading')}
          className="fixed inset-x-0 top-0 z-50 h-0.5 animate-pulse bg-primary"
        />
      )}
      <Outlet />
      <Toaster />
    </>
  )
}
