import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'

/** Inicio de sesión. Provisional: el formulario llega en E4-02. */
export function SignInPage() {
  const { t } = useTranslation()
  const [searchParams] = useSearchParams()
  const expired = searchParams.get('reason') === 'expired'

  return (
    <main className="mx-auto flex min-h-svh max-w-sm flex-col justify-center gap-4 px-4">
      <h1 className="font-heading text-2xl font-semibold">{t('signIn.title')}</h1>
      {expired && (
        <p role="status" className="rounded-md border border-border bg-accent px-3 py-2 text-sm">
          {t('session.expired')}
        </p>
      )}
      <p className="text-muted-foreground">{t('signIn.pending')}</p>
    </main>
  )
}
