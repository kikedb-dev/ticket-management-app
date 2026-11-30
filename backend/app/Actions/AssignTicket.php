<?php

namespace App\Actions;

use App\Enums\TicketActivityEvent;
use App\Enums\TicketStatus;
use App\Exceptions\TicketVersionConflict;
use App\Models\Ticket;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Asigna, reasigna o quita el responsable de un ticket (RF-08, RN-03, RN-06, RN-10, DEC-011).
 *
 * La autorización (solo administradores) y que el destino sea agente o administrador
 * se validan antes, en la ruta y en AssignTicketRequest.
 */
class AssignTicket
{
    /**
     * @throws TicketVersionConflict
     * @throws ValidationException
     */
    public function handle(User $actor, Ticket $ticket, ?int $assigneeId, int $version): Ticket
    {
        return DB::transaction(function () use ($actor, $ticket, $assigneeId, $version): Ticket {
            $current = Ticket::query()->whereKey($ticket->getKey())->firstOrFail();

            if ($current->version !== $version) {
                throw new TicketVersionConflict($current->version);
            }

            if ($current->assignee_id === $assigneeId) {
                return $current;
            }

            if ($current->status === TicketStatus::Resolved) {
                throw ValidationException::withMessages(['assignee_id' => __('errors.assignee_on_resolved')]);
            }

            if ($assigneeId === null && $current->status === TicketStatus::InProgress) {
                throw ValidationException::withMessages(['assignee_id' => __('errors.assignee_required_in_progress')]);
            }

            // Actualización condicionada: solo se aplica si nadie cambió el ticket desde que se leyó.
            $updated = Ticket::query()
                ->whereKey($current->getKey())
                ->where('version', $version)
                ->update([
                    'assignee_id' => $assigneeId,
                    'version' => $version + 1,
                    'updated_at' => now(),
                ]);

            if ($updated === 0) {
                throw new TicketVersionConflict((int) Ticket::query()->whereKey($current->getKey())->value('version'));
            }

            $current->activities()->forceCreate([
                'actor_id' => $actor->id,
                'event' => TicketActivityEvent::AssigneeChanged,
                'changes' => ['from' => $current->assignee_id, 'to' => $assigneeId],
            ]);

            return $current->fresh() ?? $current;
        });
    }
}
