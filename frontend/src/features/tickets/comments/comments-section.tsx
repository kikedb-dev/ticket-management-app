import { zodResolver } from '@hookform/resolvers/zod'
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query'
import { Lock } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { z } from 'zod'
import { Notice } from '@/components/notice'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { formatDateTime } from '@/lib/dates'
import { initials } from '@/lib/initials'
import { charCount, formatNumber } from '@/lib/text'
import { cn } from '@/lib/utils'
import { isApiError } from '@/services/api-error'
import { ticketDetailKey } from '../ticket-detail-query'
import { clearDraft, readDraft, saveDraft } from './comment-draft'
import { commentsQuery, type TicketComment } from './comments-query'
import { usePostComment } from './use-post-comment'

/** Límite de RN-09: el mismo que valida el backend (StoreCommentRequest). */
const MAX_LENGTH = 5000

/**
 * Comentarios del ticket (RF-09). Diseño: lienzo, tablero TicketDetail.
 * El formulario aparece solo si la API lo permite (can.comment): nunca en tickets resueltos (RN-08).
 */
export function CommentsSection({
  ticketId,
  userId,
  canComment,
}: {
  ticketId: number
  userId: number
  canComment: boolean
}) {
  const { t } = useTranslation()
  const comments = useInfiniteQuery(commentsQuery(ticketId))
  // Texto que no se pudo publicar porque el ticket se resolvió mientras se escribía.
  const [lockedText, setLockedText] = useState<string | null>(null)
  const total = comments.data?.pages[0]?.meta.total ?? 0

  return (
    <section
      aria-labelledby="ticket-comments"
      className="flex flex-col overflow-hidden rounded-xl border border-border bg-card"
    >
      <div className="flex items-baseline justify-between px-6 pt-5 pb-2">
        <h2 id="ticket-comments" className="text-base font-semibold">
          {t('comments.title')}
        </h2>
        {comments.isSuccess && (
          <span className="text-[13px] text-muted-foreground">
            {t('comments.count', { count: total })}
          </span>
        )}
      </div>

      {comments.isPending ? (
        <p aria-busy="true" className="px-6 pt-3 pb-6 text-sm text-muted-foreground">
          {t('comments.loading')}
        </p>
      ) : comments.isError ? (
        <div className="flex flex-col items-start gap-3 px-6 pt-3 pb-6">
          <Notice tone="danger">{t('comments.loadError')}</Notice>
          <Button
            variant="outline"
            className="max-md:h-11 max-md:px-4"
            onClick={() => void comments.refetch()}
          >
            {t('actions.retry')}
          </Button>
        </div>
      ) : total === 0 ? (
        <p className="px-6 pt-3 pb-6 text-sm text-muted-foreground">{t('comments.empty')}</p>
      ) : (
        <>
          <ol className="flex flex-col px-6">
            {comments.data.pages
              .flatMap((page) => page.data)
              .map((comment) => (
                <CommentItem key={comment.id} comment={comment} />
              ))}
          </ol>
          {comments.hasNextPage && (
            <div className="px-6 py-4">
              <Button
                variant="outline"
                className="max-md:h-11 max-md:px-4"
                disabled={comments.isFetchingNextPage}
                onClick={() => void comments.fetchNextPage()}
              >
                {comments.isFetchingNextPage ? t('comments.loadingMore') : t('comments.showMore')}
              </Button>
            </div>
          )}
        </>
      )}

      {lockedText !== null ? (
        <div className="flex flex-col gap-3 border-t border-border bg-[#f6f7f9] px-6 py-4">
          <Notice tone="warning">{t('comments.resolvedWhileWriting')}</Notice>
          <blockquote className="rounded-lg border border-border bg-card px-3 py-2 text-sm whitespace-pre-wrap">
            {lockedText}
          </blockquote>
        </div>
      ) : canComment ? (
        <CommentForm ticketId={ticketId} userId={userId} onLocked={setLockedText} />
      ) : (
        <div className="flex items-center gap-2.5 border-t border-border bg-[#f6f7f9] px-6 py-4 text-[13px] text-[#3b414b]">
          <Lock aria-hidden="true" className="size-4" />
          <span>{t('comments.locked')}</span>
        </div>
      )}
    </section>
  )
}

function CommentItem({ comment }: { comment: TicketComment }) {
  const { t, i18n } = useTranslation()
  const isStaff = comment.author.role !== 'user'

  return (
    <li className="flex gap-3.5 border-b border-[#eef0f3] py-4 last:border-b-0">
      <span
        aria-hidden="true"
        className={cn(
          'grid size-[34px] flex-none place-items-center rounded-full text-xs font-bold',
          isStaff ? 'bg-[#e7eefd] text-[#1d3f9e]' : 'bg-[#eef0f3] text-[#3b414b]',
        )}
      >
        {initials(comment.author.name)}
      </span>
      <div className="flex min-w-0 flex-col gap-1">
        <div className="flex flex-wrap items-baseline gap-2">
          <span className="text-sm font-semibold">{comment.author.name}</span>
          <span className="text-xs text-muted-foreground">
            {t(`comments.roles.${comment.author.role}`)} ·{' '}
            <time dateTime={comment.created_at}>
              {formatDateTime(comment.created_at, i18n.language)}
            </time>
          </span>
        </div>
        {/* Texto plano (RN-08): React escapa el HTML y pre-wrap conserva los saltos de línea. */}
        <p className="text-sm leading-relaxed break-words whitespace-pre-wrap text-[#23272e]">
          {comment.body}
        </p>
      </div>
    </li>
  )
}

