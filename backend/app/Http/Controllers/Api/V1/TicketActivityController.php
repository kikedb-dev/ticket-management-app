<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\TicketActivityEvent;
use App\Http\Controllers\Controller;
use App\Http\Requests\ListActivitiesRequest;
use App\Http\Resources\ActivityResource;
use App\Models\Ticket;
use App\Models\TicketActivity;
use App\Models\User;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Collection;

/**
 * Historial de un ticket (RF-14). Solo administradores (TicketPolicy::viewHistory).
 * Del evento más nuevo al más antiguo, con desempate por ID.
 */
class TicketActivityController extends Controller
{
    public function __invoke(ListActivitiesRequest $request, Ticket $ticket): AnonymousResourceCollection
    {
        $activities = $ticket->activities()
            ->with('actor:id,name')
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate($request->perPage())
            ->withQueryString();

        $people = $this->assigneesIn($activities->getCollection());

        return ActivityResource::collection(
            $activities->through(fn (TicketActivity $activity): ActivityResource => new ActivityResource($activity, $people)),
        );
    }

    /**
     * Cuentas que aparecen en los cambios de responsable de la página, en una sola consulta.
     *
     * @param  Collection<int, TicketActivity>  $activities
     * @return Collection<int, User>
     */
    private function assigneesIn(Collection $activities): Collection
    {
        $ids = $activities
            ->filter(fn (TicketActivity $activity): bool => $activity->event === TicketActivityEvent::AssigneeChanged)
            ->flatMap(fn (TicketActivity $activity): array => [$activity->changes['from'] ?? null, $activity->changes['to'] ?? null])
            ->filter(fn (mixed $id): bool => is_int($id))
            ->unique()
            ->values();

        if ($ids->isEmpty()) {
            return new Collection;
        }

        return User::query()->whereKey($ids->all())->get(['id', 'name'])->keyBy('id')->toBase();
    }
}
