<?php

namespace App\Http\Controllers\Api\V1;

use App\Actions\ChangeTicketStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\ChangeTicketStatusRequest;
use App\Http\Resources\TicketResource;
use App\Models\Ticket;
use App\Models\User;

/**
 * Cambio de estado (RF-06). Agente responsable o administrador (TicketPolicy::changeStatus);
 * la transición concreta la autoriza ChangeTicketStatus.
 */
class TicketStatusController extends Controller
{
    public function __invoke(ChangeTicketStatusRequest $request, Ticket $ticket, ChangeTicketStatus $changeTicketStatus): TicketResource
    {
        /** @var User $user */
        $user = $request->user();

        $ticket = $changeTicketStatus->handle($user, $ticket, $request->status(), $request->integer('version'));

        return new TicketResource($ticket->load(['requester:id,name', 'assignee:id,name']));
    }
}
