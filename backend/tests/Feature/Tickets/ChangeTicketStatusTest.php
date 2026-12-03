<?php

use App\Enums\TicketActivityEvent;
use App\Enums\TicketStatus;
use App\Models\Ticket;
use App\Models\TicketActivity;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->admin = User::factory()->admin()->create();
    $this->owner = User::factory()->create();
    $this->agent = User::factory()->agent()->create();
    $this->otherAgent = User::factory()->agent()->create();
});

function changeStatus(object $test, User $actor, Ticket $ticket, string $status, ?int $version = null): TestResponse
{
    return $test->actingAs($actor)->putJson("/api/v1/tickets/{$ticket->id}/status", [
        'status' => $status,
        'version' => $version ?? $ticket->fresh()->version,
    ]);
}

it('permite al agente responsable iniciar la atención y registra la actividad', function () {
    $ticket = Ticket::factory()->assigned($this->agent)->create(['requester_id' => $this->owner->id]);

    changeStatus($this, $this->agent, $ticket, 'in_progress')
        ->assertOk()
        ->assertJsonPath('data.status', 'in_progress')
        ->assertJsonPath('data.version', 2)
        ->assertJsonPath('data.resolved_at', null)
        ->assertJsonPath('data.can.change_status_to', ['resolved']);

    $activity = $ticket->activities()->sole();

    expect($activity->event)->toBe(TicketActivityEvent::StatusChanged)
        ->and($activity->actor_id)->toBe($this->agent->id)
        ->and($activity->changes)->toMatchArray(['from' => 'open', 'to' => 'in_progress']);
});

it('fija resolved_at con la hora del servidor al resolver (RN-07)', function () {
    $this->travelTo(now()->parse('2026-12-01 15:30:00'));
    $ticket = Ticket::factory()->inProgress($this->agent)->create();

    changeStatus($this, $this->agent, $ticket, 'resolved')
        ->assertOk()
        ->assertJsonPath('data.status', 'resolved')
        ->assertJsonPath('data.resolved_at', '2026-12-01T15:30:00+00:00')
        ->assertJsonPath('data.can.change_status_to', [])
        ->assertJsonPath('data.can.comment', false);
});

it('permite al administrador devolver a abierto un ticket en progreso y conserva el responsable (RN-04)', function () {
    $ticket = Ticket::factory()->inProgress($this->agent)->create();

    changeStatus($this, $this->admin, $ticket, 'open')
        ->assertOk()
        ->assertJsonPath('data.status', 'open')
        ->assertJsonPath('data.assignee.id', $this->agent->id);
});

it('reabre un ticket resuelto, conserva el responsable y limpia resolved_at (RN-05)', function () {
    $ticket = Ticket::factory()->resolved($this->agent)->create();

    changeStatus($this, $this->admin, $ticket, 'open')
        ->assertOk()
        ->assertJsonPath('data.status', 'open')
        ->assertJsonPath('data.resolved_at', null)
        ->assertJsonPath('data.assignee.id', $this->agent->id);

    expect($ticket->activities()->sole()->changes)->toMatchArray(['from' => 'resolved', 'to' => 'open']);
});

it('completa el recorrido abierto → en progreso → resuelto → reabierto', function () {
    $ticket = Ticket::factory()->create(['requester_id' => $this->owner->id]);

    $this->actingAs($this->admin)
        ->putJson("/api/v1/tickets/{$ticket->id}/assignee", ['assignee_id' => $this->agent->id, 'version' => 1])
        ->assertOk();

    changeStatus($this, $this->agent, $ticket, 'in_progress')->assertOk();
    changeStatus($this, $this->agent, $ticket, 'resolved')->assertOk();
    changeStatus($this, $this->admin, $ticket, 'open')
        ->assertOk()
        ->assertJsonPath('data.version', 5);

    $events = $ticket->activities()->orderBy('id')->get()
        ->map(fn (TicketActivity $activity): array => [$activity->event, $activity->changes['to'] ?? null])
        ->all();

    expect($events)->toBe([
        [TicketActivityEvent::AssigneeChanged, $this->agent->id],
        [TicketActivityEvent::StatusChanged, 'in_progress'],
        [TicketActivityEvent::StatusChanged, 'resolved'],
        [TicketActivityEvent::StatusChanged, 'open'],
    ]);
});

