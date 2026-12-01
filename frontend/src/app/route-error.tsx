import { useTranslation } from 'react-i18next'
import { isRouteErrorResponse, Link, useRevalidator, useRouteError } from 'react-router'
import { ErrorScreen, errorActionClassName } from '@/components/error-screen'
import { HOME_PATH } from '@/features/auth/sign-in-path'
import { isApiError } from '@/services/api-error'

/**
 * Se muestra cuando un loader o una pantalla falla. Distingue inexistente, prohibido e
 * inesperado (RF-12). La sesión perdida no llega aquí: la resuelve app/query-client.ts.
 */
export function RouteError() {
  const error = useRouteError()
  const { t } = useTranslation()
  const revalidator = useRevalidator()

  if (isApiError(error, 'notFound') || (isRouteErrorResponse(error) && error.status === 404)) {
    return <NotFoundScreen />
  }

  if (isApiError(error, 'forbidden')) {
    return (
      <ErrorScreen
        title={t('errors.forbidden.title')}
        description={t('errors.forbidden.description')}
        action={
          <Link to={HOME_PATH} className={errorActionClassName}>
            {t('actions.backToTickets')}
          </Link>
        }
      />
    )
  }

  return (
    <ErrorScreen
      title={t('errors.unexpected.title')}
      description={t('errors.unexpected.description')}
      action={
        <button
          type="button"
          className={errorActionClassName}
          onClick={() => void revalidator.revalidate()}
        >
          {t('actions.retry')}
        </button>
      }
    />
  )
}

/** También se usa como ruta comodín para direcciones que no existen. */
export function NotFoundScreen() {
  const { t } = useTranslation()

  return (
    <ErrorScreen
      title={t('errors.notFound.title')}
      description={t('errors.notFound.description')}
      action={
        <Link to={HOME_PATH} className={errorActionClassName}>
          {t('actions.backToTickets')}
        </Link>
      }
    />
  )
}
