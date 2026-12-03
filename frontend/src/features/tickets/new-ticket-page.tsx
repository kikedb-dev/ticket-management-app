import { zodResolver } from '@hookform/resolvers/zod'
import { Info } from 'lucide-react'
import type { ReactNode } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { Trans, useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { z } from 'zod'
import { PageTitle } from '@/components/page-title'
import { Notice } from '@/components/notice'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useCurrentUser } from '@/features/auth/session'
import { isApiError } from '@/services/api-error'
import { charCount, formatNumber } from '@/lib/text'
import { cn } from '@/lib/utils'
import type { UserRole } from '@/types/api'
import { useCreateTicket } from './use-create-ticket'
import { listPath, viewLabelKey, viewsFor } from './views'

/** Límites de RN-09: los mismos que valida el backend (StoreTicketRequest). */
const LIMITS = {
  title: { min: 5, max: 150 },
  description: { min: 10, max: 10_000 },
} as const

type Field = keyof typeof LIMITS

/**
 * Campo de texto con límites, que acepta espacios en los extremos (el servidor los recorta)
 * pero no un texto compuesto solo por espacios.
 */
function limitedText(field: Field, messages: { length: string; blank: string }) {
  const { min, max } = LIMITS[field]

  return z
    .string()
    .superRefine((raw, context) => {
      const value = raw.trim()

      if (raw.length > 0 && value.length === 0) {
        context.addIssue({ code: 'custom', message: messages.blank })
      } else if (charCount(value) < min || charCount(value) > max) {
        context.addIssue({ code: 'custom', message: messages.length })
      }
    })
    .transform((raw) => raw.trim())
}

/** Crear un ticket (RF-03, RF-11). Diseño: lienzo, tablero Crear-ticket. */
export function NewTicketPage() {
  const user = useCurrentUser()

  if (user === undefined) {
    return null
  }

  return <NewTicketForm role={user.role} />
}

