<?php

namespace Database\Factories;

use App\Enums\TicketPriority;
use App\Enums\TicketStatus;
use App\Models\Ticket;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * Genera tickets que respetan las reglas del dominio:
 * en progreso y resuelto siempre tienen responsable (RN-04); resuelto tiene resolved_at (RN-07).
 *
 * @extends Factory<Ticket>
 */
class TicketFactory extends Factory
{
    /**
     * Ticket recién creado: abierto, prioridad media y sin responsable (RN-02).
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'title' => fake()->sentence(6),
            'description' => fake()->paragraph(3),
            'status' => TicketStatus::Open,
            'priority' => TicketPriority::Medium,
            'requester_id' => User::factory(),
            'assignee_id' => null,
            'resolved_at' => null,
            'version' => 1,
        ];
    }

    /**
     * Ticket abierto con responsable asignado.
     */
    public function assigned(?User $assignee = null): static
    {
        return $this->state(fn (array $attributes) => [
            'assignee_id' => $assignee ?? User::factory()->agent(),
        ]);
    }

    /**
     * Ticket en atención: requiere responsable.
     */
    public function inProgress(?User $assignee = null): static
    {
        return $this->assigned($assignee)->state(fn (array $attributes) => [
            'status' => TicketStatus::InProgress,
        ]);
    }

    /**
     * Ticket resuelto: requiere responsable y fecha de resolución.
     */
    public function resolved(?User $assignee = null): static
    {
        return $this->assigned($assignee)->state(fn (array $attributes) => [
            'status' => TicketStatus::Resolved,
            'resolved_at' => now(),
        ]);
    }

    public function priority(TicketPriority $priority): static
    {
        return $this->state(fn (array $attributes) => [
            'priority' => $priority,
        ]);
    }
}
