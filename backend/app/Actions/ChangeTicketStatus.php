<?php

namespace App\Actions;

use App\Enums\TicketActivityEvent;
use App\Enums\TicketStatus;
use App\Exceptions\TicketVersionConflict;
use App\Models\Ticket;
use App\Models\User;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

/**
 * Cambia el estado de un ticket (RF-06, RN-04, RN-05, RN-07, RN-10, DEC-011).
 *
 * La ruta ya verificó que la cuenta puede cambiar estados en este ticket (TicketPolicy::changeStatus).
 * Aquí se verifica la transición concreta, porque depende del estado vigente del ticket.
 */
class ChangeTicketStatus
{
    /**
     * @throws AuthorizationException
     * @throws TicketVersionConflict
     * @throws ValidationException
     */
    public function handle(User $actor, Ticket $ticket, TicketStatus $target, int $version): Ticket
    {
        return DB::transaction(function () use ($actor, $ticket, $target, $version): Ticket {
            $current = Ticket::query()->whereKey($ticket->getKey())->firstOrFail();

            if ($current->version !== $version) {
                throw new TicketVersionConflict($current->version);
            }

            if ($current->status === $target) {
                return $current;
            }

            $ability = $current->status->abilityTo($target);

            if ($ability === null) {
                throw ValidationException::withMessages(['status' => __('errors.status_transition_not_allowed')]);
            }

            Gate::forUser($actor)->authorize($ability, $current);

            if ($target->requiresAssignee() && $current->assignee_id === null) {
                throw ValidationException::withMessages(['status' => __('errors.status_requires_assignee')]);
            }

            $current->updateVersioned($version, [
                'status' => $target->value,
                // Resolver fija la fecha del servidor; cualquier otro estado la deja nula (RN-07).
                'resolved_at' => $target === TicketStatus::Resolved ? now() : null,
            ]);

            $current->activities()->forceCreate([
                'actor_id' => $actor->id,
                'event' => TicketActivityEvent::StatusChanged,
                'changes' => ['from' => $current->status->value, 'to' => $target->value],
            ]);

            return $current->fresh() ?? $current;
        });
    }
}
