<?php

use App\Enums\TicketActivityEvent;
use App\Enums\TicketStatus;
use App\Enums\UserRole;
use App\Models\Ticket;
use App\Models\User;
use Database\Seeders\DemoSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;

uses(RefreshDatabase::class);

beforeEach(function () {
    config(['app.demo_user_password' => 'clave-demo-de-prueba']);
});

it('crea cuentas de los tres roles con la contraseña configurada', function () {
    $this->seed(DemoSeeder::class);

    expect(User::query()->where('role', UserRole::Admin)->count())->toBe(1)
        ->and(User::query()->where('role', UserRole::Agent)->count())->toBe(2)
        ->and(User::query()->where('role', UserRole::User)->count())->toBe(3)
        ->and(Hash::check('clave-demo-de-prueba', User::query()->firstOrFail()->password))->toBeTrue();
});

it('crea tickets coherentes con las reglas del dominio', function () {
    $this->seed(DemoSeeder::class);

    $tickets = Ticket::query()->with(['assignee', 'activities'])->get();

    expect($tickets)->not->toBeEmpty()
        ->and($tickets->pluck('status')->unique()->count())->toBe(3);

    $tickets->each(function (Ticket $ticket) {
        expect($ticket->activities->first()->event)->toBe(TicketActivityEvent::Created);

        if ($ticket->status !== TicketStatus::Open) {
            expect($ticket->assignee)->not->toBeNull();
        }

        if ($ticket->assignee !== null) {
            expect($ticket->assignee->role->canBeAssignee())->toBeTrue();
        }

        expect($ticket->resolved_at === null)->toBe($ticket->status !== TicketStatus::Resolved)
            ->and($ticket->version)->toBe($ticket->activities->count());
    });
});

it('se detiene si falta la contraseña de demostración', function () {
    config(['app.demo_user_password' => null]);

    expect(fn () => $this->seed(DemoSeeder::class))
        ->toThrow(RuntimeException::class, 'DEMO_USER_PASSWORD');

    expect(User::query()->count())->toBe(0);
});

it('se niega a ejecutarse si ya existen tickets', function () {
    Ticket::factory()->create();

    expect(fn () => $this->seed(DemoSeeder::class))
        ->toThrow(RuntimeException::class, 'ya contiene tickets');

    expect(Ticket::query()->count())->toBe(1);
});

it('se niega a ejecutarse en producción, incluso forzado', function () {
    $this->app->detectEnvironment(fn () => 'production');

    // Se llama al seeder directamente, como haría db:seed --force: en producción, db:seed sin
    // --force se detiene antes por la confirmación de Laravel y no llegaría a esta protección.
    expect(fn () => $this->app->make(DemoSeeder::class)->run())
        ->toThrow(RuntimeException::class, 'no se ejecuta en producción');

    expect(User::query()->count())->toBe(0)
        ->and(Ticket::query()->count())->toBe(0);
});
