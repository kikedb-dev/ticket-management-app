<?php

namespace App\Http\Resources;

use App\Enums\TicketActivityEvent;
use App\Models\TicketActivity;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Collection;

/**
 * Evento del historial (RF-14, DEC-006).
 *
 * En la base, assignee_changed guarda solo IDs. Aquí se reemplazan por { id, name } usando
 * $people, que el controlador carga en una sola consulta para toda la página.
 *
 * @mixin TicketActivity
 */
class ActivityResource extends JsonResource
{
    /**
     * @param  Collection<int, User>  $people  Cuentas indexadas por ID.
     */
    public function __construct(TicketActivity $resource, private readonly Collection $people = new Collection)
    {
        parent::__construct($resource);
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'event' => $this->event->value,
            'actor' => new PersonResource($this->actor),
            'changes' => $this->formattedChanges(),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }

    /**
     * Siempre en orden from → to: MySQL guarda el JSON con las claves reordenadas.
     *
     * @return array{from: mixed, to: mixed}|null
     */
    private function formattedChanges(): ?array
    {
        $changes = $this->resource->changes;

        if ($changes === null) {
            return null;
        }

        if ($this->event !== TicketActivityEvent::AssigneeChanged) {
            return ['from' => $changes['from'] ?? null, 'to' => $changes['to'] ?? null];
        }

        return [
            'from' => $this->person($changes['from'] ?? null),
            'to' => $this->person($changes['to'] ?? null),
        ];
    }

    /**
     * @return array{id: int, name: string|null}|null
     */
    private function person(mixed $id): ?array
    {
        if (! is_int($id)) {
            return null;
        }

        return ['id' => $id, 'name' => $this->people->get($id)?->name];
    }
}
