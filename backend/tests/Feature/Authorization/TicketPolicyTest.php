<?php

use App\Models\Ticket;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Route;

uses(RefreshDatabase::class);

/**
 * Seis perfiles frente a un ticket solicitado por "owner" y asignado a "assignedAgent".
 * "agentRequester" es un agente que actúa como solicitante de otro ticket.
 */
beforeEach(function () {
    $this->profiles = [
        'owner' => User::factory()->create(),
        'otherUser' => User::factory()->create(),
        'assignedAgent' => User::factory()->agent()->create(),
        'otherAgent' => User::factory()->agent()->create(),
        'agentRequester' => User::factory()->agent()->create(),
        'admin' => User::factory()->admin()->create(),
    ];

    $this->ticket = Ticket::factory()
        ->inProgress($this->profiles['assignedAgent'])
        ->create(['requester_id' => $this->profiles['owner']->id]);

    $this->agentOwnTicket = Ticket::factory()
        ->create(['requester_id' => $this->profiles['agentRequester']->id]);
});

it('aplica la matriz de permisos sobre un ticket', function (string $ability, array $allowed) {
    foreach ($this->profiles as $name => $user) {
        expect($user->can($ability, $this->ticket))
            ->toBe(in_array($name, $allowed, true), "{$name} → {$ability}");
    }
})->with([
    'ver el detalle' => ['view', ['owner', 'assignedAgent', 'admin']],
    'comentar' => ['comment', ['owner', 'assignedAgent', 'admin']],
    'asignar' => ['assign', ['admin']],
    'cambiar prioridad' => ['changePriority', ['admin']],
    'cambiar estado' => ['changeStatus', ['assignedAgent', 'admin']],
    'avanzar estado' => ['advanceStatus', ['assignedAgent', 'admin']],
    'devolver a abierto' => ['returnToOpen', ['admin']],
    'reabrir' => ['reopen', ['admin']],
    'ver historial' => ['viewHistory', ['admin']],
    'editar' => ['update', []],
    'eliminar' => ['delete', []],
]);

it('permite a todas las cuentas crear y listar tickets', function () {
    foreach ($this->profiles as $name => $user) {
        expect($user->can('create', Ticket::class))->toBeTrue("{$name} → create")
            ->and($user->can('viewAny', Ticket::class))->toBeTrue("{$name} → viewAny");
    }
});

it('trata al agente como solicitante en los tickets que él creó', function () {
    $agent = $this->profiles['agentRequester'];

    expect($agent->can('view', $this->agentOwnTicket))->toBeTrue()
        ->and($agent->can('comment', $this->agentOwnTicket))->toBeTrue()
        ->and($agent->can('advanceStatus', $this->agentOwnTicket))->toBeFalse()
        ->and($agent->can('assign', $this->agentOwnTicket))->toBeFalse();
});

it('no permite comentar tickets resueltos a nadie (RN-08)', function () {
    $resolved = Ticket::factory()
        ->resolved($this->profiles['assignedAgent'])
        ->create(['requester_id' => $this->profiles['owner']->id]);

    foreach ($this->profiles as $name => $user) {
        expect($user->can('comment', $resolved))->toBeFalse("{$name} → comment");
    }
});

describe('por HTTP', function () {
    beforeEach(function () {
        Route::middleware(['api', 'auth:sanctum'])->group(function () {
            Route::get('/api/testing/tickets/{ticket}', fn (Ticket $ticket) => ['id' => $ticket->id])
                ->can('view', 'ticket');
            Route::patch('/api/testing/tickets/{ticket}/priority', fn (Ticket $ticket) => ['id' => $ticket->id])
                ->can('changePriority', 'ticket');
        });
    });

    it('responde 404 cuando el ticket está fuera del ámbito visible', function () {
        $this->actingAs($this->profiles['otherUser'])
            ->getJson("/api/testing/tickets/{$this->ticket->id}")
            ->assertNotFound();

        $this->actingAs($this->profiles['otherAgent'])
            ->getJson("/api/testing/tickets/{$this->ticket->id}")
            ->assertNotFound();
    });

    it('responde igual a un ticket ajeno y a uno inexistente', function () {
        $this->actingAs($this->profiles['otherUser'])
            ->getJson('/api/testing/tickets/999999')
            ->assertNotFound();
    });

    it('permite ver el ticket a quien está en su ámbito', function () {
        foreach (['owner', 'assignedAgent', 'admin'] as $name) {
            $this->actingAs($this->profiles[$name])
                ->getJson("/api/testing/tickets/{$this->ticket->id}")
                ->assertOk()
                ->assertJsonPath('id', $this->ticket->id);
        }
    });

    it('responde 403 a una operación prohibida sobre un ticket visible', function () {
        $this->actingAs($this->profiles['owner'])
            ->patchJson("/api/testing/tickets/{$this->ticket->id}/priority")
            ->assertForbidden();

        $this->actingAs($this->profiles['admin'])
            ->patchJson("/api/testing/tickets/{$this->ticket->id}/priority")
            ->assertOk();
    });
});
