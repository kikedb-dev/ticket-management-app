<?php

namespace App\Http\Resources;

use App\Models\Ticket;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Ticket en el listado (docs/api.md#representación-de-un-ticket).
 *
 * @mixin Ticket
 */
class TicketSummaryResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'status' => $this->status->value,
            'priority' => $this->priority->value,
            'requester' => new PersonResource($this->requester),
            'assignee' => $this->assignee ? new PersonResource($this->assignee) : null,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
