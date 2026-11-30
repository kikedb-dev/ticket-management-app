<?php

use App\Models\Ticket;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->owner = User::factory()->create();
    $this->otherUser = User::factory()->create();
    $this->agent = User::factory()->agent()->create();
    $this->otherAgent = User::factory()->agent()->create();
    $this->admin = User::factory()->admin()->create();

    $this->ticket = Ticket::factory()->inProgress($this->agent)->create(['requester_id' => $this->owner->id]);
});

it('muestra el detalle completo a quien puede verlo', function () {
    $this->actingAs($this->owner)->getJson("/api/v1/tickets/{$this->ticket->id}")
        ->assertOk()
        ->assertJsonStructure(['data' => [
            'id', 'title', 'description', 'status', 'priority', 'requester', 'assignee',
            'created_at', 'updated_at', 'resolved_at', 'version', 'can',
        ]])
        ->assertJsonPath('data.description', $this->ticket->description)
        ->assertJsonMissingPath('data.requester.email');
});

it('responde 404 a un ticket ajeno y a uno inexistente, sin diferencia', function () {
    $foreign = $this->actingAs($this->otherUser)->getJson("/api/v1/tickets/{$this->ticket->id}");
    $missing = $this->actingAs($this->otherUser)->getJson('/api/v1/tickets/999999');

    $foreign->assertNotFound()->assertExactJson(['message' => 'No encontramos lo que buscas o no tienes acceso.']);
    $missing->assertNotFound();
    expect($foreign->json())->toBe($missing->json());

    $this->actingAs($this->otherAgent)->getJson("/api/v1/tickets/{$this->ticket->id}")->assertNotFound();
});

it('exige sesión para ver el detalle', function () {
    $this->getJson("/api/v1/tickets/{$this->ticket->id}")->assertUnauthorized();
});

it('informa las acciones disponibles según el rol', function (string $profile, array $can) {
    $this->actingAs($this->{$profile})->getJson("/api/v1/tickets/{$this->ticket->id}")
        ->assertOk()
        ->assertJsonPath('data.can', $can);
})->with([
    'solicitante' => ['owner', ['comment' => true, 'assign' => false, 'change_priority' => false, 'change_status_to' => [], 'view_history' => false]],
    'agente asignado' => ['agent', ['comment' => true, 'assign' => false, 'change_priority' => false, 'change_status_to' => ['resolved'], 'view_history' => false]],
    'administrador' => ['admin', ['comment' => true, 'assign' => true, 'change_priority' => true, 'change_status_to' => ['resolved', 'open'], 'view_history' => true]],
]);

it('no ofrece pasar a en progreso un ticket sin responsable', function () {
    $open = Ticket::factory()->create(['requester_id' => $this->owner->id]);

    $this->actingAs($this->admin)->getJson("/api/v1/tickets/{$open->id}")
        ->assertJsonPath('data.can.change_status_to', [])
        ->assertJsonPath('data.can.assign', true);
});

it('en un ticket resuelto solo ofrece reabrir al administrador y nadie puede comentar ni reasignar', function () {
    $resolved = Ticket::factory()->resolved($this->agent)->create(['requester_id' => $this->owner->id]);

    $this->actingAs($this->admin)->getJson("/api/v1/tickets/{$resolved->id}")
        ->assertJsonPath('data.can.change_status_to', ['open'])
        ->assertJsonPath('data.can.assign', false)
        ->assertJsonPath('data.can.comment', false);

    $this->actingAs($this->agent)->getJson("/api/v1/tickets/{$resolved->id}")
        ->assertJsonPath('data.can.change_status_to', []);
});
