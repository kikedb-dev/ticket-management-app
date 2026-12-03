<?php

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

it('lista agentes y administradores ordenados por nombre, sin solicitantes ni correos', function () {
    $admin = User::factory()->admin()->create(['name' => 'Carla Méndez']);
    $javier = User::factory()->agent()->create(['name' => 'Javier Rojas']);
    $marta = User::factory()->agent()->create(['name' => 'Marta Soto']);
    User::factory()->create(['name' => 'Ana Lagos']);

    $this->actingAs($admin)->getJson('/api/v1/assignees')
        ->assertOk()
        ->assertExactJson(['data' => [
            ['id' => $admin->id, 'name' => 'Carla Méndez', 'role' => 'admin'],
            ['id' => $javier->id, 'name' => 'Javier Rojas', 'role' => 'agent'],
            ['id' => $marta->id, 'name' => 'Marta Soto', 'role' => 'agent'],
        ]]);
});

it('prohíbe la lista a solicitantes y agentes', function (string $role) {
    $user = User::factory()->{$role}()->create();

    $this->actingAs($user)->getJson('/api/v1/assignees')->assertForbidden();
})->with(['agent']);

it('prohíbe la lista a solicitantes', function () {
    $this->actingAs(User::factory()->create())->getJson('/api/v1/assignees')->assertForbidden();
});

it('exige sesión para ver la lista', function () {
    $this->getJson('/api/v1/assignees')->assertUnauthorized();
});
