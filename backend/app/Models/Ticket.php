<?php

namespace App\Models;

use App\Enums\TicketPriority;
use App\Enums\TicketStatus;
use App\Exceptions\TicketVersionConflict;
use Database\Factories\TicketFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * Ticket de soporte.
 *
 * Solo título y descripción son asignables en bloque. Estado, prioridad, responsable,
 * fechas y versión los fijan las operaciones del servidor (RN-01 a RN-07, DEC-011).
 *
 * @property TicketStatus $status
 * @property TicketPriority $priority
 * @property int $version
 * @property Carbon|null $resolved_at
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
     * Filtros del listado (RF-10, docs/api.md). Se combinan entre sí y se aplican
     * después de visibleTo(), antes de contar y paginar.
     *
     * @param  Builder<Ticket>  $query
     * @param  array{q?: string|null, statuses?: list<string>, priorities?: list<string>, assignee?: string|null, view?: string|null}  $filters
     */
    #[Scope]
    protected function filter(Builder $query, array $filters, User $user): void
    {
        $search = trim((string) ($filters['q'] ?? ''));

        if ($search !== '') {
            $like = '%'.addcslashes($search, '\\%_').'%';

            $query->where(function (Builder $matches) use ($search, $like): void {
                $matches->where('title', 'like', $like)
                    ->orWhere('description', 'like', $like);

                if (ctype_digit($search)) {
                    $matches->orWhere('id', (int) $search);
                }
            });
        }

        if (! empty($filters['statuses'])) {
            $query->whereIn('status', $filters['statuses']);
        }

        if (! empty($filters['priorities'])) {
            $query->whereIn('priority', $filters['priorities']);
        }

        $assignee = $filters['assignee'] ?? null;

        if ($assignee === 'none') {
            $query->whereNull('assignee_id');
        } elseif ($assignee !== null) {
            $query->where('assignee_id', (int) $assignee);
        }

        match ($filters['view'] ?? null) {
            'mine' => $query->where('requester_id', $user->id),
            'assigned' => $query->where('assignee_id', $user->id),
            default => null,
        };
    }

    /**
     * Estados a los que la cuenta puede llevar el ticket ahora, según la Policy y RN-04.
     *
     * @return list<TicketStatus>
     */
    public function availableStatusesFor(User $user): array
    {
        return array_values(array_filter(
            $this->status->transitions(),
            fn (TicketStatus $target): bool => $user->can((string) $this->status->abilityTo($target), $this)
                && (! $target->requiresAssignee() || $this->assignee_id !== null),
        ));
    }

    /**
     * Actualización condicionada (DEC-011): aplica los cambios, incrementa la versión y
     * actualiza updated_at solo si la versión sigue siendo $version. La comprobación y la
     * escritura ocurren en una sola instrucción, así que dos cambios simultáneos no se pisan.
     *
     * @param  array<string, mixed>  $attributes
     *
     * @throws TicketVersionConflict si otra solicitud cambió el ticket antes.
     */
    public function updateVersioned(int $version, array $attributes): void
    {
        $updated = static::query()
            ->whereKey($this->getKey())
            ->where('version', $version)
            ->update([
                ...$attributes,
                'version' => $version + 1,
                'updated_at' => now(),
            ]);

        if ($updated === 0) {
            throw new TicketVersionConflict((int) static::query()->whereKey($this->getKey())->value('version'));
        }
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
