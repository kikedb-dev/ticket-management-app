<?php

use App\Enums\TicketPriority;
use App\Models\Ticket;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Testing\TestResponse;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->owner = User::factory()->create();
    $this->otherUser = User::factory()->create();
    $this->agent = User::factory()->agent()->create();
    $this->admin = User::factory()->admin()->create();

    $this->vpn = Ticket::factory()->inProgress($this->agent)->priority(TicketPriority::High)
        ->create(['requester_id' => $this->owner->id, 'title' => 'No puedo acceder a la VPN', 'created_at' => now()->subDays(3)]);
    $this->printer = Ticket::factory()
        ->create(['requester_id' => $this->owner->id, 'title' => 'La impresora imprime en blanco', 'created_at' => now()->subDays(2)]);
    $this->foreign = Ticket::factory()->resolved($this->agent)->priority(TicketPriority::Low)
        ->create(['requester_id' => $this->otherUser->id, 'title' => 'Pantalla de la sala parpadea', 'created_at' => now()->subDay()]);
    $this->agentOwn = Ticket::factory()
        ->create(['requester_id' => $this->agent->id, 'title' => 'Necesito un segundo monitor', 'description' => 'Pedido con 100% de urgencia', 'created_at' => now()]);
});

/**
 * @return list<int>
 */
function listedIds(TestResponse $response): array
{
    return array_column($response->json('data'), 'id');
}

it('lista solo el ámbito visible de cada rol, del más nuevo al más antiguo', function () {
    expect(listedIds($this->actingAs($this->owner)->getJson('/api/v1/tickets')->assertOk()))
        ->toBe([$this->printer->id, $this->vpn->id])
        ->and(listedIds($this->actingAs($this->agent)->getJson('/api/v1/tickets')))
        ->toBe([$this->agentOwn->id, $this->foreign->id, $this->vpn->id])
        ->and(listedIds($this->actingAs($this->admin)->getJson('/api/v1/tickets')))
        ->toBe([$this->agentOwn->id, $this->foreign->id, $this->printer->id, $this->vpn->id]);
});

it('devuelve el formato de resumen sin descripción ni correos', function () {
    $item = $this->actingAs($this->owner)->getJson('/api/v1/tickets')->json('data.1');

    expect($item)->toBe([
        'id' => $this->vpn->id,
        'title' => 'No puedo acceder a la VPN',
        'status' => 'in_progress',
        'priority' => 'high',
        'requester' => ['id' => $this->owner->id, 'name' => $this->owner->name],
        'assignee' => ['id' => $this->agent->id, 'name' => $this->agent->name],
        'created_at' => $this->vpn->created_at->toIso8601String(),
    ]);
});

it('cuenta y pagina dentro del ámbito visible', function () {
    Ticket::factory()->count(25)->create(['requester_id' => $this->otherUser->id]);

    $this->actingAs($this->owner)->getJson('/api/v1/tickets')
        ->assertJsonPath('meta.total', 2)
        ->assertJsonCount(2, 'data');
});

it('pagina con 20 por defecto y respeta per_page', function () {
    Ticket::factory()->count(30)->create(['requester_id' => $this->owner->id]);

    $this->actingAs($this->owner)->getJson('/api/v1/tickets')
        ->assertJsonPath('meta.per_page', 20)
        ->assertJsonPath('meta.total', 32)
        ->assertJsonCount(20, 'data');

    $this->actingAs($this->owner)->getJson('/api/v1/tickets?per_page=5&page=2')
        ->assertJsonPath('meta.current_page', 2)
        ->assertJsonCount(5, 'data');
});

it('desempata por ID cuando la fecha de creación coincide', function () {
    $moment = now()->subHour();
    $first = Ticket::factory()->create(['requester_id' => $this->otherUser->id, 'created_at' => $moment]);
    $second = Ticket::factory()->create(['requester_id' => $this->otherUser->id, 'created_at' => $moment]);

    expect(listedIds($this->actingAs($this->otherUser)->getJson('/api/v1/tickets')))
        ->toBe([$second->id, $first->id, $this->foreign->id]);
});

