<?php

use App\Enums\TicketActivityEvent;
use App\Models\Ticket;
use App\Models\TicketActivity;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->admin = User::factory()->admin()->create(['name' => 'Carla Méndez']);
    $this->owner = User::factory()->create(['name' => 'Diego Fuentes']);
    $this->agent = User::factory()->agent()->create(['name' => 'Marta Soto']);
    $this->otherAgent = User::factory()->agent()->create(['name' => 'Javier Rojas']);

    $this->ticket = Ticket::factory()->inProgress($this->agent)->create(['requester_id' => $this->owner->id]);
});

function activitiesUrl(Ticket $ticket): string
{
    return "/api/v1/tickets/{$ticket->id}/activities";
}

function activity(Ticket $ticket, User $actor, TicketActivityEvent $event, ?array $changes = null): TicketActivity
{
    return TicketActivity::factory()->for($ticket)->for($actor, 'actor')->create([
        'event' => $event,
        'changes' => $changes,
    ]);
}

it('registra y muestra el recorrido completo, del más nuevo al más antiguo', function () {
    $this->travelTo(now()->parse('2026-12-01 12:00:00'));
    $id = $this->actingAs($this->owner)
        ->postJson('/api/v1/tickets', ['title' => 'No puedo entrar a la VPN', 'description' => 'Falla al validar el usuario.'])
        ->assertCreated()
        ->json('data.id');
    $ticket = Ticket::findOrFail($id);

    $this->travel(1)->minutes();
    $this->actingAs($this->admin)->putJson("/api/v1/tickets/{$id}/assignee", ['assignee_id' => $this->agent->id, 'version' => 1])->assertOk();
    $this->travel(1)->minutes();
    $this->actingAs($this->agent)->putJson("/api/v1/tickets/{$id}/status", ['status' => 'in_progress', 'version' => 2])->assertOk();
    $this->travel(1)->minutes();
    $this->actingAs($this->admin)->putJson("/api/v1/tickets/{$id}/priority", ['priority' => 'high', 'version' => 3])->assertOk();
    $this->travel(1)->minutes();
    $this->actingAs($this->agent)->putJson("/api/v1/tickets/{$id}/status", ['status' => 'resolved', 'version' => 4])->assertOk();

    $data = $this->actingAs($this->admin)->getJson(activitiesUrl($ticket))
        ->assertOk()
        ->assertJsonPath('meta.total', 5)
        ->json('data');

    $marta = ['id' => $this->agent->id, 'name' => 'Marta Soto'];

    expect(collect($data)->map(fn (array $item): array => [$item['event'], $item['actor']['name'], $item['changes']])->all())
        ->toBe([
            ['status_changed', 'Marta Soto', ['from' => 'in_progress', 'to' => 'resolved']],
            ['priority_changed', 'Carla Méndez', ['from' => 'medium', 'to' => 'high']],
            ['status_changed', 'Marta Soto', ['from' => 'open', 'to' => 'in_progress']],
            ['assignee_changed', 'Carla Méndez', ['from' => null, 'to' => $marta]],
            ['created', 'Diego Fuentes', null],
        ])
        ->and($data[4]['created_at'])->toBe('2026-12-01T12:00:00+00:00')
        ->and($data[0]['created_at'])->toBe('2026-12-01T12:04:00+00:00');
});

it('entrega cada evento con su forma completa', function () {
    $event = activity($this->ticket, $this->admin, TicketActivityEvent::AssigneeChanged, ['from' => $this->agent->id, 'to' => $this->otherAgent->id]);

    $this->actingAs($this->admin)->getJson(activitiesUrl($this->ticket))
        ->assertOk()
        ->assertJsonPath('data', [[
            'id' => $event->id,
            'event' => 'assignee_changed',
            'actor' => ['id' => $this->admin->id, 'name' => 'Carla Méndez'],
            'changes' => [
                'from' => ['id' => $this->agent->id, 'name' => 'Marta Soto'],
                'to' => ['id' => $this->otherAgent->id, 'name' => 'Javier Rojas'],
            ],
            'created_at' => $event->created_at->toIso8601String(),
        ]])
        ->assertJsonStructure(['links' => ['first', 'last', 'prev', 'next'], 'meta' => ['current_page', 'last_page', 'per_page', 'total']])
        ->assertJsonPath('meta.per_page', 20);
});

it('muestra null al quitar el responsable', function () {
    activity($this->ticket, $this->admin, TicketActivityEvent::AssigneeChanged, ['from' => $this->agent->id, 'to' => null]);

    $this->actingAs($this->admin)->getJson(activitiesUrl($this->ticket))
        ->assertJsonPath('data.0.changes', ['from' => ['id' => $this->agent->id, 'name' => 'Marta Soto'], 'to' => null]);
});

it('solo incluye los eventos del ticket consultado', function () {
    activity($this->ticket, $this->admin, TicketActivityEvent::Created);
    activity(Ticket::factory()->create(), $this->admin, TicketActivityEvent::Created);

    $this->actingAs($this->admin)->getJson(activitiesUrl($this->ticket))
        ->assertJsonCount(1, 'data');
});

it('desempata por ID los eventos del mismo instante', function () {
    $this->freezeTime();
    $first = activity($this->ticket, $this->admin, TicketActivityEvent::Created);
    $second = activity($this->ticket, $this->admin, TicketActivityEvent::Created);

    $this->actingAs($this->admin)->getJson(activitiesUrl($this->ticket))
        ->assertJsonPath('data.*.id', [$second->id, $first->id]);
});

it('pagina el historial', function () {
    TicketActivity::factory()->count(5)->for($this->ticket)->create();

    $this->actingAs($this->admin)->getJson(activitiesUrl($this->ticket).'?per_page=2&page=3')
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('meta.last_page', 3);
});

it('rechaza parámetros de paginación fuera de rango', function (string $query, string $field) {
    $this->actingAs($this->admin)->getJson(activitiesUrl($this->ticket).$query)
        ->assertUnprocessable()
        ->assertOnlyJsonValidationErrors([$field]);
})->with([
    'per_page sobre el máximo' => ['?per_page=101', 'per_page'],
    'página cero' => ['?page=0', 'page'],
]);

it('carga actores y responsables sin una consulta por evento', function () {
    foreach (range(1, 10) as $i) {
        $from = User::factory()->agent()->create();
        $to = User::factory()->agent()->create();
        activity($this->ticket, User::factory()->admin()->create(), TicketActivityEvent::AssigneeChanged, ['from' => $from->id, 'to' => $to->id]);
    }

    DB::enableQueryLog();
    $this->actingAs($this->admin)->getJson(activitiesUrl($this->ticket))->assertOk();
    $queries = count(DB::getQueryLog());
    DB::disableQueryLog();

    expect($queries)->toBeLessThanOrEqual(5);
});

it('prohíbe el historial al solicitante y al agente responsable (403)', function (string $profile) {
    $this->actingAs($this->{$profile})->getJson(activitiesUrl($this->ticket))
        ->assertForbidden()
        ->assertExactJson(['message' => 'No tienes permiso para realizar esta acción.']);
})->with(['solicitante' => 'owner', 'agente responsable' => 'agent']);

it('responde 404 a quien no ve el ticket', function () {
    $this->actingAs($this->otherAgent)->getJson(activitiesUrl($this->ticket))->assertNotFound();
});

it('exige sesión para ver el historial', function () {
    $this->getJson(activitiesUrl($this->ticket))->assertUnauthorized();
});
