import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { useNavigate, useSearchParams } from 'react-router'
import { z } from 'zod'
import { PageTitle } from '@/components/page-title'
import { BrandMark } from '@/components/brand-mark'
import { Notice } from '@/components/notice'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { type ApiError, isApiError } from '@/services/api-error'
import { safeRedirect } from './sign-in-path'
import { formatSeconds, useCountdown } from './use-countdown'
import { useSignIn } from './use-sign-in'

/** Segundos de espera si el servidor no informa Retry-After en un 429. */
const DEFAULT_LOCKOUT_SECONDS = 60

/** Inicio de sesión (RF-01, RF-11). Diseño: lienzo, tableros Login, Login-Error y Login-Bloqueo. */
export function SignInPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const signIn = useSignIn()
  const lockout = useCountdown()

  // El esquema se arma con t() para que los mensajes salgan en el idioma activo.
  const schema = z.object({
    email: z
      .string()
      .trim()
      .min(1, { error: t('signIn.validation.emailRequired') })
      .pipe(z.email({ error: t('signIn.validation.emailInvalid') })),
    password: z.string().min(1, { error: t('signIn.validation.passwordRequired') }),
  })

  const {
    register,
    handleSubmit,
    resetField,
    setFocus,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  })

  const onSubmit = handleSubmit((credentials) => {
    signIn.mutate(credentials, {
      onSuccess: () => {
        void navigate(safeRedirect(searchParams.get('redirect')), { replace: true })
      },
      onError: (error) => {
        if (isApiError(error, 'validation')) {
          // Credenciales incorrectas: se vacía la contraseña y se deja lista para reescribirla.
          resetField('password')
          setFocus('password')
        }

        if (isApiError(error, 'tooManyRequests')) {
          lockout.start(error.retryAfter ?? DEFAULT_LOCKOUT_SECONDS)
        }
      },
    })
  })

  const locked = lockout.remaining > 0
  const invalidCredentials = isApiError(signIn.error, 'validation')
  const sessionExpired = searchParams.get('reason') === 'expired'

  return (
    <div className="flex min-h-svh items-center justify-center px-5 py-12">
      <main className="flex w-full max-w-[420px] flex-col gap-7">
        <PageTitle title={t('signIn.pageTitle')} />
        <div className="flex flex-col items-center gap-3.5 text-center">
          <BrandMark />
          <div className="flex flex-col gap-1.5">
            <h1 className="font-heading text-[26px] font-semibold">{t('app.name')}</h1>
            <p className="text-sm text-muted-foreground">{t('signIn.subtitle')}</p>
          </div>
        </div>

        <form
          noValidate
          onSubmit={onSubmit}
          className="flex flex-col gap-[18px] rounded-xl border border-border bg-card p-7"
        >
          {sessionExpired && signIn.error === null && (
            <Notice tone="info">{t('session.expired')}</Notice>
          )}
          <SignInError error={signIn.error} locked={locked} />

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="email" className="text-[13px] font-semibold">
              {t('signIn.email')}
            </Label>
            <Input
              id="email"
              type="email"
              autoComplete="username"
              placeholder={t('signIn.emailPlaceholder')}
              className="h-11 text-[15px]"
              aria-invalid={errors.email !== undefined}
              aria-describedby={errors.email ? 'email-error' : undefined}
              {...register('email')}
            />
            {errors.email && (
              <p id="email-error" className="text-[13px] text-destructive">
                {errors.email.message}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="password" className="text-[13px] font-semibold">
              {t('signIn.password')}
            </Label>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              className="h-11 text-[15px]"
              aria-invalid={errors.password !== undefined || invalidCredentials}
              aria-describedby={errors.password ? 'password-error' : undefined}
              {...register('password')}
            />
            {errors.password && (
              <p id="password-error" className="text-[13px] text-destructive">
                {errors.password.message}
              </p>
            )}
          </div>

          <Button
            type="submit"
            size="lg"
            className="h-[46px] text-[15px] font-semibold"
            disabled={signIn.isPending || locked}
          >
            {locked
              ? t('signIn.retryIn', { time: formatSeconds(lockout.remaining) })
              : signIn.isPending
                ? t('signIn.submitting')
                : t('signIn.submit')}
          </Button>
        </form>

        <p className="text-center text-[13px] leading-normal text-muted-foreground">
          {t('signIn.help')}
        </p>
      </main>
    </div>
  )
}

/** Aviso según la respuesta del servidor. El bloqueo desaparece cuando termina la espera. */
function SignInError({ error, locked }: { error: ApiError | null; locked: boolean }) {
  const { t } = useTranslation()

  if (error === null) {
    return null
  }

  if (isApiError(error, 'tooManyRequests')) {
    return locked ? (
      <Notice tone="warning">
        <strong className="font-semibold">{t('signIn.tooManyAttempts')}</strong>{' '}
        {t('signIn.tooManyAttemptsDetail')}
      </Notice>
    ) : null
  }

  return (
    <Notice tone="danger">
      {isApiError(error, 'validation') ? t('signIn.invalidCredentials') : t('signIn.unexpected')}
    </Notice>
  )
}
