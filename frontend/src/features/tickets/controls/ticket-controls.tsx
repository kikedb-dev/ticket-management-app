import { useQuery, useQueryClient } from '@tanstack/react-query'
import { type ReactNode, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Notice } from '@/components/notice'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import type { UserRole } from '@/types/api'
import { ticketDetailKey } from '../ticket-detail-query'
import type { TicketDetail, TicketPriority, TicketStatus } from '../types'
import { assigneesQuery } from './assignees-query'
import { ConfirmDialog } from './confirm-dialog'
import { type TicketChangeRequest, useTicketChange } from './use-ticket-change'

type Problem = 'conflict' | 'forbidden' | 'unexpected' | { message: string }

/** Aplica un cambio y muestra el resultado: aviso flotante o el problema que respondió la API. */
type RunChange = (request: TicketChangeRequest, successMessage: string) => void

/**
 * Controles de atención del detalle (RF-06 a RF-08). Diseño: lienzo, tableros TicketDetail y
 * Confirmaciones.
 *
 * - El agente responsable ve el panel "Atención"; el administrador, el panel "Gestión".
 * - Cada acción aparece habilitada solo si la API la permite (objeto "can"); el servidor
 *   vuelve a verificar todo.
 */
export function TicketControls({
  ticket,
  role,
  userId,
}: {
  ticket: TicketDetail
  role: UserRole
  userId: number
}) {
  const isAssignedAgent = role === 'agent' && ticket.assignee?.id === userId

  if (role !== 'admin' && !isAssignedAgent) {
    return null
  }

  return <ControlsWithFeedback ticket={ticket} isAdmin={role === 'admin'} />
}

function ControlsWithFeedback({ ticket, isAdmin }: { ticket: TicketDetail; isAdmin: boolean }) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const change = useTicketChange(ticket.id)
  const [problem, setProblem] = useState<Problem | null>(null)

  const refreshTicket = () =>
    queryClient.invalidateQueries({ queryKey: ticketDetailKey(ticket.id) })

  const run: RunChange = (request, successMessage) => {
    setProblem(null)
    // La versión es la del ticket que la persona está viendo (DEC-011).
    change.mutate(
      { ...request, version: ticket.version },
      {
        onSuccess: () => toast.success(successMessage),
        onError: (error) => {
          switch (error.kind) {
            case 'conflict':
              setProblem('conflict')
              break
            case 'forbidden':
              // Por ejemplo, al agente lo reasignaron: se recarga para mostrar lo vigente.
              setProblem('forbidden')
              void refreshTicket()
              break
            case 'validation':
              // Regla de negocio (422): el servidor envía el motivo ya traducido.
              setProblem({ message: Object.values(error.fieldErrors)[0]?.[0] ?? error.message })
              break
            case 'unauthenticated':
            case 'sessionExpired':
              // La sesión perdida la resuelve app/query-client.ts.
              break
            default:
              setProblem('unexpected')
          }
        },
      },
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {problem === 'conflict' && (
        <div className="flex flex-col gap-2.5">
          <Notice tone="warning">
            <strong className="font-semibold">{t('controls.conflict.title')}</strong>{' '}
            {t('controls.conflict.detail')}
          </Notice>
          <Button
            variant="outline"
            size="lg"
            className="h-11 font-semibold"
            onClick={() => {
              setProblem(null)
              void refreshTicket()
            }}
          >
            {t('controls.conflict.refresh')}
          </Button>
        </div>
      )}
      {problem === 'forbidden' && <Notice tone="warning">{t('controls.forbidden')}</Notice>}
      {problem === 'unexpected' && <Notice tone="danger">{t('controls.unexpected')}</Notice>}
      {typeof problem === 'object' && problem !== null && (
        <Notice tone="danger">{problem.message}</Notice>
      )}

      {/* key: al cambiar la versión, los selectores vuelven a mostrar los valores vigentes. */}
      {isAdmin ? (
        <AdminPanel key={ticket.version} ticket={ticket} run={run} pending={change.isPending} />
      ) : (
        <AgentPanel ticket={ticket} run={run} pending={change.isPending} />
      )}
    </div>
  )
}

function Panel({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section
      aria-labelledby={id}
      className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5"
    >
      <h2 id={id} className="text-[15px] font-semibold">
        {title}
      </h2>
      {children}
    </section>
  )
}

