<?php

use App\Enums\Locale;
use App\Enums\TicketActivityEvent;
use App\Enums\TicketPriority;
use App\Enums\TicketStatus;
use App\Enums\UserRole;
use App\Models\Comment;
use App\Models\Ticket;
use App\Models\TicketActivity;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

it('crea cuentas como solicitante y en español por defecto', function () {
    $user = User::query()->create([
        'name' => 'Cuenta nueva',
        'email' => 'nueva@demo.test',
        'password' => 'clave-de-prueba',
    ])->fresh();

    expect($user->role)->toBe(UserRole::User)
        ->and($user->locale)->toBe(Locale::Es);
});

it('no permite asignar el rol ni el idioma en bloque', function () {
    $user = new User([
        'name' => 'Intento',
        'email' => 'intento@demo.test',
        'password' => 'clave-de-prueba',
        'role' => 'admin',
        'locale' => 'en',
    ]);

    expect($user->role)->toBe(UserRole::User)
        ->and($user->locale)->toBe(Locale::Es);
});

it('crea tickets abiertos, de prioridad media, sin responsable y en versión 1', function () {
    $ticket = Ticket::factory()->create()->fresh();

    expect($ticket->status)->toBe(TicketStatus::Open)
        ->and($ticket->priority)->toBe(TicketPriority::Medium)
        ->and($ticket->assignee_id)->toBeNull()
        ->and($ticket->resolved_at)->toBeNull()
        ->and($ticket->version)->toBe(1);
});

it('solo acepta título y descripción al crear un ticket en bloque', function () {
    $ticket = new Ticket([
        'title' => 'Título válido',
        'description' => 'Descripción suficientemente larga',
        'status' => 'resolved',
        'priority' => 'high',
        'assignee_id' => 99,
        'version' => 10,
    ]);

    expect($ticket->title)->toBe('Título válido')
        ->and($ticket->status)->toBe(TicketStatus::Open)
        ->and($ticket->priority)->toBe(TicketPriority::Medium)
        ->and($ticket->assignee_id)->toBeNull()
        ->and($ticket->version)->toBe(1);
});

it('genera tickets en progreso y resueltos con responsable', function () {
    $inProgress = Ticket::factory()->inProgress()->create();
    $resolved = Ticket::factory()->resolved()->create();

    expect($inProgress->status)->toBe(TicketStatus::InProgress)
        ->and($inProgress->assignee->role->canBeAssignee())->toBeTrue()
        ->and($inProgress->resolved_at)->toBeNull()
        ->and($resolved->status)->toBe(TicketStatus::Resolved)
        ->and($resolved->assignee)->not->toBeNull()
        ->and($resolved->resolved_at)->not->toBeNull();
});

it('relaciona tickets con solicitante, responsable, comentarios y actividad', function () {
    $agent = User::factory()->agent()->create();
    $ticket = Ticket::factory()->inProgress($agent)->create();
    Comment::factory()->for($ticket)->create(['author_id' => $agent->id]);
    TicketActivity::factory()->for($ticket)->create(['actor_id' => $ticket->requester_id]);

    expect($ticket->requester->requestedTickets->pluck('id')->all())->toBe([$ticket->id])
        ->and($agent->assignedTickets->pluck('id')->all())->toBe([$ticket->id])
        ->and($ticket->comments)->toHaveCount(1)
        ->and($ticket->comments->first()->author->is($agent))->toBeTrue()
        ->and($ticket->activities)->toHaveCount(1);
});

it('guarda la actividad como evento inmutable con cambios en JSON', function () {
    $activity = TicketActivity::factory()->create([
        'event' => TicketActivityEvent::PriorityChanged,
        'changes' => ['from' => 'medium', 'to' => 'high'],
    ])->fresh();

    expect($activity->event)->toBe(TicketActivityEvent::PriorityChanged)
        ->and($activity->changes)->toHaveCount(2)->toMatchArray(['from' => 'medium', 'to' => 'high'])
        ->and($activity->created_at)->not->toBeNull()
        ->and(array_key_exists('updated_at', $activity->getAttributes()))->toBeFalse();
});

it('impide eliminar un usuario que tiene tickets', function () {
    $ticket = Ticket::factory()->create();

    expect(fn () => $ticket->requester->delete())
        ->toThrow(QueryException::class);
});
