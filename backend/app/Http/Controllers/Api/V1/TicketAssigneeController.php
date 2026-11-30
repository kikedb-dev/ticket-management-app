<?php

namespace App\Http\Controllers\Api\V1;

use App\Actions\AssignTicket;
use App\Http\Controllers\Controller;
use App\Http\Requests\AssignTicketRequest;
use App\Http\Resources\TicketResource;
use App\Models\Ticket;
use App\Models\User;

/**
 * Asignación de responsable (RF-08). Solo administradores (TicketPolicy::assign).
 */
class TicketAssigneeController extends Controller
{
    public function __invoke(AssignTicketRequest $request, Ticket $ticket, AssignTicket $assignTicket): TicketResource
    {
        /** @var User $user */
        $user = $request->user();

        $ticket = $assignTicket->handle($user, $ticket, $request->assigneeId(), $request->integer('version'));

        return new TicketResource($ticket->load(['requester:id,name', 'assignee:id,name']));
    }
}
