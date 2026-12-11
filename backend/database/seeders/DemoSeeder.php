<?php

namespace Database\Seeders;

use App\Enums\TicketActivityEvent;
use App\Enums\TicketPriority;
use App\Enums\TicketStatus;
use App\Enums\UserRole;
use App\Models\Comment;
use App\Models\Ticket;
use App\Models\TicketActivity;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use RuntimeException;

/**
 * Datos sintéticos de demostración (RF-13). No representan personas ni organizaciones reales.
 *
 * - Nunca se ejecuta en producción, ni siquiera con db:seed --force.
 * - Requiere DEMO_USER_PASSWORD en el .env local.
 * - Se niega a ejecutarse si ya existen tickets, para no duplicar ni mezclar datos.
 *   Para empezar de cero: php artisan migrate:fresh --seed (destructivo).
 */
class DemoSeeder extends Seeder
{
    public function run(): void
    {
        if (app()->isProduction()) {
            throw new RuntimeException('DemoSeeder no se ejecuta en producción: los datos de demostración son solo para desarrollo y pruebas.');
        }

        $password = config('app.demo_user_password');

        if (! is_string($password) || trim($password) === '') {
            throw new RuntimeException('Define DEMO_USER_PASSWORD en backend/.env antes de cargar los datos de demostración.');
        }

        if (Ticket::query()->exists()) {
            throw new RuntimeException('La base ya contiene tickets. DemoSeeder solo se ejecuta sobre una base sin tickets.');
        }

        DB::transaction(function () use ($password): void {
            $users = $this->createUsers($password);
            $this->createTickets($users);
        });
    }

    /**
     * @return array<string, User>
     */
    private function createUsers(string $password): array
    {
        $accounts = [
            'admin' => ['Carla Méndez', 'admin@demo.test', UserRole::Admin],
            'marta' => ['Marta Soto', 'marta.soto@demo.test', UserRole::Agent],
            'javier' => ['Javier Rojas', 'javier.rojas@demo.test', UserRole::Agent],
            'diego' => ['Diego Fuentes', 'diego.fuentes@demo.test', UserRole::User],
            'laura' => ['Laura Pino', 'laura.pino@demo.test', UserRole::User],
            'tomas' => ['Tomás Vera', 'tomas.vera@demo.test', UserRole::User],
        ];

        $users = [];

        foreach ($accounts as $key => [$name, $email, $role]) {
            $users[$key] = User::factory()->create([
                'name' => $name,
                'email' => $email,
                'password' => $password,
                'role' => $role,
            ]);
        }

        return $users;
    }