function AgentPanel({
  ticket,
  run,
  pending,
}: {
  ticket: TicketDetail
  run: RunChange
  pending: boolean
}) {
  const { t } = useTranslation()

  return (
    <Panel id="controls-attention" title={t('controls.attention')}>
      <p className="text-[13px] leading-normal text-muted-foreground">
        {t(`controls.agentNote.${ticket.status}`)}
      </p>
      {/* El agente solo ve las acciones que puede hacer: no devuelve ni reabre (RN-04, RN-05). */}
      <StatusActions ticket={ticket} run={run} pending={pending} onlyAllowed />
    </Panel>
  )
}

function AdminPanel({
  ticket,
  run,
  pending,
}: {
  ticket: TicketDetail
  run: RunChange
  pending: boolean
}) {
  const { t } = useTranslation()

  return (
    <Panel id="controls-management" title={t('controls.management')}>
      <AssigneeControl ticket={ticket} run={run} pending={pending} />
      <PriorityControl ticket={ticket} run={run} pending={pending} />
      <div className="flex flex-col gap-2 border-t border-[#eef0f3] pt-3.5">
        <span className="text-[13px] font-semibold text-[#3b414b]">
          {t('controls.status.label')}
        </span>
        <StatusActions ticket={ticket} run={run} pending={pending} />
        <span className="text-xs text-muted-foreground">{statusHint(ticket, t)}</span>
      </div>
    </Panel>
  )
}

const selectClassName =
  'h-10 max-md:h-11 min-w-0 flex-1 rounded-lg border border-input bg-card px-2.5 text-sm focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60'

function AssigneeControl({
  ticket,
  run,
  pending,
}: {
  ticket: TicketDetail
  run: RunChange
  pending: boolean
}) {
  const { t } = useTranslation()
  const assignees = useQuery(assigneesQuery)
  const current = ticket.assignee === null ? '' : String(ticket.assignee.id)
  const [selected, setSelected] = useState(current)
  const editable = ticket.can.assign

  const submit = () => {
    const assigneeId = selected === '' ? null : Number(selected)
    const name = assignees.data?.find((person) => person.id === assigneeId)?.name

    run(
      { kind: 'assignee', assigneeId },
      name === undefined ? t('controls.done.unassigned') : t('controls.done.assigned', { name }),
    )
  }

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor="control-assignee" className="text-[13px] font-semibold">
        {t('controls.assignee.label')}
      </Label>
      <div className="flex gap-2">
        <select
          id="control-assignee"
          className={selectClassName}
          value={selected}
          disabled={!editable || assignees.isPending}
          aria-describedby="control-assignee-hint"
          onChange={(event) => setSelected(event.target.value)}
        >
          {/* Quitar el responsable solo es posible con el ticket abierto (RN-06). */}
          <option value="" disabled={ticket.status !== 'open'}>
            {t('controls.assignee.none')}
          </option>
          {assignees.isPending && ticket.assignee !== null && (
            <option value={current}>{ticket.assignee.name}</option>
          )}
          {assignees.data?.map((person) => (
            <option key={person.id} value={String(person.id)}>
              {t('controls.assignee.option', {
                name: person.name,
                role: t(`controls.assignee.roles.${person.role}`),
              })}
            </option>
          ))}
        </select>
        <Button
          variant="outline"
          size="lg"
          className="h-10 px-3.5 text-[13px] font-semibold max-md:h-11"
          disabled={!editable || pending || assignees.isPending || selected === current}
          onClick={submit}
        >
          {t('controls.assignee.submit')}
        </Button>
      </div>
      <span id="control-assignee-hint" className="text-xs text-muted-foreground">
        {assignees.isPending && editable
          ? t('controls.assignee.loading')
          : t(`controls.assignee.hint.${ticket.status}`)}
      </span>
    </div>
  )
}

const PRIORITIES: TicketPriority[] = ['high', 'medium', 'low']

