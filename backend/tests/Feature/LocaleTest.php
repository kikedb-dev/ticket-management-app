<?php

use App\Enums\Locale;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

it('responde en español cuando no hay sesión', function () {
    $this->postJson('/login', [])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['email' => 'El campo correo electrónico es obligatorio.']);
});

it('traduce el 401 al español sin sesión', function () {
    $this->getJson('/api/v1/me')
        ->assertUnauthorized()
        ->assertExactJson(['message' => 'Debes iniciar sesión para continuar.']);
});

it('responde los errores de validación en el idioma de la cuenta', function (string $locale, string $expected) {
    $user = User::factory()->create(['locale' => Locale::from($locale)]);

    $this->actingAs($user)
        ->patchJson('/api/v1/me/locale', ['locale' => 'fr'])
        ->assertUnprocessable()
        ->assertJsonPath('errors.locale.0', $expected);
})->with([
    'español' => ['es', 'El campo idioma no está en la lista de valores permitidos.'],
    'inglés' => ['en', 'The selected language is invalid.'],
]);

it('guarda el idioma elegido y lo aplica desde la siguiente solicitud', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->patchJson('/api/v1/me/locale', ['locale' => 'en'])
        ->assertOk()
        ->assertJsonPath('data.locale', 'en');

    expect($user->fresh()->locale)->toBe(Locale::En);

    $this->actingAs($user->fresh())
        ->patchJson('/api/v1/me/locale', [])
        ->assertUnprocessable()
        ->assertJsonPath('errors.locale.0', 'The language field is required.');
});

it('permite volver al español', function () {
    $user = User::factory()->english()->create();

    $this->actingAs($user)
        ->patchJson('/api/v1/me/locale', ['locale' => 'es'])
        ->assertOk()
        ->assertJsonPath('data.locale', 'es');

    expect($user->fresh()->locale)->toBe(Locale::Es);
});

it('exige sesión para cambiar el idioma', function () {
    $this->patchJson('/api/v1/me/locale', ['locale' => 'en'])
        ->assertUnauthorized();
});

it('no cambia el rol al enviarlo junto con el idioma', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->patchJson('/api/v1/me/locale', ['locale' => 'en', 'role' => 'admin'])
        ->assertOk()
        ->assertJsonPath('data.role', 'user');
});
