<?php

use App\Models\Comment;
use App\Models\Ticket;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->admin = User::factory()->admin()->create();
    $this->owner = User::factory()->create();
    $this->agent = User::factory()->agent()->create();
    $this->otherUser = User::factory()->create();

    $this->ticket = Ticket::factory()->inProgress($this->agent)->create(['requester_id' => $this->owner->id]);
});

function commentsUrl(Ticket $ticket): string
{
    return "/api/v1/tickets/{$ticket->id}/comments";
}

// Listar

it('lista los comentarios del más antiguo al más nuevo con su autor', function () {
    $this->travelTo(now()->parse('2026-12-01 10:00:00'));
    $first = Comment::factory()->for($this->ticket)->for($this->agent, 'author')->create(['body' => 'Primero']);
    $this->travelTo(now()->parse('2026-12-01 11:00:00'));
    $second = Comment::factory()->for($this->ticket)->for($this->owner, 'author')->create(['body' => 'Segundo']);
    Comment::factory()->create();

    $this->actingAs($this->owner)->getJson(commentsUrl($this->ticket))
        ->assertOk()
        ->assertJsonCount(2, 'data')
        ->assertJsonPath('data.0', [
            'id' => $first->id,
            'body' => 'Primero',
            'author' => ['id' => $this->agent->id, 'name' => $this->agent->name, 'role' => 'agent'],
            'created_at' => '2026-12-01T10:00:00+00:00',
        ])
        ->assertJsonPath('data.1.id', $second->id)
        ->assertJsonPath('meta.total', 2)
        ->assertJsonPath('meta.per_page', 20);
});

it('desempata por ID los comentarios creados en el mismo instante', function () {
    $this->freezeTime();
    $comments = Comment::factory()->count(3)->for($this->ticket)->create();

    $this->actingAs($this->admin)->getJson(commentsUrl($this->ticket))
        ->assertJsonPath('data.*.id', $comments->pluck('id')->all());
});

it('pagina los comentarios', function () {
    Comment::factory()->count(5)->for($this->ticket)->create();

    $this->actingAs($this->admin)->getJson(commentsUrl($this->ticket).'?per_page=2&page=3')
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('meta.last_page', 3);
});

it('rechaza parámetros de paginación fuera de rango', function (string $query, string $field) {
    $this->actingAs($this->admin)->getJson(commentsUrl($this->ticket).$query)
        ->assertUnprocessable()
        ->assertOnlyJsonValidationErrors([$field]);
})->with([
    'per_page sobre el máximo' => ['?per_page=101', 'per_page'],
    'per_page cero' => ['?per_page=0', 'per_page'],
    'página cero' => ['?page=0', 'page'],
]);

it('permite leer los comentarios de un ticket resuelto', function () {
    $resolved = Ticket::factory()->resolved($this->agent)->create(['requester_id' => $this->owner->id]);
    Comment::factory()->for($resolved)->create();

    $this->actingAs($this->owner)->getJson(commentsUrl($resolved))
        ->assertOk()
        ->assertJsonCount(1, 'data');
});

it('carga los autores sin una consulta por comentario', function () {
    Comment::factory()->count(10)->for($this->ticket)->create();

    DB::enableQueryLog();
    $this->actingAs($this->admin)->getJson(commentsUrl($this->ticket))->assertOk();
    $queries = count(DB::getQueryLog());
    DB::disableQueryLog();

    expect($queries)->toBeLessThanOrEqual(5);
});

// Comentar

it('permite comentar a los participantes del ticket', function (string $profile) {
    $user = $this->{$profile};

    $this->actingAs($user)->postJson(commentsUrl($this->ticket), ['body' => 'Aparece la versión 4.2.'])
        ->assertCreated()
        ->assertJsonPath('data.body', 'Aparece la versión 4.2.')
        ->assertJsonPath('data.author', ['id' => $user->id, 'name' => $user->name, 'role' => $user->role->value]);

    expect($this->ticket->comments()->sole()->author_id)->toBe($user->id);
})->with(['solicitante' => 'owner', 'agente responsable' => 'agent', 'administrador' => 'admin']);