it('busca por texto en título y descripción', function () {
    expect(listedIds($this->actingAs($this->admin)->getJson('/api/v1/tickets?q=impresora')))->toBe([$this->printer->id])
        ->and(listedIds($this->actingAs($this->admin)->getJson('/api/v1/tickets?q=urgencia')))->toBe([$this->agentOwn->id]);
});

it('busca por ID exacto', function () {
    expect(listedIds($this->actingAs($this->admin)->getJson("/api/v1/tickets?q={$this->vpn->id}")))
        ->toContain($this->vpn->id);
});

it('trata los comodines de búsqueda como texto', function () {
    expect(listedIds($this->actingAs($this->admin)->getJson('/api/v1/tickets?q='.urlencode('%'))))->toBe([$this->agentOwn->id])
        ->and(listedIds($this->actingAs($this->admin)->getJson('/api/v1/tickets?q=_')))->toBe([]);
});

it('no encuentra tickets ajenos al buscar', function () {
    expect(listedIds($this->actingAs($this->owner)->getJson('/api/v1/tickets?q=Pantalla')))->toBe([])
        ->and(listedIds($this->actingAs($this->owner)->getJson("/api/v1/tickets?q={$this->foreign->id}")))->toBe([]);
});

it('filtra por uno o varios estados', function () {
    expect(listedIds($this->actingAs($this->admin)->getJson('/api/v1/tickets?status=resolved')))->toBe([$this->foreign->id])
        ->and(listedIds($this->actingAs($this->admin)->getJson('/api/v1/tickets?status=open,in_progress')))
        ->toBe([$this->agentOwn->id, $this->printer->id, $this->vpn->id]);
});

it('filtra por prioridad, responsable y tickets sin asignar', function () {
    expect(listedIds($this->actingAs($this->admin)->getJson('/api/v1/tickets?priority=high,low')))
        ->toBe([$this->foreign->id, $this->vpn->id])
        ->and(listedIds($this->actingAs($this->admin)->getJson("/api/v1/tickets?assignee={$this->agent->id}")))
        ->toBe([$this->foreign->id, $this->vpn->id])
        ->and(listedIds($this->actingAs($this->admin)->getJson('/api/v1/tickets?assignee=none')))
        ->toBe([$this->agentOwn->id, $this->printer->id]);
});

it('combina filtros', function () {
    expect(listedIds($this->actingAs($this->admin)->getJson("/api/v1/tickets?status=in_progress,resolved&assignee={$this->agent->id}&priority=high")))
        ->toBe([$this->vpn->id]);
});

it('separa mis solicitudes de los asignados a mí', function () {
    expect(listedIds($this->actingAs($this->agent)->getJson('/api/v1/tickets?view=mine')))->toBe([$this->agentOwn->id])
        ->and(listedIds($this->actingAs($this->agent)->getJson('/api/v1/tickets?view=assigned')))
        ->toBe([$this->foreign->id, $this->vpn->id]);
});

it('rechaza filtros no permitidos', function (string $query, string $field) {
    $this->actingAs($this->admin)->getJson("/api/v1/tickets?{$query}")
        ->assertUnprocessable()
        ->assertJsonValidationErrors([$field]);
})->with([
    'estado desconocido' => ['status=open,cerrado', 'statuses.1'],
    'prioridad desconocida' => ['priority=urgente', 'priorities.0'],
    'responsable inválido' => ['assignee=abc', 'assignee'],
    'vista desconocida' => ['view=todos', 'view'],
    'per_page mayor a 100' => ['per_page=101', 'per_page'],
    'per_page cero' => ['per_page=0', 'per_page'],
    'búsqueda demasiado larga' => ['q='.str_repeat('a', 151), 'q'],
]);

it('carga solicitante y responsable sin una consulta por fila', function () {
    Ticket::factory()->count(15)->assigned($this->agent)->create(['requester_id' => $this->otherUser->id]);

    DB::enableQueryLog();
    $this->actingAs($this->admin)->getJson('/api/v1/tickets')->assertOk();
    $queries = count(DB::getQueryLog());
    DB::disableQueryLog();

    expect($queries)->toBeLessThanOrEqual(6);
});

it('exige sesión para listar', function () {
    $this->getJson('/api/v1/tickets')->assertUnauthorized();
});