function PriorityControl({
  ticket,
  run,
  pending,
}: {
  ticket: TicketDetail
  run: RunChange
  pending: boolean
}) {
  const { t } = useTranslation()
  const [selected, setSelected] = useState<TicketPriority>(ticket.priority)
  const editable = ticket.can.change_priority

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor="control-priority" className="text-[13px] font-semibold">
        {t('controls.priority.label')}
      </Label>
      <div className="flex gap-2">
        <select
          id="control-priority"
          className={selectClassName}
          value={selected}
          disabled={!editable}
          onChange={(event) => setSelected(event.target.value as TicketPriority)}
        >
          {PRIORITIES.map((priority) => (
            <option key={priority} value={priority}>
              {t(`tickets.priority.${priority}`)}
            </option>
          ))}
        </select>
        <Button
          variant="outline"
          size="lg"
          className="h-10 px-3.5 text-[13px] font-semibold max-md:h-11"
          disabled={!editable || pending || selected === ticket.priority}
          onClick={() =>
            run(
              { kind: 'priority', priority: selected },
              t('controls.done.priority', { priority: t(`tickets.priority.${selected}`) }),
            )
          }
        >
          {t('controls.priority.submit')}
        </Button>
      </div>
    </div>
  )
}

interface StatusAction {
  target: TicketStatus
  label: 'start' | 'resolve' | 'returnToOpen' | 'reopen'
  done: 'started' | 'resolved' | 'returned' | 'reopened'
  confirm?: 'resolve' | 'reopen'
  className: string
}

const primary = 'bg-primary text-primary-foreground hover:bg-primary/90'
const success = 'bg-success text-white hover:bg-success/90'
const outline = 'border-input bg-card text-foreground hover:bg-muted'
const outlinePrimary = 'border-primary bg-card text-primary hover:bg-accent'

/** Botones de estado según el estado actual (lienzo, panel Gestión). */
const actionsByStatus: Record<TicketStatus, StatusAction[]> = {
  open: [{ target: 'in_progress', label: 'start', done: 'started', className: primary }],
  in_progress: [
    {
      target: 'resolved',
      label: 'resolve',
      done: 'resolved',
      confirm: 'resolve',
      className: success,
    },
    { target: 'open', label: 'returnToOpen', done: 'returned', className: outline },
  ],
  resolved: [
    {
      target: 'open',
      label: 'reopen',
      done: 'reopened',
      confirm: 'reopen',
      className: outlinePrimary,
    },
  ],
}

function StatusActions({
  ticket,
  run,
  pending,
  onlyAllowed = false,
}: {
  ticket: TicketDetail
  run: RunChange
  pending: boolean
  /** El agente ve solo lo que puede hacer; el administrador ve todo, deshabilitado si no aplica. */
  onlyAllowed?: boolean
}) {
  const { t } = useTranslation()
  const [confirming, setConfirming] = useState<StatusAction | null>(null)
  const actions = actionsByStatus[ticket.status].filter(
    (action) => !onlyAllowed || ticket.can.change_status_to.includes(action.target),
  )

  if (actions.length === 0) {
    return null
  }

  const apply = (action: StatusAction) =>
    run({ kind: 'status', status: action.target }, t(`controls.done.${action.done}`))

  return (
    <div className="flex flex-col gap-2">
      {actions.map((action) => (
        <Button
          key={action.target}
          size="lg"
          variant="outline"
          className={cn('h-11 text-sm font-semibold', action.className)}
          disabled={pending || !ticket.can.change_status_to.includes(action.target)}
          onClick={() => (action.confirm ? setConfirming(action) : apply(action))}
        >
          {t(`controls.actions.${action.label}`)}
        </Button>
      ))}

      <ConfirmDialog
        open={confirming !== null}
        onOpenChange={(open) => !open && setConfirming(null)}
        title={
          confirming?.confirm === 'reopen'
            ? t('controls.confirmReopen.title', { id: ticket.id })
            : t('controls.confirmResolve.title', { id: ticket.id })
        }
        description={
          confirming?.confirm === 'reopen'
            ? ticket.assignee === null
              ? t('controls.confirmReopen.descriptionUnassigned')
              : t('controls.confirmReopen.description', { assignee: ticket.assignee.name })
            : t('controls.confirmResolve.description')
        }
        confirmLabel={
          confirming?.confirm === 'reopen'
            ? t('controls.confirmReopen.confirm')
            : t('controls.confirmResolve.confirm')
        }
        confirmClassName={confirming?.confirm === 'reopen' ? primary : success}
        onConfirm={() => {
          if (confirming !== null) {
            apply(confirming)
          }
        }}
      />
    </div>
  )
}

function statusHint(ticket: TicketDetail, t: ReturnType<typeof useTranslation>['t']): string {
  if (ticket.status === 'open') {
    return ticket.assignee === null
      ? t('controls.status.hint.openUnassigned')
      : t('controls.status.hint.openAssigned')
  }

  return t(`controls.status.hint.${ticket.status}`)
}
