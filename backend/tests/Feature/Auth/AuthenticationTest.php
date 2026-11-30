<?php

use App\Http\Requests\Auth\LoginRequest;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

/**
 * Origen de la SPA en desarrollo; Sanctum solo usa la sesión para solicitudes de un origen confiable.
 */
const SPA_ORIGIN = 'http://127.0.0.1:5173';

beforeEach(function () {
    $this->user = User::factory()->agent()->create([
        'email' => 'marta.soto@demo.test',
        'password' => 'clave-correcta',
    ]);
});

it('inicia sesión con credenciales válidas y devuelve el usuario sin datos sensibles', function () {
    $response = $this->postJson('/login', [
        'email' => 'marta.soto@demo.test',
        'password' => 'clave-correcta',
    ]);

    $response->assertOk()
        ->assertExactJson(['data' => [
            'id' => $this->user->id,
            'name' => $this->user->name,
            'email' => 'marta.soto@demo.test',
            'role' => 'agent',
            'locale' => 'es',
        ]]);

    $this->assertAuthenticatedAs($this->user);
});

it('acepta el correo con mayúsculas y espacios', function () {
    $this->postJson('/login', [
        'email' => '  Marta.Soto@DEMO.test ',
        'password' => 'clave-correcta',
    ])->assertOk();

    $this->assertAuthenticatedAs($this->user);
});

it('rechaza una contraseña incorrecta sin crear sesión', function () {
    $this->postJson('/login', [
        'email' => 'marta.soto@demo.test',
        'password' => 'incorrecta',
    ])->assertUnprocessable()
        ->assertJsonValidationErrors(['email' => 'Estas credenciales no coinciden con nuestros registros.']);

    $this->assertGuest();
});

it('responde igual cuando el correo no existe', function () {
    $this->postJson('/login', [
        'email' => 'no.existe@demo.test',
        'password' => 'cualquiera',
    ])->assertUnprocessable()
        ->assertJsonValidationErrors(['email' => 'Estas credenciales no coinciden con nuestros registros.']);
});

it('exige correo y contraseña', function () {
    $this->postJson('/login', [])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['email', 'password']);
});

it('bloquea con 429 tras cinco intentos fallidos, incluso con la contraseña correcta', function () {
    foreach (range(1, LoginRequest::MAX_ATTEMPTS) as $attempt) {
        $this->postJson('/login', [
            'email' => 'marta.soto@demo.test',
            'password' => 'incorrecta',
        ])->assertUnprocessable();
    }

    $this->postJson('/login', [
        'email' => 'marta.soto@demo.test',
        'password' => 'clave-correcta',
    ])->assertTooManyRequests()
        ->assertHeader('Retry-After');

    $this->assertGuest();
});

it('devuelve 401 al consultar el usuario actual sin sesión', function () {
    $this->getJson('/api/v1/me')
        ->assertUnauthorized()
        ->assertJsonStructure(['message']);
});

it('devuelve el usuario actual con la sesión iniciada', function () {
    $this->actingAs($this->user)
        ->getJson('/api/v1/me')
        ->assertOk()
        ->assertJsonPath('data.email', 'marta.soto@demo.test')
        ->assertJsonMissingPath('data.password');
});

it('mantiene la sesión entre el login y el usuario actual desde el origen de la SPA', function () {
    $this->withHeader('Origin', SPA_ORIGIN)
        ->postJson('/login', ['email' => 'marta.soto@demo.test', 'password' => 'clave-correcta'])
        ->assertOk();

    $this->withHeader('Origin', SPA_ORIGIN)
        ->getJson('/api/v1/me')
        ->assertOk()
        ->assertJsonPath('data.id', $this->user->id);
});

it('cierra la sesión con 204', function () {
    $this->actingAs($this->user)
        ->postJson('/logout')
        ->assertNoContent();

    $this->assertGuest('web');
});

it('devuelve 401 al cerrar sesión sin haberla iniciado', function () {
    $this->postJson('/logout')->assertUnauthorized();
});
