<?php

namespace App\Http\Resources;

use App\Enums\TicketStatus;
use App\Models\Ticket;
use App\Models\User;
use Illuminate\Http\Request;

/**
 * Detalle del ticket con las acciones disponibles para la cuenta actual.
 * "can" orienta a la interfaz; el servidor vuelve a verificar cada acción.
 *
 * @mixin Ticket
 */
class TicketResource extends TicketSummaryResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        /** @var User $user */
        $user = $request->user();

        return [
            ...parent::toArray($request),
            'description' => $this->description,
            'updated_at' => $this->updated_at?->toIso8601String(),
            'resolved_at' => $this->resolved_at?->toIso8601String(),
            'version' => $this->version,
            'can' => [
                'comment' => $user->can('comment', $this->resource),
                'assign' => $user->can('assign', $this->resource) && $this->status !== TicketStatus::Resolved,
                'change_priority' => $user->can('changePriority', $this->resource),
                'change_status_to' => array_map(
                    fn (TicketStatus $status): string => $status->value,
                    $this->resource->availableStatusesFor($user),
                ),
                'view_history' => $user->can('viewHistory', $this->resource),
            ],
        ];
    }
}
