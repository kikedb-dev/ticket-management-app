# Ticket Management App

[![CI](https://github.com/kikedb-dev/ticket-management-app/actions/workflows/ci.yml/badge.svg?branch=develop)](https://github.com/kikedb-dev/ticket-management-app/actions/workflows/ci.yml)

Aplicación web para centralizar solicitudes internas de soporte e incidencias. Reúne en un solo lugar la descripción del problema, el responsable de atenderlo, la conversación de seguimiento y el historial de cada cambio.

## Estado

| Parte | Estado |
| --- | --- |
| Entorno de desarrollo con Docker Compose | Operativo |
| API REST (sesión, permisos, tickets, comentarios e historial) | Completa y cubierta por pruebas automatizadas |
| Interfaz web en React | Completa, en escritorio y celular |
| Recorrido integral con Playwright | Tres roles, en escritorio y celular, sobre un entorno aislado |
| Instalación desde un clon limpio | Verificada el 2026-12-11 con la interfaz completa |
| Despliegue en producción | No configurado (etapa E6) |

El avance por etapas está en el [roadmap](docs/roadmap.md).

## Funcionalidades

Disponibles en la API y en la interfaz web:

- **Sesión segura:** inicio y cierre de sesión con cookie `HttpOnly` y protección CSRF; intentos de acceso limitados.
- **Tres roles:** usuario, agente y administrador. Cada cuenta ve solo los tickets que le corresponden; un ticket ajeno responde como inexistente.
- **Tickets:** creación, detalle y listado paginado con búsqueda por ID o texto y filtros combinables por estado, prioridad, responsable y vista ("mis tickets", "asignados a mí").
- **Atención:** asignación de responsables, cambios de estado con reglas de transición, reapertura por un administrador y cambio de prioridad.
- **Comentarios** de texto plano en tickets no resueltos.
- **Historial** de creación, asignación, estado y prioridad, con actor y fecha, para administradores.
- **Cambios simultáneos:** si dos personas modifican el mismo ticket, la segunda recibe un aviso en lugar de sobrescribir el cambio de la primera.
- **Idioma por cuenta:** mensajes y validaciones en español (predeterminado) o inglés. Las fechas se guardan en UTC y la interfaz las muestra en hora de Chile.

- **Interfaz según el rol:** cada pantalla muestra solo las acciones que el servidor permite a la cuenta; el servidor vuelve a validar cada operación.
- **Celular y escritorio:** listado en tarjetas, menú móvil y detalle en una columna en pantallas pequeñas.
- **Accesibilidad básica:** navegación con teclado, foco visible, títulos de pestaña por pantalla y JavaScript descargado por pantalla.

Fuera del alcance actual: dashboard, notificaciones por correo, adjuntos, categorías configurables, métricas, administración de usuarios desde la aplicación y exportación de reportes.

### Flujo de estados

```mermaid
stateDiagram-v2
    state "Abierto" as open
    state "En progreso" as in_progress
    state "Resuelto" as resolved

    [*] --> open: se crea
    open --> in_progress: responsable o administrador
    in_progress --> resolved: responsable o administrador
    in_progress --> open: administrador
    resolved --> open: administrador reabre
```

Pasar a "En progreso" exige un responsable asignado. Resolver registra la fecha de resolución; reabrir la limpia y conserva el responsable.

## Tecnologías

| Área | Selección |
| --- | --- |
| Backend | PHP 8.5, Laravel 13, Sanctum, Eloquent y MySQL 8.4 |
| Frontend | React 19, TypeScript, Vite 8, React Router, TanStack Query, React Hook Form, Zod y Tailwind CSS 4 |
| Entorno local | Docker Compose, PHP-FPM, Nginx y Node 26 |
| Calidad | Pest, Larastan, Pint, Vitest, oxlint, Prettier y GitHub Actions |
| Asistencia al desarrollo | Laravel Boost y Context7 |

Las versiones están definidas en [DEC-009](docs/decisions.md#dec-009--versiones-y-herramientas-del-entorno) y fijadas en `composer.lock` y `package-lock.json`.

## Arquitectura

```mermaid
flowchart LR
    B[Navegador] --> V[Vite en desarrollo]
    V -->|Proxy HTTP: API y autenticación| N[Nginx]
    N -->|FastCGI| P[Laravel en PHP-FPM]
    P --> D[(MySQL)]
```

Monorepo con una SPA en React (`frontend/`) y una API en Laravel (`backend/`). Laravel concentra la autenticación, los permisos y las reglas de negocio; la interfaz solo refleja lo que el servidor permite. En desarrollo, Vite reenvía las solicitudes a Nginx, de modo que navegador y API comparten origen y la sesión funciona con cookies. Detalle en [Arquitectura](docs/architecture.md).

## Inicio rápido

Requisitos: Git y Docker con Compose. No hace falta instalar PHP, Composer ni Node: todo corre en contenedores. En Windows se necesita Docker Desktop con contenedores Linux.

Desde la raíz del repositorio (comandos de PowerShell):

1. Copiar los archivos de entorno y escribir contraseñas locales para `DB_PASSWORD` y `DB_ROOT_PASSWORD` en el `.env` de la raíz. Para cargar los datos de demostración, escribir también `DEMO_USER_PASSWORD` en `backend/.env`:

   ```powershell
   Copy-Item .env.example .env
   Copy-Item backend/.env.example backend/.env
   ```

2. Levantar los servicios, instalar dependencias y preparar la base:

   ```powershell
   docker compose up -d --build
   docker compose exec backend composer install
   docker compose exec backend php artisan key:generate
   docker compose exec backend php artisan migrate
   ```

3. Opcional: cargar los datos de demostración (requiere `DEMO_USER_PASSWORD`, paso 1):

   ```powershell
   docker compose exec backend php artisan db:seed
   ```

4. Abrir `http://127.0.0.1:5173`. La API responde en `http://127.0.0.1:8080` y phpMyAdmin en `http://127.0.0.1:8081`.

Si un puerto está ocupado, se cambia en el `.env` de la raíz. Al cambiar el del frontend (`FRONTEND_PORT`) hay que actualizar también `APP_URL` y `SANCTUM_STATEFUL_DOMAINS` en `backend/.env`; si no, el inicio de sesión vuelve a "Tu sesión expiró".

El procedimiento completo, las variables de entorno y la solución de problemas frecuentes están en [Despliegue y ejecución local](docs/deployment.md).

### Cuentas de demostración

El seeder crea datos sintéticos: seis cuentas y tickets en distintos estados. Todas usan la contraseña que se definió en `DEMO_USER_PASSWORD`; el repositorio no contiene ninguna.

| Cuenta | Rol |
| --- | --- |
| `admin@demo.test` | Administrador |
| `marta.soto@demo.test` | Agente |
| `javier.rojas@demo.test` | Agente |
| `diego.fuentes@demo.test` | Usuario |
| `laura.pino@demo.test` | Usuario |
| `tomas.vera@demo.test` | Usuario |

## API

Rutas bajo `/api/v1`, salvo la sesión. Todas las de negocio requieren sesión. El contrato completo, con ejemplos y respuestas de error, está en [API](docs/api.md).

| Método y ruta | Uso |
| --- | --- |
| `GET /sanctum/csrf-cookie` | Obtener la cookie CSRF |
| `POST /login` · `POST /logout` | Iniciar y cerrar sesión |
| `GET /api/v1/me` · `PATCH /api/v1/me/locale` | Cuenta actual y su idioma |
| `GET /api/v1/tickets` · `POST /api/v1/tickets` | Listar con filtros y crear |
| `GET /api/v1/tickets/{ticket}` | Detalle, con las acciones disponibles para la cuenta |
| `PUT /api/v1/tickets/{ticket}/assignee` | Asignar o quitar responsable |
| `PUT /api/v1/tickets/{ticket}/status` | Cambiar estado |
| `PUT /api/v1/tickets/{ticket}/priority` | Cambiar prioridad |
| `GET /api/v1/tickets/{ticket}/comments` · `POST …/comments` | Leer y agregar comentarios |
| `GET /api/v1/tickets/{ticket}/activities` | Historial |
| `GET /api/v1/assignees` | Cuentas que pueden ser responsables |

## Pruebas y calidad

```powershell
docker compose exec backend php artisan test
```

```powershell
docker compose exec frontend npm run test
```

El recorrido integral con Playwright corre en un entorno aislado, con su propia base de datos, y no modifica los datos de desarrollo:

```powershell
docker compose -f compose.e2e.yaml run --rm --build playwright
```

```powershell
docker compose -f compose.e2e.yaml down
```

El recorrido cubre los tres roles en escritorio y celular, la accesibilidad básica y la protección CSRF contra el stack real. Todavía no corre en GitHub Actions; sumarlo es parte de la etapa E6.

Cada push y pull request a `develop` o `main` ejecuta en GitHub Actions:

- **Backend:** pruebas con Pest sobre MySQL con cobertura mínima del 80 %, análisis estático con Larastan y formato con Pint.
- **Frontend:** verificación de tipos, oxlint, Prettier, Vitest y compilación de producción.

Las pruebas del backend cubren autenticación, permisos por rol y por recurso (401, 403 y 404), validaciones, transiciones de estado, filtros, concurrencia y la atomicidad entre cada cambio y su registro en el historial. Comandos completos en [Pruebas](docs/testing.md).

## Estructura

```text
ticket-management-app/
├── backend/              # API en Laravel 13
│   ├── app/
│   │   ├── Actions/      # Operaciones que coordinan varias escrituras
│   │   ├── Enums/        # Roles, estados, prioridades, eventos e idiomas
│   │   ├── Http/         # Controladores, Form Requests, Resources y middleware
│   │   ├── Models/
│   │   └── Policies/     # Permisos sobre tickets
│   ├── database/         # Migraciones, factories y seeders
│   ├── lang/             # Mensajes en español e inglés
│   └── tests/            # Pruebas con Pest
├── frontend/             # SPA en React 19 + TypeScript + Vite 8
│   ├── src/
│   │   ├── app/          # Rutas, diseño general, menú móvil y selector de idioma
│   │   ├── components/   # Componentes de interfaz reutilizables
│   │   ├── features/     # Pantallas por funcionalidad: sesión y tickets
│   │   ├── i18n/         # Traducciones en español e inglés
│   │   ├── lib/          # Utilidades: fechas, texto y hooks
│   │   └── services/     # Cliente HTTP y errores de la API
│   └── e2e/              # Recorrido integral con Playwright
├── docker/               # Imagen de PHP y configuración de Nginx y MySQL
├── docs/                 # Requerimientos, arquitectura, API, decisiones y más
├── .github/workflows/    # Integración continua
├── compose.yaml          # Entorno de desarrollo
├── compose.e2e.yaml      # Entorno aislado del recorrido integral
├── .env.example
├── AGENTS.md             # Reglas de trabajo del repositorio
└── LICENSE
```

## Documentación

- [Requerimientos y criterios de aceptación](docs/requirements.md)
- [Arquitectura y entorno de ejecución](docs/architecture.md)
- [Modelo de datos](docs/database.md)
- [Contrato de la API](docs/api.md)
- [Decisiones técnicas](docs/decisions.md)
- [Roadmap y estado de avance](docs/roadmap.md)
- [Pruebas y cobertura](docs/testing.md)
- [Matriz de evidencia de requisitos](docs/evidence.md)
- [Despliegue, ejecución local y minuta](docs/deployment.md)

## Licencia

Distribuido bajo la licencia MIT. Ver [LICENSE](LICENSE).