it('rechaza transiciones que no existen sin cambiar datos (RN-04)', function (string $state, string $target) {
    $ticket = Ticket::factory()->{$state}($this->agent)->create();
    $before = $ticket->fresh();

    changeStatus($this, $this->admin, $ticket, $target)
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['status' => 'Este cambio de estado no está permitido desde el estado actual del ticket.']);

    expect($ticket->fresh()->status)->toBe($before->status)
        ->and($ticket->fresh()->version)->toBe($before->version)
        ->and($ticket->activities()->count())->toBe(0);
})->with([
    'abierto → resuelto' => ['assigned', 'resolved'],
    'resuelto → en progreso' => ['resolved', 'in_progress'],
]);

it('exige responsable para iniciar la atención (RN-04)', function () {
    $ticket = Ticket::factory()->create();

    changeStatus($this, $this->admin, $ticket, 'in_progress')
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['status' => 'El ticket necesita un responsable antes de pasar a este estado.']);

    expect($ticket->fresh()->status)->toBe(TicketStatus::Open);
});

it('no cambia nada al enviar el estado actual (RN-10)', function () {
    $ticket = Ticket::factory()->inProgress($this->agent)->create();

    changeStatus($this, $this->agent, $ticket, 'in_progress')
        ->assertOk()
        ->assertJsonPath('data.version', 1);

    expect($ticket->activities()->count())->toBe(0);
});

it('prohíbe al agente responsable devolver o reabrir (403)', function (string $state) {
    $ticket = Ticket::factory()->{$state}($this->agent)->create();

    changeStatus($this, $this->agent, $ticket, 'open')
        ->assertForbidden()
        ->assertExactJson(['message' => 'No tienes permiso para realizar esta acción.']);

    expect($ticket->fresh()->status)->not->toBe(TicketStatus::Open)
        ->and($ticket->activities()->count())->toBe(0);
})->with(['devolver' => 'inProgress', 'reabrir' => 'resolved']);

it('prohíbe cambiar el estado al solicitante (403)', function () {
    $ticket = Ticket::factory()->assigned($this->agent)->create(['requester_id' => $this->owner->id]);

    changeStatus($this, $this->owner, $ticket, 'in_progress')->assertForbidden();

    expect($ticket->fresh()->status)->toBe(TicketStatus::Open);
});

it('responde 404 a un agente que no ve el ticket', function () {
    $ticket = Ticket::factory()->assigned($this->agent)->create();

    changeStatus($this, $this->otherAgent, $ticket, 'in_progress')->assertNotFound();
});

it('valida el estado y la versión', function (array $payload, array $errors) {
    $ticket = Ticket::factory()->assigned($this->agent)->create();

    $this->actingAs($this->admin)
        ->putJson("/api/v1/tickets/{$ticket->id}/status", $payload)
        ->assertUnprocessable()
        ->assertOnlyJsonValidationErrors($errors);
})->with([
    'estado desconocido' => [['status' => 'closed', 'version' => 1], ['status']],
    'sin versión' => [['status' => 'in_progress'], ['version']],
    'vacío' => [[], ['status', 'version']],
]);

it('responde 409 con versión desactualizada y conserva el cambio anterior (DEC-011)', function () {
    $ticket = Ticket::factory()->assigned($this->agent)->create();

    changeStatus($this, $this->agent, $ticket, 'in_progress', 1)->assertOk();

    changeStatus($this, $this->admin, $ticket, 'open', 1)
        ->assertConflict()
        ->assertJsonPath('current_version', 2);

    expect($ticket->fresh()->status)->toBe(TicketStatus::InProgress)
        ->and($ticket->activities()->count())->toBe(1);
});

it('responde los errores de transición en el idioma de la cuenta', function () {
    $english = User::factory()->admin()->english()->create();
    $ticket = Ticket::factory()->create();

    changeStatus($this, $english, $ticket, 'resolved')
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['status' => 'This status change is not allowed from the current status of the ticket.']);
});

it('exige sesión para cambiar el estado', function () {
    $ticket = Ticket::factory()->create();

    $this->putJson("/api/v1/tickets/{$ticket->id}/status", ['status' => 'in_progress', 'version' => 1])
        ->assertUnauthorized();
});
