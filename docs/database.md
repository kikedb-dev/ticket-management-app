# Modelo de datos

Estado: modelo aprobado el 2026-12-01 (E0-02) e implementado en E2-01: migraciones de `users` (con `role` y `locale`), `tickets`, `comments` y `ticket_activities`, enums de PHP en `backend/app/Enums/`, modelos, factories y seeder de demostración, verificados con pruebas sobre `tickets_test`. Las reglas de transición, asignación y concurrencia se implementan en E3.

## Entidades

### `users`

| Campo | Tipo conceptual | Restricción |
| --- | --- | --- |
| `id` | Entero grande | Clave primaria |
| `name` | Cadena | Obligatorio |
| `email` | Cadena | Obligatorio, único y normalizado |
| `password` | Cadena | Hash generado mediante Laravel; nunca se devuelve por API |
| `role` | Cadena controlada | `user`, `agent` o `admin`; un rol por cuenta |
| `locale` | Cadena controlada | `es` o `en`; inicial `es` (RF-16, RN-15) |
| `created_at`, `updated_at` | Fecha/hora | UTC |

El scaffold podrá incluir atributos técnicos estándar de Laravel cuando correspondan a la estrategia de autenticación. No habrá API de gestión de usuarios en el MVP.

### `tickets`

| Campo | Tipo conceptual | Restricción |
| --- | --- | --- |
| `id` | Entero grande | Clave primaria y referencia visible del ticket |
| `title` | Cadena de hasta 150 | Obligatorio, mínimo 5 caracteres útiles según validación |
| `description` | Texto | Obligatorio, entre 10 y 10 000 caracteres |
| `status` | Cadena controlada | `open`, `in_progress`, `resolved`; inicial `open` |
| `priority` | Cadena controlada | `low`, `medium`, `high`; inicial `medium` |
| `requester_id` | Entero grande | FK a `users`; obligatorio e inmutable |
| `assignee_id` | Entero grande nullable | FK a `users`; inicial nulo |
| `resolved_at` | Fecha/hora nullable | Definida al resolver; nula al crear o reabrir |
| `version` | Entero sin signo | Inicial 1; aumenta en cada modificación del ticket (DEC-011) |
| `created_at`, `updated_at` | Fecha/hora | UTC |

El ID no es un secreto: toda consulta debe autorizar el recurso aunque sus identificadores sean predecibles. No se agrega un segundo código público en el MVP.

### `comments`

| Campo | Tipo conceptual | Restricción |
| --- | --- | --- |
| `id` | Entero grande | Clave primaria |
| `ticket_id` | Entero grande | FK a `tickets`; obligatorio |
| `author_id` | Entero grande | FK a `users`; obtenido de la sesión |
| `body` | Texto | Entre 1 y 5 000 caracteres; no solo espacios |
| `created_at`, `updated_at` | Fecha/hora | UTC; sin edición expuesta por el MVP |

### `ticket_activities`

| Campo | Tipo conceptual | Restricción |
| --- | --- | --- |
| `id` | Entero grande | Clave primaria |
| `ticket_id` | Entero grande | FK a `tickets`; obligatorio |
| `actor_id` | Entero grande | FK a `users`; obligatorio |
| `event` | Cadena controlada | `created`, `assignee_changed`, `priority_changed`, `status_changed` |
| `changes` | JSON | Valores anteriores/nuevos de campos permitidos según evento |
| `created_at` | Fecha/hora | UTC; evento inmutable |

Los eventos los crea el servidor. `changes` almacenará solo datos operativos necesarios, como IDs, estados y prioridades; no una copia completa del usuario, ticket o solicitud HTTP. No contendrá contraseñas ni credenciales. Los comentarios se consultan como entidad propia y no se duplican en actividades.

## Relaciones

```mermaid
erDiagram
    users ||--o{ tickets : solicita
    users o|--o{ tickets : atiende
    users ||--o{ comments : escribe
    tickets ||--o{ comments : contiene
    users ||--o{ ticket_activities : realiza
    tickets ||--o{ ticket_activities : registra
```

Cada ticket tiene exactamente un solicitante y cero o un responsable. Cada comentario y actividad tiene un ticket y un autor. Las tablas técnicas de Laravel no se representan en este diagrama de dominio.

## Integridad y reglas

