import { useTranslation } from 'react-i18next'

/**
 * Se muestra en la primera carga, mientras se verifica la sesión. Sin esto la página
 * quedaría en blanco hasta que la API responda.
 */
export function LoadingScreen() {
  const { t } = useTranslation()

  return (
    <div role="status" className="flex min-h-svh items-center justify-center text-muted-foreground">
      {t('app.loading')}
    </div>
  )
}
