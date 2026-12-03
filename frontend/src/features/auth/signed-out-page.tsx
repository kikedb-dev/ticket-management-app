import { Check } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { PageTitle } from '@/components/page-title'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { SIGN_IN_PATH } from './sign-in-path'

/** Confirmación después de cerrar sesión. Diseño: lienzo, tablero Sesion-Cerrada. */
export function SignedOutPage() {
  const { t } = useTranslation()

  return (
    <div className="flex min-h-svh items-center justify-center px-5 py-12">
      <main className="flex w-full max-w-[420px] flex-col items-center gap-5 rounded-xl border border-border bg-card px-7 py-9 text-center">
        <span
          aria-hidden="true"
          className="grid size-[52px] place-items-center rounded-full bg-success-soft text-success"
        >
          <Check className="size-[26px]" strokeWidth={2.2} />
        </span>
        <div className="flex flex-col gap-2">
          <PageTitle title={t('signOut.doneTitle')} />
          <h1 className="font-heading text-2xl font-semibold">{t('signOut.doneTitle')}</h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {t('signOut.doneDescription')}
          </p>
        </div>
        <Link
          to={SIGN_IN_PATH}
          className={cn(
            buttonVariants({ size: 'lg' }),
            'h-[46px] w-full text-[15px] font-semibold',
          )}
        >
          {t('signOut.signInAgain')}
        </Link>
      </main>
    </div>
  )
}
