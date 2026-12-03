<?php

namespace App\Actions;

use App\Enums\TicketActivityEvent;
use App\Enums\TicketPriority;
use App\Exceptions\TicketVersionConflict;
use App\Models\Ticket;
use App\Models\User;
use Illuminate\Support\Facades\DB;

/**
 * Cambia la prioridad de un ticket (RF-07, RN-10, DEC-011).
 *
 * La autorización (solo administradores) se verifica antes, en la ruta. La prioridad
 * puede cambiarse en cualquier estado, incluso en tickets resueltos.
 */
class ChangeTicketPriority
{
    /**
     * @throws TicketVersionConflict
     */
    public function handle(User $actor, Ticket $ticket, TicketPriority $priority, int $version): Ticket
    {
        return DB::transaction(function () use ($actor, $ticket, $priority, $version): Ticket {
            $current = Ticket::query()->whereKey($ticket->getKey())->firstOrFail();

            if ($current->version !== $version) {
                throw new TicketVersionConflict($current->version);
            }

            if ($current->priority === $priority) {
                return $current;
            }

            $current->updateVersioned($version, ['priority' => $priority->value]);

            $current->activities()->forceCreate([
                'actor_id' => $actor->id,
                'event' => TicketActivityEvent::PriorityChanged,
                'changes' => ['from' => $current->priority->value, 'to' => $priority->value],
            ]);

            return $current->fresh() ?? $current;
        });
    }
}
