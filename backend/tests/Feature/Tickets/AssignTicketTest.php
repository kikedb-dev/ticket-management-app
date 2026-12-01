<?php

use App\Enums\TicketActivityEvent;
use App\Models\Ticket;
use App\Models\TicketActivity;
use App\Models\User;
use Illuminate\Database\Events\QueryExecuted;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Testing\TestResponse;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->admin = User::factory()->admin()->create();
    $this->otherAdmin = User::factory()->admin()->create();
    $this->owner = User::factory()->create();
    $this->agent = User::factory()->agent()->create();
    $this->otherAgent = User::factory()->agent()->create();

    $this->ticket = Ticket::factory()->create(['requester_id' => $this->owner->id]);
});

function assign(object $test, User $actor, Ticket $ticket, ?int $assigneeId, ?int $version = null): TestResponse
{
    return $test->actingAs($actor)->putJson("/api/v1/tickets/{$ticket->id}/assignee", [
        'assignee_id' => $assigneeId,
        'version' => $version ?? $ticket->fresh()->version,
    ]);
}

it('asigna un agente, incrementa la versión y registra la actividad', function () {
    assign($this, $this->admin, $this->ticket, $this->agent->id)
        ->assertOk()
        ->assertJsonPath('data.assignee', ['id' => $this->agent->id, 'name' => $this->agent->name])
        ->assertJsonPath('data.version', 2);

    $activity = $this->ticket->activities()->sole();

    expect($this->ticket->fresh()->assignee_id)->toBe($this->agent->id)
        ->and($activity->event)->toBe(TicketActivityEvent::AssigneeChanged)
        ->and($activity->actor_id)->toBe($this->admin->id)
        ->and($activity->changes)->toMatchArray(['from' => null, 'to' => $this->agent->id]);
});

it('permite asignar a otro administrador y reasignar', function () {
    assign($this, $this->admin, $this->ticket, $this->otherAdmin->id)->assertOk();
    assign($this, $this->admin, $this->ticket, $this->agent->id)->assertOk()->assertJsonPath('data.version', 3);

    expect($this->ticket->activities()->count())->toBe(2)
        ->and($this->ticket->activities()->latest('id')->first()->changes)
        ->toMatchArray(['from' => $this->otherAdmin->id, 'to' => $this->agent->id]);
});

it('quita el responsable de un ticket abierto', function () {
    $ticket = Ticket::factory()->assigned($this->agent)->create();

    assign($this, $this->admin, $ticket, null)
        ->assertOk()
        ->assertJsonPath('data.assignee', null);
});

it('no cambia nada al asignar el mismo responsable', function () {
    $ticket = Ticket::factory()->assigned($this->agent)->create();

    assign($this, $this->admin, $ticket, $this->agent->id)
        ->assertOk()
        ->assertJsonPath('data.version', 1);

    expect($ticket->activities()->count())->toBe(0);
});

it('rechaza asignar a un solicitante o a una cuenta inexistente', function (string $case) {
    $id = $case === 'solicitante' ? $this->owner->id : 999999;

    assign($this, $this->admin, $this->ticket, $id)
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['assignee_id']);

    expect($this->ticket->fresh()->assignee_id)->toBeNull();
})->with(['solicitante', 'inexistente']);

it('rechaza reasignar un ticket resuelto sin reabrirlo (RN-06)', function () {
    $ticket = Ticket::factory()->resolved($this->agent)->create();

    assign($this, $this->admin, $ticket, $this->otherAgent->id)
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['assignee_id' => 'No se puede cambiar el responsable de un ticket resuelto. Reábrelo primero.']);

    expect($ticket->fresh()->assignee_id)->toBe($this->agent->id)
        ->and($ticket->activities()->count())->toBe(0);
});

it('rechaza quitar el responsable de un ticket en progreso (RN-06)', function () {
    $ticket = Ticket::factory()->inProgress($this->agent)->create();

    assign($this, $this->admin, $ticket, null)
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['assignee_id' => 'Un ticket en progreso debe tener responsable.']);
});

it('permite reasignar un ticket en progreso a otro agente', function () {
    $ticket = Ticket::factory()->inProgress($this->agent)->create();

    assign($this, $this->admin, $ticket, $this->otherAgent->id)->assertOk();
});

