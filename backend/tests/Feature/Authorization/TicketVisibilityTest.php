<?php

use App\Models\Ticket;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->owner = User::factory()->create();
    $this->otherUser = User::factory()->create();
    $this->assignedAgent = User::factory()->agent()->create();
    $this->otherAgent = User::factory()->agent()->create();
    $this->admin = User::factory()->admin()->create();

    $this->assignedTicket = Ticket::factory()->inProgress($this->assignedAgent)->create(['requester_id' => $this->owner->id]);
    $this->unassignedTicket = Ticket::factory()->create(['requester_id' => $this->owner->id]);
    $this->otherUserTicket = Ticket::factory()->create(['requester_id' => $this->otherUser->id]);
    $this->agentOwnTicket = Ticket::factory()->create(['requester_id' => $this->assignedAgent->id]);
});

/**
 * @return list<int>
 */
function visibleIds(User $user): array
{
    return Ticket::query()->visibleTo($user)->orderBy('id')->pluck('id')->all();
}

it('muestra al solicitante solo los tickets que creó', function () {
    expect(visibleIds($this->owner))->toBe([$this->assignedTicket->id, $this->unassignedTicket->id])
        ->and(visibleIds($this->otherUser))->toBe([$this->otherUserTicket->id]);
});

it('muestra al agente los tickets asignados y los que creó', function () {
    expect(visibleIds($this->assignedAgent))->toBe([$this->assignedTicket->id, $this->agentOwnTicket->id]);
});

it('no muestra al agente tickets ajenos sin asignar', function () {
    expect(visibleIds($this->otherAgent))->toBe([]);
});

it('muestra al administrador todos los tickets', function () {
    expect(visibleIds($this->admin))->toHaveCount(4);
});

it('quita el acceso al agente reasignado, salvo en los tickets que creó (RN-12)', function () {
    $this->assignedTicket->forceFill(['assignee_id' => $this->otherAgent->id])->save();
    $this->agentOwnTicket->forceFill(['assignee_id' => $this->otherAgent->id])->save();

    expect(visibleIds($this->assignedAgent))->toBe([$this->agentOwnTicket->id])
        ->and(visibleIds($this->otherAgent))->toBe([$this->assignedTicket->id, $this->agentOwnTicket->id]);
});

it('aplica el ámbito antes de contar y paginar', function () {
    Ticket::factory()->count(25)->create(['requester_id' => $this->otherUser->id]);

    $page = Ticket::query()->visibleTo($this->owner)->paginate(20);

    expect($page->total())->toBe(2)
        ->and($page->items())->toHaveCount(2);
});
