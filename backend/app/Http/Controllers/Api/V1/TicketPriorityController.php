<?php

namespace App\Http\Controllers\Api\V1;

use App\Actions\ChangeTicketPriority;
use App\Http\Controllers\Controller;
use App\Http\Requests\ChangeTicketPriorityRequest;
use App\Http\Resources\TicketResource;
use App\Models\Ticket;
use App\Models\User;

/**
 * Cambio de prioridad (RF-07). Solo administradores (TicketPolicy::changePriority).
 */
class TicketPriorityController extends Controller
{
    public function __invoke(ChangeTicketPriorityRequest $request, Ticket $ticket, ChangeTicketPriority $changeTicketPriority): TicketResource
    {
        /** @var User $user */
        $user = $request->user();

        $ticket = $changeTicketPriority->handle($user, $ticket, $request->priority(), $request->integer('version'));

        return new TicketResource($ticket->load(['requester:id,name', 'assignee:id,name']));
    }
}