    /**
     * Crea tickets en los tres estados con historial coherente: creación, asignación,
     * cambios de prioridad y de estado, en orden cronológico.
     *
     * @param  array<string, User>  $users
     */
    private function createTickets(array $users): void
    {
        $admin = $users['admin'];

        /** @var list<array{string, string, string, ?string, TicketStatus, TicketPriority, int}> $tickets */
        $tickets = [
            ['diego', 'No puedo acceder a la VPN desde casa', 'Desde ayer la conexión a la VPN falla al validar el usuario. Probé reiniciando el equipo y desde otra red, con el mismo resultado.', 'marta', TicketStatus::InProgress, TicketPriority::High, 1],
            ['laura', 'La impresora del segundo piso imprime hojas en blanco', 'Desde esta mañana la impresora junto a la sala de reuniones saca las hojas en blanco. El panel no muestra errores.', null, TicketStatus::Open, TicketPriority::Medium, 1],
            ['tomas', 'Acceso a la carpeta compartida de Finanzas', 'Necesito permisos de lectura sobre la carpeta compartida de Finanzas para preparar el cierre mensual.', 'marta', TicketStatus::Open, TicketPriority::Low, 2],
            ['diego', 'El correo no sincroniza en el teléfono', 'El correo corporativo dejó de sincronizar en el teléfono después de cambiar la contraseña.', 'javier', TicketStatus::InProgress, TicketPriority::Medium, 2],
            ['laura', 'La pantalla de la sala de reuniones B parpadea', 'La pantalla de la sala B parpadea cada pocos segundos al conectar un notebook por HDMI.', 'javier', TicketStatus::Resolved, TicketPriority::Low, 3],
            ['tomas', 'Error al exportar el reporte mensual a PDF', 'Al exportar el reporte mensual aparece un error y el archivo PDF queda vacío.', null, TicketStatus::Open, TicketPriority::High, 3],
            ['laura', 'El teclado inalámbrico no responde', 'El teclado inalámbrico dejó de responder aunque cambié las pilas.', 'marta', TicketStatus::Resolved, TicketPriority::Medium, 4],
            ['tomas', 'Contraseña del sistema de inventario expirada', 'El sistema de inventario indica que mi contraseña expiró y no permite cambiarla.', 'javier', TicketStatus::Resolved, TicketPriority::Medium, 5],
            ['diego', 'Instalar el software de diseño en el equipo nuevo', 'Necesito el software de diseño instalado en el equipo que me entregaron esta semana.', 'marta', TicketStatus::Open, TicketPriority::Medium, 5],
            ['laura', 'El monitor tiene píxeles muertos', 'El monitor muestra una línea de píxeles muertos en la parte superior.', 'javier', TicketStatus::InProgress, TicketPriority::Low, 6],
            ['tomas', 'Solicitud de un segundo monitor', 'Solicito un segundo monitor para trabajar con planillas extensas.', null, TicketStatus::Open, TicketPriority::Low, 7],
            ['diego', 'Licencia para el editor de diagramas', 'Necesito una licencia del editor de diagramas para documentar procesos.', 'marta', TicketStatus::Resolved, TicketPriority::Medium, 8],
        ];

        foreach ($tickets as [$requesterKey, $title, $description, $assigneeKey, $status, $priority, $daysAgo]) {
            $requester = $users[$requesterKey];
            $assignee = $assigneeKey !== null ? $users[$assigneeKey] : null;
            $createdAt = Carbon::now()->subDays($daysAgo)->setTime(9, 0)->addMinutes(($daysAgo * 37) % 300);

            $ticket = Ticket::factory()->create([
                'requester_id' => $requester->id,
                'title' => $title,
                'description' => $description,
                'created_at' => $createdAt,
                'updated_at' => $createdAt,
            ]);

            $this->record($ticket, $requester, TicketActivityEvent::Created, null, $createdAt);

            $moment = $createdAt->copy();
            $version = 1;

            if ($priority !== TicketPriority::Medium) {
                $moment = $moment->copy()->addMinutes(7);
                $this->record($ticket, $admin, TicketActivityEvent::PriorityChanged, ['from' => TicketPriority::Medium->value, 'to' => $priority->value], $moment);
                $version++;
            }

            if ($assignee !== null) {
                $moment = $moment->copy()->addMinutes(5);
                $this->record($ticket, $admin, TicketActivityEvent::AssigneeChanged, ['from' => null, 'to' => $assignee->id], $moment);
                $version++;
            }

            $resolvedAt = null;

            if ($assignee !== null && $status !== TicketStatus::Open) {
                $moment = $moment->copy()->addMinutes(20);
                $this->record($ticket, $assignee, TicketActivityEvent::StatusChanged, ['from' => TicketStatus::Open->value, 'to' => TicketStatus::InProgress->value], $moment);
                $version++;

                Comment::factory()->create([
                    'ticket_id' => $ticket->id,
                    'author_id' => $assignee->id,
                    'body' => 'Recibido. Estoy revisando el caso y te aviso por aquí.',
                    'created_at' => $moment->copy()->addMinutes(2),
                    'updated_at' => $moment->copy()->addMinutes(2),
                ]);
            }

            if ($assignee !== null && $status === TicketStatus::Resolved) {
                $moment = $moment->copy()->addHours(3);
                $this->record($ticket, $assignee, TicketActivityEvent::StatusChanged, ['from' => TicketStatus::InProgress->value, 'to' => TicketStatus::Resolved->value], $moment);
                $version++;
                $resolvedAt = $moment;
            }

            $ticket->forceFill([
                'status' => $status,
                'priority' => $priority,
                'assignee_id' => $assignee?->id,
                'resolved_at' => $resolvedAt,
                'version' => $version,
                'updated_at' => $moment,
            ])->saveQuietly();
        }
    }

    /**
     * @param  array<string, mixed>|null  $changes
     */
    private function record(Ticket $ticket, User $actor, TicketActivityEvent $event, ?array $changes, Carbon $at): void
    {
        TicketActivity::factory()->create([
            'ticket_id' => $ticket->id,
            'actor_id' => $actor->id,
            'event' => $event,
            'changes' => $changes,
            'created_at' => $at,
        ]);
    }
}
