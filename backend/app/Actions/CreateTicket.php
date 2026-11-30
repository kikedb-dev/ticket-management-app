<?php

namespace App\Actions;

use App\Enums\TicketActivityEvent;
use App\Models\Ticket;
use App\Models\User;
use Illuminate\Support\Facades\DB;

/**
 * Crea un ticket y registra su actividad en la misma transacción (RF-03, RN-01, RN-02, RN-10).
 */
class CreateTicket
{
    /**
     * @param  array{title: string, description: string}  $data
     */
    public function handle(User $requester, array $data): Ticket
    {
        return DB::transaction(function () use ($requester, $data): Ticket {
            $ticket = new Ticket([
                'title' => $data['title'],
                'description' => $data['description'],
            ]);
            $ticket->requester()->associate($requester);
            $ticket->save();

            $ticket->activities()->forceCreate([
                'actor_id' => $requester->id,
                'event' => TicketActivityEvent::Created,
                'changes' => null,
            ]);

            return $ticket;
        });
    }
}
