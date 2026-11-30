<?php

use App\Enums\TicketActivityEvent;
use App\Enums\TicketPriority;
use App\Enums\TicketStatus;
use App\Models\Ticket;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->user = User::factory()->create();
    $this->valid = [
        'title' => 'No puedo acceder a la VPN',
        'description' => 'La conexión falla al validar el usuario desde ayer.',
    ];
});

it('crea un ticket con los valores que fija el servidor', function () {
    $response = $this->actingAs($this->user)->postJson('/api/v1/tickets', $this->valid);

    $response->assertCreated()
        ->assertJsonPath('data.title', 'No puedo acceder a la VPN')
        ->assertJsonPath('data.status', 'open')
        ->assertJsonPath('data.priority', 'medium')
        ->assertJsonPath('data.requester', ['id' => $this->user->id, 'name' => $this->user->name])
        ->assertJsonPath('data.assignee', null)
        ->assertJsonPath('data.version', 1)
        ->assertJsonPath('data.can.comment', true);

    $ticket = Ticket::query()->sole();

    expect($ticket->requester_id)->toBe($this->user->id)
        ->and($ticket->status)->toBe(TicketStatus::Open)
        ->and($ticket->priority)->toBe(TicketPriority::Medium);
});

it('ignora autor, estado, prioridad, responsable y versión enviados por el cliente', function () {
    $other = User::factory()->agent()->create();

    $this->actingAs($this->user)->postJson('/api/v1/tickets', [
        ...$this->valid,
        'requester_id' => $other->id,
        'assignee_id' => $other->id,
        'status' => 'resolved',
        'priority' => 'high',
        'version' => 99,
    ])->assertCreated();

    $ticket = Ticket::query()->sole();

    expect($ticket->requester_id)->toBe($this->user->id)
        ->and($ticket->assignee_id)->toBeNull()
        ->and($ticket->status)->toBe(TicketStatus::Open)
        ->and($ticket->priority)->toBe(TicketPriority::Medium)
        ->and($ticket->version)->toBe(1);
});

it('registra la actividad de creación con la cuenta solicitante', function () {
    $this->actingAs($this->user)->postJson('/api/v1/tickets', $this->valid)->assertCreated();

    $activity = Ticket::query()->sole()->activities()->sole();

    expect($activity->event)->toBe(TicketActivityEvent::Created)
        ->and($activity->actor_id)->toBe($this->user->id)
        ->and($activity->changes)->toBeNull();
});

it('valida los límites del título', function (string $title, bool $valid) {
    $response = $this->actingAs($this->user)->postJson('/api/v1/tickets', [...$this->valid, 'title' => $title]);

    $valid ? $response->assertCreated() : $response->assertJsonValidationErrors(['title']);
})->with([
    '4 caracteres' => [str_repeat('a', 4), false],
    '5 caracteres' => [str_repeat('a', 5), true],
    '150 caracteres' => [str_repeat('a', 150), true],
    '151 caracteres' => [str_repeat('a', 151), false],
    'solo espacios' => ['          ', false],
]);

it('valida los límites de la descripción', function (string $description, bool $valid) {
    $response = $this->actingAs($this->user)->postJson('/api/v1/tickets', [...$this->valid, 'description' => $description]);

    $valid ? $response->assertCreated() : $response->assertJsonValidationErrors(['description']);
})->with([
    '9 caracteres' => [str_repeat('a', 9), false],
    '10 caracteres' => [str_repeat('a', 10), true],
    '10 000 caracteres' => [str_repeat('a', 10000), true],
    '10 001 caracteres' => [str_repeat('a', 10001), false],
    'solo espacios' => [str_repeat(' ', 20), false],
]);

it('responde la validación en el idioma de la cuenta', function () {
    $this->actingAs($this->user)
        ->postJson('/api/v1/tickets', ['description' => $this->valid['description']])
        ->assertJsonValidationErrors(['title' => 'El campo título es obligatorio.']);

    $this->actingAs(User::factory()->english()->create())
        ->postJson('/api/v1/tickets', ['description' => $this->valid['description']])
        ->assertJsonValidationErrors(['title' => 'The title field is required.']);
});

it('no crea nada si falla la validación', function () {
    $this->actingAs($this->user)->postJson('/api/v1/tickets', ['title' => 'x'])->assertUnprocessable();

    expect(Ticket::query()->count())->toBe(0);
});

it('exige sesión para crear', function () {
    $this->postJson('/api/v1/tickets', $this->valid)->assertUnauthorized();
});