- Claves foráneas e índices sostienen integridad referencial. Se evitarán borrados en cascada que destruyan seguimiento; la aplicación no expondrá borrados de estas entidades.
- Las FKs no verifican el rol del responsable: la aplicación debe comprobar que sea agente o administrador.
- Se proponen columnas de cadena con enums de PHP para roles, estados, prioridades y tipos de actividad. Las restricciones de base compatibles se concretarán al elegir MySQL y diseñar migraciones.
- Un ticket en progreso o resuelto debe tener responsable. Un ticket resuelto tiene `resolved_at`; los demás no.
- Reabrir conserva el responsable y limpia `resolved_at`. Para reasignar un ticket resuelto primero se debe reabrir.
- El cambio del ticket y el evento correspondiente se guardan en una misma transacción.
- Control de concurrencia optimista (DEC-011): `tickets.version` aumenta en cada modificación. Asignar, cambiar prioridad o cambiar estado exige enviar la versión conocida; si no coincide, la operación se rechaza sin cambios. Se probarán interacciones concurrentes antes de cerrar esa tarea.
- Validaciones de longitud y contenido se aplican en el servidor, aunque también exista validación frontend.

## Índices iniciales

| Tabla | Índice propuesto | Uso |
| --- | --- | --- |
| `users` | Único en `email` | Login y ausencia de duplicados |
| `tickets` | `(requester_id, created_at, id)` | Solicitudes propias ordenadas |
| `tickets` | `(assignee_id, created_at, id)` | Trabajo asignado ordenado |
| `tickets` | `(status, created_at, id)` | Filtro por estado |
| `tickets` | `(created_at, id)` | Listado general ordenado |
| `comments` | `(ticket_id, created_at, id)` | Seguimiento de un ticket |
| `ticket_activities` | `(ticket_id, created_at, id)` | Historial por ticket |

Son candidatos, no una garantía de planes de ejecución. Se revisarán índices redundantes con los generados por FKs. Se evaluará un índice por prioridad según las consultas reales. La coincidencia parcial en título/descripción no se beneficiará necesariamente de un índice B-tree; no se añade un motor de búsqueda al MVP.

## Tablas técnicas

Se propone usar sesiones en MySQL. Su tabla y otros elementos técnicos necesarios dependerán de la versión de Laravel seleccionada. No se añadirán tablas o servicios de colas solo por reproducir opciones del scaffold. La autenticación de SPA por sesión no requiere emitir tokens personales.

## Migraciones, pruebas y demostración

1. Crear tablas mediante migraciones versionadas en orden de dependencias: usuarios, tickets y después comentarios/actividad.
2. Reproducir el esquema en una base MySQL exclusiva de pruebas para comprobar comportamiento y restricciones del motor objetivo.
3. Usar factories para escenarios de autorización, filtros y estados.
4. Crear seeders de demostración con los tres roles, usuarios distintos y tickets propios/asignados, sin atribuir datos a personas u organizaciones reales.
5. Definir las credenciales de demostración desde la configuración local; no versionar contraseñas reales o un acceso de producción predeterminado.
6. Documentar cuáles seeders son repetibles y sus efectos antes de ejecutarlos. No usar reinicializaciones destructivas como instrucción habitual para datos existentes.

Las migraciones y seeders se ejecutarán explícitamente. Ninguna instrucción de este documento autoriza una operación sobre una base existente.

### Implementación (E2-01)

| Elemento | Detalle |
| --- | --- |
| Enums | `UserRole`, `TicketStatus`, `TicketPriority`, `TicketActivityEvent` y `Locale`, guardados como texto |
| Asignación en bloque | `User` acepta nombre, correo y contraseña; `Ticket` solo título y descripción; `Comment` solo el texto. Rol, idioma, estado, prioridad, responsable, fechas y versión los fija el servidor |
| Claves foráneas | `restrictOnDelete` en todas: no se puede eliminar un usuario o ticket con registros relacionados |
| `ticket_activities` | Sin `updated_at`; `changes` en JSON con valores `from` y `to` |
| Factories | `User`: `admin()`, `agent()` y `english()`. `Ticket`: `assigned()`, `inProgress()`, `resolved()` y `priority()`, que respetan RN-04 y RN-07 |

**Seeder de demostración (`DemoSeeder`)**

- Crea 1 administradora, 2 agentes y 3 solicitantes con correos ficticios `@demo.test`, y 12 tickets en los tres estados con comentarios e historial coherentes (cada cambio incrementa `version`).
- Usa la contraseña de `DEMO_USER_PASSWORD` del `backend/.env` local; si no está definida, se detiene sin crear datos.
- **No es repetible:** si ya existen tickets, se niega a ejecutarse y no modifica nada. Para recargar desde cero se usa `php artisan migrate:fresh --seed`, que **borra todos los datos** de la base de desarrollo.

| Cuenta | Rol |
| --- | --- |
| `admin@demo.test` | Administradora |
| `marta.soto@demo.test`, `javier.rojas@demo.test` | Agentes |
| `diego.fuentes@demo.test`, `laura.pino@demo.test`, `tomas.vera@demo.test` | Solicitantes |