function NewTicketForm({ role }: { role: UserRole }) {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const createTicket = useCreateTicket()
  const homeView = viewsFor(role)[0]

  const schema = z.object({
    title: limitedText('title', {
      length: t('newTicket.validation.titleLength'),
      blank: t('newTicket.validation.titleBlank'),
    }),
    description: limitedText('description', {
      length: t('newTicket.validation.descriptionLength'),
      blank: t('newTicket.validation.descriptionBlank'),
    }),
  })

  const {
    control,
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { title: '', description: '' },
  })

  const [title, description] = useWatch({ control, name: ['title', 'description'] })

  const onSubmit = handleSubmit((input) => {
    createTicket.mutate(input, {
      onSuccess: (ticket) => {
        toast.success(
          t('newTicket.created', { id: ticket.id, view: t(viewLabelKey('mine', role)) }),
        )
        // replace: al volver atrás se llega al listado, no a un formulario ya enviado.
        void navigate(`/tickets/${ticket.id}`, { replace: true })
      },
      onError: (error) => {
        // Errores 422 del servidor: cada mensaje bajo su campo, ya traducido por la API.
        for (const field of Object.keys(LIMITS) as Field[]) {
          const message = error.fieldErrors[field]?.[0]
          if (message !== undefined) {
            setError(field, { type: 'server', message }, { shouldFocus: true })
          }
        }
      },
    })
  })

  const unexpectedError =
    createTicket.error !== null &&
    !(
      isApiError(createTicket.error, 'validation') &&
      Object.keys(createTicket.error.fieldErrors).some((field) => field in LIMITS)
    )

  const format = (value: number) => formatNumber(value, i18n.language)

  return (
    <div className="mx-auto flex max-w-[712px] flex-col gap-5">
      <nav aria-label={t('newTicket.breadcrumb')} className="flex items-center gap-2 text-[13px]">
        <Link to={listPath({ view: homeView, page: 1 }, role)} className="text-primary">
          {t(viewLabelKey(homeView, role))}
        </Link>
        <span aria-hidden="true" className="text-muted-foreground">
          /
        </span>
        <span aria-current="page" className="font-medium">
          {t('newTicket.title')}
        </span>
      </nav>

      <div className="flex flex-col gap-1.5">
        <PageTitle title={t('newTicket.title')} />
        <h1 className="font-heading text-[28px] font-semibold tracking-tight">
          {t('newTicket.title')}
        </h1>
        <p className="text-sm text-muted-foreground">{t('newTicket.subtitle')}</p>
      </div>

      <form
        noValidate
        onSubmit={onSubmit}
        className="flex flex-col gap-[22px] rounded-xl border border-border bg-card p-7"
      >
        {unexpectedError && <Notice tone="danger">{t('newTicket.unexpected')}</Notice>}

        <FieldBlock
          id="title"
          label={t('newTicket.titleLabel')}
          hint={t('newTicket.titleHint')}
          count={charCount(title.trim())}
          max={LIMITS.title.max}
          formatNumber={format}
          error={errors.title?.message}
        >
          {(describedBy) => (
            <Input
              id="title"
              className="h-11 text-[15px]"
              aria-invalid={errors.title !== undefined}
              aria-describedby={describedBy}
              {...register('title')}
            />
          )}
        </FieldBlock>

        <FieldBlock
          id="description"
          label={t('newTicket.descriptionLabel')}
          hint={t('newTicket.descriptionHint')}
          count={charCount(description.trim())}
          max={LIMITS.description.max}
          formatNumber={format}
          error={errors.description?.message}
        >
          {(describedBy) => (
            <Textarea
              id="description"
              rows={9}
              className="min-h-[220px] text-[15px] leading-relaxed [field-sizing:fixed]"
              aria-invalid={errors.description !== undefined}
              aria-describedby={describedBy}
              {...register('description')}
            />
          )}
        </FieldBlock>

        <div className="flex items-start gap-3 rounded-lg bg-[#f3f6fd] px-4 py-3.5 text-[13px] leading-normal text-[#263a6b]">
          <Info aria-hidden="true" className="mt-px size-[18px] flex-none" />
          <span>
            <Trans i18nKey="newTicket.defaults" components={{ strong: <strong /> }} />
          </span>
        </div>

        <div className="flex flex-wrap justify-end gap-3 pt-1">
          <Link
            to={listPath({ view: homeView, page: 1 }, role)}
            className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'h-11 px-[18px]')}
          >
            {t('newTicket.cancel')}
          </Link>
          <Button
            type="submit"
            size="lg"
            className="h-11 px-5 font-semibold"
            disabled={createTicket.isPending}
          >
            {createTicket.isPending ? t('newTicket.submitting') : t('newTicket.submit')}
          </Button>
        </div>
      </form>
    </div>
  )
}

/** Etiqueta, contador, campo, ayuda y error, con los id que los lectores de pantalla enlazan. */
function FieldBlock({
  id,
  label,
  hint,
  count,
  max,
  formatNumber,
  error,
  children,
}: {
  id: Field
  label: string
  hint: string
  count: number
  max: number
  formatNumber: (value: number) => string
  error: string | undefined
  children: (describedBy: string) => ReactNode
}) {
  const { t } = useTranslation()
  // Si hay error, reemplaza a la ayuda: los lectores de pantalla leen el error y el contador.
  const describedBy = `${error ? `${id}-error` : `${id}-hint`} ${id}-count`

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <Label htmlFor={id} className="font-semibold">
          {label}
        </Label>
        <span
          id={`${id}-count`}
          className={cn(
            'text-xs tabular-nums',
            count > max ? 'font-semibold text-destructive' : 'text-muted-foreground',
          )}
        >
          {t('newTicket.counter', { current: formatNumber(count), max: formatNumber(max) })}
        </span>
      </div>
      {children(describedBy)}
      {error ? (
        <p id={`${id}-error`} className="text-[13px] text-destructive">
          {error}
        </p>
      ) : (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  )
}
