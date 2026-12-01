<?php

use App\Enums\TicketActivityEvent;
use App\Enums\TicketPriority;
use App\Enums\TicketStatus;
use App\Models\Ticket;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->admin = User::factory()->admin()->create();
    $this->owner = User::factory()->create();
    $this->agent = User::factory()->agent()->create();
    $this->otherAgent = User::factory()->agent()->create();

    $this->ticket = Ticket::factory()->inProgress($this->agent)->create(['requester_id' => $this->owner->id]);
});

function changePriority(object $test, User $actor, Ticket $ticket, string $priority, ?int $version = null): TestResponse
{
    return $test->actingAs($actor)->putJson("/api/v1/tickets/{$ticket->id}/priority", [
        'priority' => $priority,
        'version' => $version ?? $ticket->fresh()->version,
    ]);
}

it('cambia la prioridad, incrementa la versión y registra la actividad', function () {
    changePriority($this, $this->admin, $this->ticket, 'high')
        ->assertOk()
        ->assertJsonPath('data.priority', 'high')
        ->assertJsonPath('data.version', 2);

    $activity = $this->ticket->activities()->sole();

    expect($activity->event)->toBe(TicketActivityEvent::PriorityChanged)
        ->and($activity->actor_id)->toBe($this->admin->id)
        ->and($activity->changes)->toMatchArray(['from' => 'medium', 'to' => 'high']);
});

it('no modifica estado, responsable ni fecha de resolución', function () {
    changePriority($this, $this->admin, $this->ticket, 'low')->assertOk();

    $ticket = $this->ticket->fresh();

    expect($ticket->status)->toBe(TicketStatus::InProgress)
        ->and($ticket->assignee_id)->toBe($this->agent->id)
        ->and($ticket->resolved_at)->toBeNull();
});

it('permite cambiar la prioridad de un ticket resuelto', function () {
    $resolved = Ticket::factory()->resolved($this->agent)->create();

    changePriority($this, $this->admin, $resolved, 'low')
        ->assertOk()
        ->assertJsonPath('data.priority', 'low')
        ->assertJsonPath('data.status', 'resolved');
});

it('no cambia nada al enviar la prioridad actual (RN-10)', function () {
    $ticket = Ticket::factory()->priority(TicketPriority::High)->create();

    changePriority($this, $this->admin, $ticket, 'high')
        ->assertOk()
        ->assertJsonPath('data.version', 1);

    expect($ticket->activities()->count())->toBe(0);
});

it('prohíbe cambiar la prioridad al solicitante y al agente responsable (403)', function (string $profile) {
    changePriority($this, $this->{$profile}, $this->ticket, 'high')
        ->assertForbidden()
        ->assertExactJson(['message' => 'No tienes permiso para realizar esta acción.']);

    expect($this->ticket->fresh()->priority)->toBe(TicketPriority::Medium)
        ->and($this->ticket->activities()->count())->toBe(0);
})->with(['solicitante' => 'owner', 'agente responsable' => 'agent']);

it('responde 404 a un agente que no ve el ticket', function () {
    changePriority($this, $this->otherAgent, $this->ticket, 'high')->assertNotFound();
});

it('valida la prioridad y la versión', function (array $payload, array $errors) {
    $this->actingAs($this->admin)
        ->putJson("/api/v1/tickets/{$this->ticket->id}/priority", $payload)
        ->assertUnprocessable()
        ->assertOnlyJsonValidationErrors($errors);
})->with([
    'prioridad desconocida' => [['priority' => 'urgent', 'version' => 1], ['priority']],
    'sin versión' => [['priority' => 'high'], ['version']],
    'vacío' => [[], ['priority', 'version']],
]);

it('nombra el campo en el idioma de la cuenta', function (string $locale, string $field) {
    $admin = User::factory()->admin()->create(['locale' => $locale]);

    $this->actingAs($admin)
        ->putJson("/api/v1/tickets/{$this->ticket->id}/priority", ['priority' => 'urgent', 'version' => 1])
        ->assertUnprocessable()
        ->assertJsonPath('errors.priority.0', fn (string $message): bool => str_contains($message, $field));
})->with([
    'español' => ['es', 'prioridad'],
    'inglés' => ['en', 'priority'],
]);

it('responde 409 con versión desactualizada y conserva el cambio anterior (DEC-011)', function () {
    changePriority($this, $this->admin, $this->ticket, 'high', 1)->assertOk();

    changePriority($this, $this->admin, $this->ticket, 'low', 1)
        ->assertConflict()
        ->assertJsonPath('current_version', 2);

    expect($this->ticket->fresh()->priority)->toBe(TicketPriority::High)
        ->and($this->ticket->activities()->count())->toBe(1);
});

it('exige sesión para cambiar la prioridad', function () {
    $this->putJson("/api/v1/tickets/{$this->ticket->id}/priority", ['priority' => 'high', 'version' => 1])
        ->assertUnauthorized();
});