it('exige la versión', function () {
    $this->actingAs($this->admin)
        ->putJson("/api/v1/tickets/{$this->ticket->id}/assignee", ['assignee_id' => $this->agent->id])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['version']);
});

it('responde 409 con versión desactualizada y conserva el cambio anterior (DEC-011)', function () {
    $staleVersion = $this->ticket->version;

    assign($this, $this->admin, $this->ticket, $this->agent->id, $staleVersion)->assertOk();

    assign($this, $this->otherAdmin, $this->ticket, $this->otherAgent->id, $staleVersion)
        ->assertConflict()
        ->assertExactJson([
            'message' => 'Alguien actualizó este ticket mientras lo editabas. Revisa la información vigente y vuelve a intentarlo.',
            'current_version' => 2,
        ]);

    expect($this->ticket->fresh()->assignee_id)->toBe($this->agent->id)
        ->and($this->ticket->fresh()->version)->toBe(2)
        ->and(TicketActivity::query()->count())->toBe(1);
});

it('detecta un cambio simultáneo entre la lectura y la escritura', function () {
    // Simula a otra persona que modifica el ticket justo después de que la operación lo lee.
    // La primera lectura de `tickets` es la de la ruta; la segunda, la de AssignTicket dentro
    // de la transacción. Se interfiere después de la segunda para que pase el primer control de
    // versión y el conflicto lo detecte la actualización condicionada (Ticket::updateVersioned).
    $reads = 0;
    DB::listen(function (QueryExecuted $query) use (&$reads) {
        if (str_starts_with($query->sql, 'select') && str_contains($query->sql, '`tickets`') && ++$reads === 2) {
            DB::table('tickets')->where('id', $this->ticket->id)->update(['version' => 7]);
        }
    });

    assign($this, $this->admin, $this->ticket, $this->agent->id, 1)
        ->assertConflict()
        ->assertJsonPath('current_version', 7);

    expect($this->ticket->fresh()->assignee_id)->toBeNull()
        ->and(TicketActivity::query()->count())->toBe(0);
});

it('responde el 409 en el idioma de la cuenta', function () {
    assign($this, $this->admin, $this->ticket, $this->agent->id, 1)->assertOk();

    $english = User::factory()->admin()->english()->create();

    assign($this, $english, $this->ticket, $this->otherAgent->id, 1)
        ->assertConflict()
        ->assertJsonPath('message', 'Someone updated this ticket while you were editing it. Review the current information and try again.');
});

it('prohíbe asignar a solicitantes y agentes que ven el ticket (403)', function () {
    $ticket = Ticket::factory()->inProgress($this->agent)->create(['requester_id' => $this->owner->id]);

    assign($this, $this->owner, $ticket, $this->otherAgent->id)
        ->assertForbidden()
        ->assertExactJson(['message' => 'No tienes permiso para realizar esta acción.']);

    assign($this, $this->agent, $ticket, $this->otherAgent->id)->assertForbidden();

    expect($ticket->fresh()->assignee_id)->toBe($this->agent->id);
});

it('responde 404 a un agente que no ve el ticket', function () {
    assign($this, $this->otherAgent, $this->ticket, $this->otherAgent->id)->assertNotFound();
});

it('quita el acceso al agente reasignado (RN-12)', function () {
    $ticket = Ticket::factory()->assigned($this->agent)->create(['requester_id' => $this->owner->id]);

    $this->actingAs($this->agent)->getJson("/api/v1/tickets/{$ticket->id}")->assertOk();

    assign($this, $this->admin, $ticket, $this->otherAgent->id)->assertOk();

    $this->actingAs($this->agent)->getJson("/api/v1/tickets/{$ticket->id}")->assertNotFound();
    $this->actingAs($this->otherAgent)->getJson("/api/v1/tickets/{$ticket->id}")->assertOk();
});

it('exige sesión para asignar', function () {
    $this->putJson("/api/v1/tickets/{$this->ticket->id}/assignee", ['assignee_id' => null, 'version' => 1])
        ->assertUnauthorized();
});
