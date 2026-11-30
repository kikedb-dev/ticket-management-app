<?php

namespace App\Models;

use App\Enums\TicketPriority;
use App\Enums\TicketStatus;
use Database\Factories\TicketFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Ticket de soporte.
 *
 * Solo título y descripción son asignables en bloque. Estado, prioridad, responsable,
 * fechas y versión los fijan las operaciones del servidor (RN-01 a RN-07, DEC-011).
 *
 * @property TicketStatus $status
 * @property TicketPriority $priority
 * @property int $version
 */
#[Fillable(['title', 'description'])]
class Ticket extends Model
{
    /** @use HasFactory<TicketFactory> */
    use HasFactory;

    /**
     * Valores iniciales de todo ticket (RN-02).
     *
     * @var array<string, mixed>
     */
    protected $attributes = [
        'status' => 'open',
        'priority' => 'medium',
        'version' => 1,
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status' => TicketStatus::class,
            'priority' => TicketPriority::class,
            'resolved_at' => 'datetime',
            'version' => 'integer',
        ];
    }

    /**
     * Tickets que la cuenta puede ver (RF-02, RN-12). Se aplica antes de contar y paginar.
     *
     * - Administrador: todos.
     * - Agente: los que solicitó y los que tiene asignados.
     * - Solicitante: solo los que solicitó.
     *
     * @param  Builder<Ticket>  $query
     */
    #[Scope]
    protected function visibleTo(Builder $query, User $user): void
    {
        if ($user->isAdmin()) {
            return;
        }

        $query->where(function (Builder $visible) use ($user): void {
            $visible->where('requester_id', $user->id);

            if ($user->isAgent()) {
                $visible->orWhere('assignee_id', $user->id);
            }
        });
    }

    /**
     * Busca el ticket de la ruta solo dentro del ámbito visible de la cuenta:
     * un ticket ajeno responde 404, sin revelar que existe.
     *
     * @param  mixed  $value
     * @param  string|null  $field
     */
    public function resolveRouteBinding($value, $field = null): ?self
    {
        $user = request()->user();

        if (! $user instanceof User) {
            return null;
        }

        return static::query()
            ->visibleTo($user)
            ->where($field ?? $this->getRouteKeyName(), $value)
            ->first();
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function requester(): BelongsTo
    {
        return $this->belongsTo(User::class, 'requester_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function assignee(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assignee_id');
    }

    /**
     * @return HasMany<Comment, $this>
     */
    public function comments(): HasMany
    {
        return $this->hasMany(Comment::class);
    }

    /**
     * @return HasMany<TicketActivity, $this>
     */
    public function activities(): HasMany
    {
        return $this->hasMany(TicketActivity::class);
    }
}
