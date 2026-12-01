<?php

use App\Enums\TicketPriority;
use App\Enums\TicketStatus;
use App\Models\Ticket;
use App\Models\TicketActivity;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

/**
 * RN-10: el cambio del ticket y su actividad se guardan en la misma transacción.
 * Cada prueba hace fallar a propósito el registro de la actividad y comprueba
 * que el cambio del ticket se revierte por completo.
 */
beforeEach(function () {
    $this->admin = User::factory()->admin()->create();
    $this->agent = User::factory()->agent()->create();

    TicketActivity::creating(function (): never {
        throw new RuntimeException('Fallo simulado al registrar la actividad.');
    });
});

it('no crea el ticket si falla su actividad', function () {
    $this->actingAs($this->admin)
        ->postJson('/api/v1/tickets', ['title' => 'Ticket de prueba', 'description' => 'Descripción de prueba.'])
        ->assertServerError();

    expect(Ticket::query()->count())->toBe(0);
});

it('revierte el cambio si falla la actividad', function (string $endpoint, array $payload, Closure $makeTicket) {
    $ticket = $makeTicket($this->agent);
    $before = $ticket->fresh()->only(['assignee_id', 'status', 'priority', 'resolved_at', 'version', 'updated_at']);

    $this->actingAs($this->admin)
        ->putJson("/api/v1/tickets/{$ticket->id}/{$endpoint}", [...$payload, 'version' => 1])
        ->assertServerError();

    expect($ticket->fresh()->only(array_keys($before)))->toEqual($before)
        ->and(TicketActivity::query()->count())->toBe(0);
})->with([
    'asignar' => ['assignee', ['assignee_id' => null], fn (User $agent) => Ticket::factory()->assigned($agent)->create()],
    'cambiar estado' => ['status', ['status' => TicketStatus::Resolved->value], fn (User $agent) => Ticket::factory()->inProgress($agent)->create()],
    'cambiar prioridad' => ['priority', ['priority' => TicketPriority::High->value], fn (User $agent) => Ticket::factory()->create()],
]);
