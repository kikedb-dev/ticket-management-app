<?php

namespace App\Http\Controllers\Api\V1;

use App\Actions\CreateTicket;
use App\Http\Controllers\Controller;
use App\Http\Requests\ListTicketsRequest;
use App\Http\Requests\StoreTicketRequest;
use App\Http\Resources\TicketResource;
use App\Http\Resources\TicketSummaryResource;
use App\Models\Ticket;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/**
 * Creación, listado y detalle de tickets (RF-03, RF-04, RF-05, RF-10).
 */
class TicketController extends Controller
{
    public function index(ListTicketsRequest $request): AnonymousResourceCollection
    {
        /** @var User $user */
        $user = $request->user();

        $tickets = Ticket::query()
            ->visibleTo($user)
            ->filter($request->filters(), $user)
            ->with(['requester:id,name', 'assignee:id,name'])
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate($request->perPage())
            ->withQueryString();

        return TicketSummaryResource::collection($tickets);
    }

    public function store(StoreTicketRequest $request, CreateTicket $createTicket): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        /** @var array{title: string, description: string} $data */
        $data = $request->validated();

        $ticket = $createTicket->handle($user, $data);

        return (new TicketResource($ticket->load(['requester:id,name', 'assignee:id,name'])))
            ->response()
            ->setStatusCode(201);
    }

    public function show(Ticket $ticket): TicketResource
    {
        return new TicketResource($ticket->load(['requester:id,name', 'assignee:id,name']));
    }
}