function CommentForm({
  ticketId,
  userId,
  onLocked,
}: {
  ticketId: number
  userId: number
  onLocked: (text: string) => void
}) {
  const { t, i18n } = useTranslation()
  const queryClient = useQueryClient()
  const postComment = usePostComment(ticketId)
  const [initialDraft] = useState(() => readDraft(userId, ticketId))
  const [draftRestored, setDraftRestored] = useState(initialDraft !== '')

  const schema = z.object({
    body: z
      .string()
      .superRefine((raw, context) => {
        const value = raw.trim()

        if (raw.length === 0) {
          context.addIssue({ code: 'custom', message: t('comments.validation.required') })
        } else if (value.length === 0) {
          context.addIssue({ code: 'custom', message: t('comments.validation.blank') })
        } else if (charCount(value) > MAX_LENGTH) {
          context.addIssue({ code: 'custom', message: t('comments.validation.tooLong') })
        }
      })
      .transform((raw) => raw.trim()),
  })

  const {
    control,
    register,
    handleSubmit,
    resetField,
    setError,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { body: initialDraft } })

  const body = useWatch({ control, name: 'body' })

  // Cada cambio se guarda como borrador, por si la sesión expira antes de publicar.
  useEffect(() => {
    saveDraft(userId, ticketId, body)
  }, [userId, ticketId, body])

  const onSubmit = handleSubmit(({ body: text }) => {
    postComment.mutate(text, {
      onSuccess: () => {
        clearDraft(userId, ticketId)
        // resetField y no reset: con React Compiler, reset() borra el registro del campo y la
        // pantalla no se vuelve a dibujar, así que el texto seguiría visible.
        resetField('body', { defaultValue: '' })
        setDraftRestored(false)
        toast.success(t('comments.published'))
      },
      onError: (error) => {
        const message = error.fieldErrors.body?.[0]

        if (message !== undefined) {
          setError('body', { type: 'server', message }, { shouldFocus: true })
        } else if (isApiError(error, 'forbidden')) {
          // El ticket se resolvió mientras se escribía: se muestra el texto para que no se pierda
          // y se recarga el detalle, que ahora dirá que el ticket no admite comentarios.
          clearDraft(userId, ticketId)
          onLocked(text)
          void queryClient.invalidateQueries({ queryKey: ticketDetailKey(ticketId) })
        }
      },
    })
  })

  const count = charCount(body.trim())
  // Ni un error de campo (se muestra bajo el campo) ni un 403 (se muestra como ticket resuelto).
  const unexpectedError =
    postComment.error !== null &&
    postComment.error.kind !== 'forbidden' &&
    postComment.error.fieldErrors.body === undefined
  const format = (value: number) => formatNumber(value, i18n.language)

  return (
    <form
      noValidate
      onSubmit={onSubmit}
      className="flex flex-col gap-2 border-t border-border bg-[#fafbfc] px-6 pt-5 pb-6"
    >
      {draftRestored && <Notice tone="info">{t('comments.draftRestored')}</Notice>}
      {unexpectedError && <Notice tone="danger">{t('comments.unexpected')}</Notice>}

      <div className="flex items-baseline justify-between">
        <Label htmlFor="comment-body" className="font-semibold">
          {t('comments.label')}
        </Label>
        <span
          id="comment-count"
          className={cn(
            'text-xs tabular-nums',
            count > MAX_LENGTH ? 'font-semibold text-destructive' : 'text-muted-foreground',
          )}
        >
          {t('newTicket.counter', { current: format(count), max: format(MAX_LENGTH) })}
        </span>
      </div>
      <Textarea
        id="comment-body"
        rows={3}
        placeholder={t('comments.placeholder')}
        className="min-h-[84px] bg-card leading-normal"
        aria-invalid={errors.body !== undefined}
        aria-describedby={`${errors.body ? 'comment-error' : 'comment-note'} comment-count`}
        {...register('body')}
      />
      {errors.body && (
        <p id="comment-error" className="text-[13px] text-destructive">
          {errors.body.message}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span id="comment-note" className="text-xs text-muted-foreground">
          {t('comments.note')}
        </span>
        <Button
          type="submit"
          size="lg"
          className="h-10 px-[18px] font-semibold max-md:h-11"
          disabled={postComment.isPending}
        >
          {postComment.isPending ? t('comments.submitting') : t('comments.submit')}
        </Button>
      </div>
    </form>
  )
}