it('toma el autor y el ticket de la sesión y la ruta, no del cuerpo', function () {
    $other = Ticket::factory()->create();

    $this->actingAs($this->owner)->postJson(commentsUrl($this->ticket), [
        'body' => 'Hola',
        'author_id' => $this->admin->id,
        'ticket_id' => $other->id,
    ])->assertCreated();

    $comment = Comment::query()->sole();

    expect($comment->author_id)->toBe($this->owner->id)
        ->and($comment->ticket_id)->toBe($this->ticket->id);
});

it('no modifica la versión del ticket ni registra actividad (DEC-006)', function () {
    $this->actingAs($this->owner)->postJson(commentsUrl($this->ticket), ['body' => 'Hola'])->assertCreated();

    expect($this->ticket->fresh()->version)->toBe(1)
        ->and($this->ticket->activities()->count())->toBe(0);
});

it('guarda el texto tal cual, sin interpretar ni limpiar HTML (RN-08)', function () {
    $body = "<b>hola</b> <script>alert('x')</script>\nSegunda línea";

    $this->actingAs($this->owner)->postJson(commentsUrl($this->ticket), ['body' => $body])
        ->assertCreated()
        ->assertJsonPath('data.body', $body);

    expect(Comment::query()->sole()->body)->toBe($body);
});

it('prohíbe comentar un ticket resuelto, incluso al administrador (RN-08)', function (string $profile) {
    $resolved = Ticket::factory()->resolved($this->agent)->create(['requester_id' => $this->owner->id]);

    $this->actingAs($this->{$profile})->postJson(commentsUrl($resolved), ['body' => 'Hola'])
        ->assertForbidden()
        ->assertExactJson(['message' => 'No tienes permiso para realizar esta acción.']);

    expect(Comment::query()->count())->toBe(0);
})->with(['solicitante' => 'owner', 'agente responsable' => 'agent', 'administrador' => 'admin']);

it('valida el cuerpo del comentario (RN-09)', function (mixed $body) {
    $this->actingAs($this->owner)->postJson(commentsUrl($this->ticket), ['body' => $body])
        ->assertUnprocessable()
        ->assertOnlyJsonValidationErrors(['body']);

    expect(Comment::query()->count())->toBe(0);
})->with([
    'vacío' => '',
    'solo espacios' => "   \n\t ",
    'más de 5000 caracteres' => str_repeat('a', 5001),
    'no es texto' => [['a']],
]);

it('acepta exactamente 5000 caracteres', function () {
    $this->actingAs($this->owner)->postJson(commentsUrl($this->ticket), ['body' => str_repeat('a', 5000)])
        ->assertCreated();
});

it('nombra el campo en el idioma de la cuenta', function (string $locale, string $message) {
    $user = User::factory()->create(['locale' => $locale]);
    $ticket = Ticket::factory()->create(['requester_id' => $user->id]);

    $this->actingAs($user)->postJson(commentsUrl($ticket), ['body' => ''])
        ->assertJsonPath('errors.body.0', $message);
})->with([
    'español' => ['es', 'El campo comentario es obligatorio.'],
    'inglés' => ['en', 'The comment field is required.'],
]);

// Acceso

it('responde 404 en ambos endpoints a quien no ve el ticket', function () {
    $this->actingAs($this->otherUser)->getJson(commentsUrl($this->ticket))->assertNotFound();
    $this->actingAs($this->otherUser)->postJson(commentsUrl($this->ticket), ['body' => 'Hola'])->assertNotFound();
});

it('exige sesión en ambos endpoints', function () {
    $this->getJson(commentsUrl($this->ticket))->assertUnauthorized();
    $this->postJson(commentsUrl($this->ticket), ['body' => 'Hola'])->assertUnauthorized();
});
