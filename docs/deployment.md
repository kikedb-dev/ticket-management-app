# Despliegue y ejecución local

Estado: procedimiento de ejecución local verificado desde un clon limpio el 2026-12-01 (E1-06) y, con la interfaz completa, el 2026-12-11 (E5-06a). No existe configuración de producción (E6).

Este documento reúne dos cosas:

1. **Procedimiento:** cómo levantar el proyecto. Las secciones marcadas como *previsto* aún no se han ejecutado.
2. **Minuta de despliegue:** registro cronológico de lo que efectivamente se ejecutó en el entorno, con su resultado.

## Requisitos del equipo anfitrión

| Herramienta | Uso | Versión comprobada (2026-12-11) |
| --- | --- | --- |
| Git | Clonar y versionar | 2.55 |
| Docker con Compose | Ejecutar PHP, Node, MySQL y Nginx | Docker 29.10 · Compose 5.8 |

No es necesario instalar PHP, Composer ni Node en el equipo: se ejecutan dentro de contenedores con las versiones de [DEC-009](decisions.md#dec-009--versiones-y-herramientas-del-entorno). En Windows se requiere Docker Desktop con contenedores Linux.

## Servicios

| Servicio | Imagen | Acceso desde el equipo | Función |
| --- | --- | --- | --- |
| `frontend` | `node:26-alpine` | `http://127.0.0.1:5173` | Vite con recarga en caliente; reenvía `/api`, `/sanctum`, `/login`, `/logout` y `/up` a Nginx |
| `nginx` | `nginx:1.30-alpine` | `http://127.0.0.1:8080` | Entrada HTTP de Laravel |
| `backend` | Propia (`docker/php/Dockerfile`, basada en `php:8.5-fpm`) | Solo red interna | Laravel con `pdo_mysql`, `bcmath`, `intl`, `zip` y PCOV. Las dependencias PHP (`vendor/`) viven en el volumen `backend-vendor` |
| `mysql` | `mysql:8.4` | Solo red interna | Bases `tickets` y `tickets_test`, datos en el volumen `mysql-data` |
| `phpmyadmin` | `phpmyadmin:5.2` | `http://127.0.0.1:8081` | Revisión manual de datos, solo en desarrollo |

Todos los puertos se publican en `127.0.0.1`: solo se accede desde el propio equipo. Los puertos pueden cambiarse en el `.env` de la raíz.

## Variables de entorno

| Archivo | Contenido |
| --- | --- |
| `.env` de la raíz (copia de `.env.example`) | Nombre de las bases, usuario y contraseñas de MySQL y puertos. Compose entrega estos valores a MySQL, Laravel y phpMyAdmin |
| `backend/.env` (copia de `backend/.env.example`) | `APP_KEY`, idioma, sesiones y demás configuración de Laravel. La conexión `DB_*` la sobrescribe Compose |
| Entorno del servicio `frontend` (en `compose.yaml`) | `API_PROXY_TARGET=http://nginx:80` y `WATCH_POLLING=true` para detectar cambios en carpetas montadas desde Windows |

Los archivos `.env` no se versionan. El frontend no usa variables `VITE_`: la API se consume con rutas relativas a través del proxy de Vite.

## Procedimiento de ejecución local

Comandos para PowerShell, desde la raíz del repositorio. Verificado desde un clon limpio de la rama `develop` en Windows el 2026-12-01 (E1-06) y el 2026-12-11 (E5-06a).

**Primera vez**

1. Copiar los archivos de ejemplo:

   ```powershell
   Copy-Item .env.example .env
   Copy-Item backend/.env.example backend/.env
   ```

2. Editar `.env` de la raíz y escribir valores para `DB_PASSWORD` y `DB_ROOT_PASSWORD`. Si se cargarán los datos de demostración (paso 6), escribir también `DEMO_USER_PASSWORD` en `backend/.env`. Son contraseñas locales de desarrollo; no reutilizar contraseñas reales.
3. Construir y levantar los servicios. La primera vez descarga cerca de 1 GB:

   ```powershell
   docker compose up -d --build
   ```

4. Instalar las dependencias de PHP y generar la clave de Laravel:

   ```powershell
   docker compose exec backend composer install
   docker compose exec backend php artisan key:generate
   ```

   Las dependencias quedan en el volumen `backend-vendor`, no en la carpeta `backend/vendor` del equipo: leerlas desde una carpeta de Windows hace que cada solicitud tarde segundos.

5. Crear las tablas (paso explícito, nunca automático):

   ```powershell
   docker compose exec backend php artisan migrate
   ```

6. Opcional: cargar los datos de demostración. Requiere `DEMO_USER_PASSWORD` en `backend/.env` (paso 2):

   ```powershell
   docker compose exec backend php artisan db:seed
   ```

   Solo funciona sobre una base sin tickets. Las cuentas creadas se listan en [Modelo de datos](database.md#implementación-e2-01).

7. Abrir `http://127.0.0.1:5173`. Las dependencias del frontend se instalan solas la primera vez que arranca el servicio `frontend`; puede tardar un par de minutos.

**Uso diario**

```powershell
docker compose up -d
```

```powershell
docker compose down
```

`docker compose down` detiene los servicios y conserva los datos. Para borrar también la base de datos local se usa `docker compose down -v`, que es destructivo y no se usa de forma habitual. Ese comando borra también los volúmenes de dependencias: después hay que repetir `composer install` (paso 4); las de Node se reinstalan solas.

**phpMyAdmin:** abrir `http://127.0.0.1:8081` e ingresar con el usuario `DB_USERNAME` y la contraseña `DB_PASSWORD` del `.env` de la raíz. Ese usuario ve `tickets` y `tickets_test`.

**Notas**

- MySQL crea `tickets_test` solo la primera vez que inicia con el volumen vacío (`docker/mysql/init/`).
- Al iniciar, el servicio `backend` da permiso de escritura a `storage/` y `bootstrap/cache/`, porque PHP-FPM corre como `www-data` y las carpetas montadas llegan con dueño `root`.
- Las migraciones y los seeders nunca se ejecutan automáticamente al iniciar los contenedores.
- El repositorio fuerza finales de línea LF (`.gitattributes`), aunque Git en Windows tenga `core.autocrlf=true`. Así Prettier, Pint y los scripts de los contenedores funcionan igual en cualquier equipo.

**Comprobar que todo funciona**

```powershell
docker compose ps
```

Los cinco servicios deben aparecer en ejecución y `mysql` como *healthy*. Luego abrir `http://127.0.0.1:8080/up` (debe responder la página de estado de Laravel) y `http://127.0.0.1:5173`. Los comandos de pruebas y calidad están en [Pruebas](testing.md).

**Problemas frecuentes**

| Síntoma | Causa probable | Solución |
| --- | --- | --- |
| `docker compose up` falla con "Define DB_PASSWORD" | Falta el `.env` de la raíz o sus contraseñas | Repetir los pasos 1 y 2 |
| Un puerto ya está en uso | Otra aplicación usa 5173, 8080 u 8081 | Cambiar `FRONTEND_PORT`, `NGINX_PORT` o `PHPMYADMIN_PORT` en el `.env` de la raíz. Si cambia `FRONTEND_PORT`, actualizar también `APP_URL` y `SANCTUM_STATEFUL_DOMAINS` en `backend/.env` (ver la fila siguiente) |
| El inicio de sesión vuelve a "Tu sesión expiró" | `FRONTEND_PORT` no coincide con `SANCTUM_STATEFUL_DOMAINS` de `backend/.env` (por defecto, 5173). `POST /login` responde 200, pero Sanctum no trata las solicitudes como de la aplicación y `/api/v1/me` responde 401 | Escribir el puerto nuevo en `APP_URL` y en `SANCTUM_STATEFUL_DOMAINS` (por ejemplo, `127.0.0.1:15173,localhost:15173`) y volver a iniciar sesión |
| `http://127.0.0.1:5173` no responde la primera vez | El frontend todavía instala dependencias | Esperar y revisar `docker compose logs frontend` hasta ver `ready in` |
| `/up` responde 500 | Falta `composer install` o `key:generate` | Repetir el paso 4 |
| No existe `tickets_test` | El volumen de MySQL se creó antes de existir el script de inicio | Crear la base desde phpMyAdmin con el usuario root, o recrear el volumen (`docker compose down -v` borra los datos locales) |
| Cada solicitud a la API tarda varios segundos | `vendor/` se está leyendo desde la carpeta del equipo (`compose.yaml` sin el volumen `backend-vendor`) | Verificar el volumen en `compose.yaml`, recrear con `docker compose up -d backend` y repetir `composer install` |
| `/up` responde 500 después de recrear los volúmenes | El volumen `backend-vendor` está vacío | `docker compose exec backend composer install` |
| `laravel-boost` aparece desconectado en Claude Code | El servicio `backend` no está en ejecución | `docker compose up -d` y reconectar el servidor MCP |

## Producción

Pendiente de E6: proveedor, dominio, HTTPS, secretos, respaldos y procedimiento de migraciones. Disponer de una guía no implica que se haya desplegado.

## Minuta de despliegue

Comandos ejecutados desde la raíz del repositorio. Como aún no existen los servicios de Compose, PHP y Node se ejecutaron en contenedores temporales que se eliminan al terminar (`--rm`). En PowerShell la ruta se indica con `${PWD}`.

### 2026-11-30 · E1-02 · Scaffold de Laravel

Contenedor temporal: `composer:2` (PHP 8.5.13, Composer 2.11.3).

```powershell
docker run --rm -v "${PWD}:/app" -w /app composer:2 composer create-project "laravel/laravel:^13.0" backend --prefer-dist --no-interaction
docker run --rm -v "${PWD}:/app" -w /app/backend composer:2 php artisan install:api --no-interaction
docker run --rm -v "${PWD}:/app" -w /app/backend composer:2 composer require pestphp/pest pestphp/pest-plugin-laravel larastan/larastan --dev --with-all-dependencies
docker run --rm -v "${PWD}:/app" -w /app/backend composer:2 composer require laravel-lang/common --dev --ignore-platform-req=ext-bcmath
docker run --rm -v "${PWD}:/app" -w /app/backend composer:2 php artisan lang:add es en
```

Resultado:

- Laravel 13.44.1 sobre PHP 8.5.13; Sanctum 4; Pest 5.3.7; Larastan 3.15.
- `install:api` falló en su paso final de migración porque no había base de datos; el resto se completó. Se eliminaron la migración de tokens personales y las tablas fuera del MVP.
- La imagen `composer:2` no incluye `bcmath`; se omitió solo esa verificación. La imagen definitiva del servicio `backend` debe incluirla.
- Comprobaciones: `php artisan test` con 2 pruebas aprobadas; Larastan nivel 5 sin errores; Pint sin observaciones.

### 2026-12-01 · E1-03 · Scaffold de React

Contenedor temporal: `node:26-alpine` (Node 26.13.1, npm 11.20).

```powershell
docker run --rm -v "${PWD}:/app" -w /app node:26-alpine npm create vite@latest frontend -- --template react-ts --no-interactive
docker run --rm -v "${PWD}:/app" -w /app/frontend node:26-alpine npm install react-router @tanstack/react-query axios react-hook-form zod @hookform/resolvers i18next react-i18next
docker run --rm -v "${PWD}:/app" -w /app/frontend node:26-alpine npm install -D @rolldown/plugin-babel @babel/core babel-plugin-react-compiler tailwindcss @tailwindcss/vite vitest @testing-library/react @testing-library/jest-dom @testing-library/user-event jsdom prettier
docker run --rm -v "${PWD}:/app" -w /app/frontend node:26-alpine npx shadcn@latest init --defaults --yes
docker run --rm -v "${PWD}:/app" -w /app/frontend node:26-alpine npm install @fontsource-variable/inter @fontsource-variable/space-grotesk
```

Resultado:

- React 19.3, Vite 8.4, TypeScript 7.0, Tailwind CSS 4.3; `npm audit` sin vulnerabilidades.
- La plantilla oficial incluye oxlint en lugar de ESLint; se registró el ajuste en DEC-009.
- shadcn/ui se adaptó a la paleta "Sobria y operativa" y a las tipografías Inter y Space Grotesk; se retiró la tipografía Geist que agrega por defecto.
- Comprobaciones: `npm run typecheck`, `npm run lint` (0 avisos), `npm run test` (1 prueba aprobada), `npm run format:check` y `npm run build` sin errores. El bundle contiene la salida de React Compiler.
- Pendiente de E1-04: recarga en caliente dentro de Docker y proxy hacia Nginx.

### 2026-12-01 · E1-04 · Docker Compose de desarrollo

```powershell
Copy-Item .env.example .env   # contraseñas locales generadas al azar, no versionadas
docker compose up -d --build
docker compose exec backend composer install
docker compose exec backend php artisan migrate
```

Incidencias y soluciones:

- `docker-php-ext-install opcache` falló: en PHP 8.5 OPcache viene incluido y ya no se instala como extensión. Se quitó de la lista.
- `/up` respondió 500 (`tempnam()`): PHP-FPM no podía escribir en `storage/`. Se agregó al arranque del servicio `backend` un `chmod` limitado a `storage/` y `bootstrap/cache/`.
- La suite usaba la base `tickets` en lugar de `tickets_test`: Compose define `DB_DATABASE` como variable real del contenedor y Laravel la lee antes que el valor de `phpunit.xml`. Se cambió a `<server ... force="true">` y se agregó la prueba `TestDatabaseTest` que falla si la suite apunta a otra base.

Comprobaciones:

| Comprobación | Resultado |
| --- | --- |
| `docker compose ps` | 5 servicios en ejecución; `mysql` en estado *healthy* |
| Extensiones de PHP | `pdo_mysql`, `bcmath`, `intl`, `zip`, `pcov` y OPcache |
| `php artisan migrate` contra MySQL 8.4.11 | Tablas `users`, `sessions` y `cache` creadas en `tickets` |
| `http://127.0.0.1:8080/up` | 200 |
| `http://127.0.0.1:5173/` y `http://127.0.0.1:5173/up` (proxy) | 200 y 200 |
| `http://127.0.0.1:8081` (phpMyAdmin) | 200; el usuario de la app ve `tickets` y `tickets_test` |
| `php artisan test` | 3 pruebas aprobadas sobre `tickets_test` |
| `php artisan test --coverage` (PCOV) | Reporte generado; cobertura total 33,3 % (solo código del scaffold) |
| Larastan nivel 5 y Pint | Sin errores |
| Recarga en caliente | Al editar `src/App.tsx`, Vite registró `hmr update` |
| `docker compose down` y `up` | Las migraciones siguen aplicadas: los datos persisten |
| Puerto de MySQL en el equipo | No publicado |

### 2026-12-01 · E1-05 · Laravel Boost y Context7

```powershell
docker compose exec backend composer require laravel/boost --dev
docker compose exec backend php artisan boost:install --guidelines --skills
```

Configuración aplicada:

- `backend/boost.json`: agente Claude Code, guías y skills; sin configuración de MCP ni de Laravel Cloud.
- `backend/.ai/guidelines/project.md`: reglas del proyecto que Boost incluye al inicio de `backend/AGENTS.md` (comandos dentro de Docker, base de pruebas, documentación y precedencia del `AGENTS.md` de la raíz).
- `.mcp.json` en la raíz con dos servidores: `laravel-boost` (dentro del contenedor `backend`) y `context7` (remoto, sin clave).

Revisión de archivos generados: las guías de Boost indicaban ejecutar Artisan directamente, crear documentación solo a pedido y recomendaban Laravel Cloud. Esas indicaciones quedan subordinadas a las reglas del proyecto. Las skills no contienen descargas, scripts ni claves.

Comprobaciones:

| Comprobación | Resultado |
| --- | --- |
| Servidor MCP de Boost (`initialize` y `tools/list` dentro del contenedor) | Responde con 9 herramientas: `database-schema`, `database-query`, `database-connections`, `read-log-entries`, `last-error`, `browser-logs`, `search-docs`, `get-absolute-url` y `record-rule` |
| Servidor MCP de Context7 (`initialize`) | Responde HTTP 200 |
| `php artisan test`, Larastan y Pint | 3 pruebas aprobadas, sin errores |
| Uso desde Claude Code (2026-12-01, tras recrear los servicios) | Verificado. Boost lista las conexiones, lee el esquema de `tickets` y `ticket_activities` en MySQL, resuelve la URL absoluta de una ruta de la API y consulta la documentación de Laravel 13. Context7 resuelve React y devuelve la documentación vigente de `useActionState` |

### Activar los servidores MCP en Claude Code

1. Con los servicios levantados (`docker compose up -d`), abrir una sesión nueva de Claude Code en la raíz del repositorio.
2. Claude Code detecta `.mcp.json` y pide aprobar `laravel-boost` y `context7`. La aprobación la da el responsable del proyecto.
3. Si `laravel-boost` aparece desconectado, comprobar que el servicio `backend` esté en ejecución. Si la sesión se abrió antes de que Docker terminara de levantar, reiniciarla con los servicios en marcha.

### 2026-12-01 · E1-06 · Verificación desde un clon limpio

Se clonó `develop` (commit `055896f`) desde GitHub en una carpeta temporal y se siguió el [procedimiento de ejecución local](#procedimiento-de-ejecución-local) en PowerShell. Para no afectar el entorno en uso, el clon se ejecutó con otro nombre de proyecto de Compose (`COMPOSE_PROJECT_NAME=e106-clon-limpio`) y puertos 18080, 15173 y 18081. Al terminar se eliminaron sus contenedores, volúmenes, imagen y carpeta.

Resultados:

| Comprobación | Resultado |
| --- | --- |
| Pasos 1 a 5 (copiar `.env`, levantar, `composer install`, `key:generate`, `migrate`) | Sin errores; `tickets_test` creada al iniciar MySQL |
| Paso 6: el frontend instala sus dependencias al iniciar | 475 paquetes en 25 s; Vite listo |
| `/up` directo, frontend, `/up` por el proxy y phpMyAdmin | 200, 200, 200 y 200 |
| Backend: pruebas, cobertura, Larastan y Pint | 3 pruebas aprobadas; cobertura 33,3 %; sin errores |
| Frontend: typecheck, lint, pruebas y build | Sin errores |
| Frontend: `format:check` | **Falló en 15 archivos** (ver incidencia) |
| Persistencia tras `down` y `up` | Migraciones conservadas |
| Puerto de MySQL publicado | No |

Incidencia: en Windows, Git tenía `core.autocrlf=true` y el clon recibió los archivos de `frontend/` con finales de línea CRLF; Prettier espera LF. El backend no se vio afectado porque Laravel incluye su propio `.gitattributes` con `eol=lf`. Se cambió el `.gitattributes` de la raíz a `* text=auto eol=lf`; con ese ajuste, `format:check` pasó en el clon. El repositorio no requirió renormalizar archivos (ninguno tenía CRLF guardado).

### 2026-12-01 · E2-01 · Esquema, factories y seeders

```powershell
docker compose exec backend php artisan migrate
docker compose exec backend php artisan db:seed
```

Resultado en la base de desarrollo `tickets`:

| Comprobación | Resultado |
| --- | --- |
| Migraciones nuevas | `users` (+`role`, `locale`), `tickets`, `comments` y `ticket_activities` aplicadas sin borrar datos |
| `db:seed` | 6 cuentas (1 admin, 2 agentes, 3 solicitantes), 12 tickets (5 abiertos, 3 en progreso, 4 resueltos), 7 comentarios y 38 eventos de historial |
| Segundo `db:seed` | Rechazado ("La base ya contiene tickets"); los 12 tickets se mantienen |
| `php artisan test` | 15 pruebas aprobadas sobre `tickets_test` |
| Cobertura | 90,3 % |
| Larastan nivel 5 y Pint | Sin errores |

Incidencia: Larastan no infería el tipo enum de `role` y `locale` a partir de `casts()`; se agregaron anotaciones `@property` en los modelos. Una prueba comparaba el JSON de `changes` con orden fijo de claves y MySQL lo reordena; se cambió a una comparación independiente del orden.

### 2026-12-01 · E2-02 · Sesión con Sanctum

Cambios: `statefulApi()` en `bootstrap/app.php`, rutas `/login`, `/logout` y `/api/v1/me`, y `SANCTUM_STATEFUL_DOMAINS=127.0.0.1:5173,localhost:5173` en `backend/.env.example`. Quien ya tenga su `backend/.env` debe agregar esa línea y ejecutar `docker compose exec backend php artisan config:clear`.

Comprobaciones:

| Comprobación | Resultado |
| --- | --- |
| `php artisan test` | 26 pruebas aprobadas; cobertura 95,7 % |
| Larastan nivel 5 y Pint | Sin errores |
| Recorrido real por el proxy de Vite con cookies y la cuenta `admin@demo.test` | `csrf-cookie` 204 · `login` 200 · `me` 200 · `logout` 204 · `me` tras logout 401 · `login` sin token CSRF 419 |
| Cookie de sesión | `HttpOnly` |

Observaciones registradas en [API](api.md#formato-de-errores): en desarrollo los errores incluyen el nombre de la excepción (`APP_DEBUG=true`) y los mensajes de `401` y `419` están en inglés.

### 2026-12-01 · E2-05 · Idioma por cuenta en el backend

Cambios: middleware `SetLocale` en los grupos `web` y `api`, endpoint `PATCH /api/v1/me/locale`, mensajes propios de `401` y `419` en `lang/es/errors.php` y `lang/en/errors.php`, y nombres de campos en `lang/*/fields.php`.

Comprobaciones:

| Comprobación | Resultado |
| --- | --- |
| `php artisan test` | 34 pruebas aprobadas; cobertura 96,5 % |
| Larastan nivel 5 y Pint | Sin errores |
| `401` sin sesión, por el proxy de Vite | "Debes iniciar sesión para continuar." |
| `419` sin sesión | "Tu sesión expiró. Vuelve a iniciar sesión." |
| Cuenta `marta.soto@demo.test` cambiada a `en` | `419` y `422` en inglés; luego devuelta a `es` |

Incidencia: el mensaje de validación en español mostraba el nombre técnico `locale`; se agregaron nombres de campo traducidos (`idioma` / `language`).

### 2026-12-01 · E2-03 · Visibilidad y permisos

Cambios: ámbito `Ticket::visibleTo()`, búsqueda de `{ticket}` en rutas restringida al ámbito visible (404 para tickets ajenos) y `TicketPolicy` con la matriz de permisos.

Comprobaciones:

| Comprobación | Resultado |
| --- | --- |
| `php artisan test` | 57 pruebas aprobadas; cobertura total 98,3 %; `TicketPolicy` 100 % |
| Matriz de permisos | 10 acciones verificadas con 6 perfiles (solicitante dueño, otro solicitante, agente asignado, otro agente, agente solicitante y administrador) |
| Por HTTP, con rutas temporales definidas solo dentro de las pruebas | Ticket ajeno 404, inexistente 404, visible 200, acción prohibida 403 |
| Larastan nivel 5 y Pint | Sin errores |

### 2026-12-01 · E3-01 · Crear, listar y ver tickets

Cambios: `POST /api/v1/tickets` (Action `CreateTicket` con actividad en la misma transacción), `GET /api/v1/tickets` con búsqueda, filtros y paginación, y `GET /api/v1/tickets/{ticket}` con el objeto `can`. Mensajes propios y traducidos para `403` y `404`.

Comprobaciones:

| Comprobación | Resultado |
| --- | --- |
| `php artisan test` | 103 pruebas aprobadas; cobertura total 99,2 % (`CreateTicket`, `TicketController` y `ListTicketsRequest` al 100 %) |
| Larastan nivel 5 y Pint | Sin errores |
| Consultas del listado | Solicitante y responsable se cargan en la misma consulta; una prueba limita el total de consultas |
| Recorrido real por el proxy con `diego.fuentes@demo.test` (solo lectura) | Ve sus 4 tickets del más nuevo al más antiguo; su detalle 200; un ticket ajeno 404; búsqueda "VPN" devuelve 1 |

Incidencia: el `404` de Laravel incluía el nombre interno del modelo y el ID solicitado ("No query results for model [App\Models\Ticket] 1"), incluso con `APP_DEBUG=false`, y distinguía un ticket existente de uno inexistente. Se reemplazó por un mensaje propio idéntico en ambos casos; una prueba lo verifica.

### 2026-12-01 · E3-02 · Asignación de responsables

Cambios: `PUT /api/v1/tickets/{ticket}/assignee` (Action `AssignTicket`), `GET /api/v1/assignees` (solo administradores), excepción `TicketVersionConflict` para el `409` de DEC-011 y mensajes de reglas de estado en ambos idiomas.

Control de versión: la operación lee el ticket, compara la versión enviada y aplica una actualización condicionada (`WHERE id = ? AND version = ?`) junto con su actividad en la misma transacción. Si otra persona modificó el ticket entre la lectura y la escritura, la actualización no afecta filas y responde `409` sin registrar actividad.

Comprobaciones:

| Comprobación | Resultado |
| --- | --- |
| `php artisan test` | 124 pruebas aprobadas; cobertura total 99,0 % |
| Reglas | Asignar a solicitante o inexistente 422; reasignar resuelto 422; quitar responsable en progreso 422; mismo responsable sin cambios ni actividad |
| Permisos | Solicitante y agente que ven el ticket 403; agente que no lo ve 404; sin sesión 401 |
| Concurrencia | Versión desactualizada 409 con `current_version`; cambio simultáneo provocado entre lectura y escritura 409; el primer cambio se conserva |
| RN-12 | Tras reasignar, el agente anterior recibe 404 y el nuevo 200 |
| Larastan nivel 5 y Pint | Sin errores |

### 2026-12-01 · E3-03 · Cambios de estado

Cambios: `PUT /api/v1/tickets/{ticket}/status` (Action `ChangeTicketStatus`), habilidad `changeStatus` en `TicketPolicy` y mensajes de transición en ambos idiomas. La actualización condicionada de DEC-011 se trasladó a `Ticket::updateVersioned()`, que usan la asignación y el cambio de estado.

Comprobaciones:

| Comprobación | Resultado |
| --- | --- |
| `php artisan test` | 144 pruebas aprobadas; cobertura total 99,4 % |
| Recorrido | Asignar, iniciar, resolver y reabrir por HTTP: versión 5 y cuatro actividades en orden |
| Reglas | `open → resolved` y `resolved → in_progress` 422 sin cambios; iniciar sin responsable 422; resolver fija `resolved_at`; reabrir lo limpia y conserva el responsable; mismo estado sin cambios ni actividad |
| Permisos | Agente responsable que intenta devolver o reabrir 403; solicitante 403; agente que no ve el ticket 404; sin sesión 401 |
| Concurrencia | Versión desactualizada 409; el primer cambio se conserva |
| Larastan nivel 5 y Pint | Sin errores |

Incidencia: la prueba de cambio simultáneo de E3-02 interfería en la primera lectura de `tickets`, que es la búsqueda de la ruta, no la lectura de la operación. El `409` salía del primer control de versión y la rama de la actualización condicionada quedaba sin probar (lo reveló el informe de cobertura). La prueba ahora interfiere después de la segunda lectura y cubre esa rama.

### 2026-12-01 · E3-04 · Cambio de prioridad

Cambios: `PUT /api/v1/tickets/{ticket}/priority` (Action `ChangeTicketPriority`, solo administradores) con control de versión mediante `Ticket::updateVersioned()`. Se permite en cualquier estado, incluso en tickets resueltos.

Comprobaciones:

| Comprobación | Resultado |
| --- | --- |
| `php artisan test` | 158 pruebas aprobadas; cobertura total 99,5 % |
| Reglas | Cambio con actividad `priority_changed`; misma prioridad sin cambios ni actividad; estado, responsable y `resolved_at` intactos; ticket resuelto admitido |
| Permisos | Solicitante y agente responsable 403; agente que no ve el ticket 404; sin sesión 401 |
| Validación | Prioridad desconocida y versión ausente 422; nombre del campo traducido en ambos idiomas |
| Concurrencia | Versión desactualizada 409; el primer cambio se conserva |
| Larastan nivel 5 y Pint | Sin errores |

### 2026-12-01 · E3-05 · Comentarios

Cambios: `GET` y `POST /api/v1/tickets/{ticket}/comments` (`TicketCommentController`, sin Action porque es una sola escritura), `CommentResource` con el rol del autor y nombre del campo `body` traducido.

Comprobaciones:

| Comprobación | Resultado |
| --- | --- |
| `php artisan test` | 184 pruebas aprobadas; cobertura total 99,5 % |
| Listado | Orden cronológico con desempate por ID; paginación y límites 422; autores cargados sin consultas por comentario; ticket resuelto legible |
| Comentar | Solicitante, agente responsable y administrador 201; autor y ticket de la sesión y la ruta; versión sin cambios y sin actividad |
| RN-08 y RN-09 | Ticket resuelto 403 para todos los perfiles; HTML guardado y devuelto tal cual; vacío, solo espacios, más de 5 000 caracteres o no texto 422; 5 000 aceptado |
| Acceso | Ticket fuera del ámbito 404 en ambos endpoints; sin sesión 401 |
| Larastan nivel 5 y Pint | Sin errores |

### 2026-12-01 · E3-06 · Historial y cierre de E3

Cambios: `GET /api/v1/tickets/{ticket}/activities` (`TicketActivityController`, solo administradores, paginado) y `ActivityResource`, que entrega `changes` siempre como `from` y `to` y reemplaza los IDs de responsables por `{ id, name }` con una sola consulta por página. Pruebas de atomicidad de la actividad para crear, asignar, cambiar estado y cambiar prioridad.

Comprobaciones:

| Comprobación | Resultado |
| --- | --- |
| `php artisan test` | 201 pruebas aprobadas; cobertura total 99,8 % |
| Recorrido | Crear, asignar, iniciar, priorizar y resolver por HTTP: cinco eventos del más nuevo al más antiguo, con actor, valores y fechas |
| Consultas | Actores y responsables cargados sin consultas por evento |
| Permisos | Solicitante y agente responsable 403; quien no ve el ticket 404; sin sesión 401 |
| Atomicidad | Con el registro de actividad forzado a fallar, las cuatro operaciones responden 500 y el ticket queda sin cambios. Comprobación inversa: al quitar temporalmente la transacción de `ChangeTicketPriority`, la prueba falla; se restauró el archivo |
| Larastan nivel 5 y Pint | Sin errores |

Incidencia: MySQL guarda el JSON con las claves reordenadas (`to` antes que `from`). `ActivityResource` entrega siempre `from` y luego `to`.

Con esta tarea se cumplen los criterios de finalización de E3.

### 2026-12-01 · E4-01 · Base del frontend

Cambios: router en modo de datos con zona privada protegida por `requireSession`, caché de TanStack Query, cliente HTTP único con traducción de errores a `ApiError`, aviso de sesión expirada, pantallas de carga y de error (403, 404, inesperado), barra superior con la cuenta actual y textos en `es` y `en` con i18next. Pantallas de inicio de sesión y tickets provisionales hasta E4-02 a E4-05. Nueva dependencia de desarrollo: `msw` 3.0.8, sin scripts de instalación.

Comprobaciones:

| Comprobación | Resultado |
| --- | --- |
| `npm run test` | 37 pruebas aprobadas: traducción de cada código de error, CSRF, ruta de regreso segura, redirección sin sesión, recarga en rutas internas, sesión perdida (401 y 419), indicador de carga, 404 y reintento ante error inesperado |
| `typecheck`, `lint`, `format:check` y `build` | Sin errores |
| Navegador integrado contra Vite y Laravel | Sin sesión: `/tickets/128` muestra "Cargando…" y lleva a `/sign-in?redirect=%2Ftickets%2F128`; `/sign-in?reason=expired` se recarga y muestra el aviso; una dirección inexistente lleva al inicio de sesión recordando la ruta |
| `npm audit --omit=dev` | Sin vulnerabilidades |

Incidencias:

- `app/app.tsx` creaba la aplicación al importarse; las pruebas que lo importaban levantaban a escondidas un segundo router con su propia consulta de sesión. La aplicación se crea ahora solo en `main.tsx` y los proveedores están en `app/providers.tsx`, sin efectos al importar.
- MSW 3 renombró `onUnhandledRequest` a `onUnhandledFrame`. Vitest no revisa tipos, así que con el nombre anterior las pruebas pasaban sin la protección contra solicitudes no simuladas; lo detectó `typecheck`. Se comprobó que una solicitud sin simular ahora hace fallar la prueba.
- TanStack Query 5.108 marca como obsoletos `ensureQueryData` y `fetchQuery`; se usa `queryClient.query({ ...options, staleTime: 'static' })`, según su documentación vigente.
- En el navegador, la verificación de sesión tarda de 2 a 5 segundos en este equipo (PHP leyendo archivos montados desde Windows). Sin indicador la página quedaba en blanco; se agregó la pantalla de carga.
- La pantalla de inicio de sesión vive en `/sign-in`: el proxy de Vite reenvía `/login` a Laravel y la recarga fallaría.

### 2026-12-01 · E4-02 · Inicio y cierre de sesión

Cambios: formulario de inicio de sesión con React Hook Form y Zod, avisos de credenciales incorrectas, bloqueo con cuenta regresiva y error inesperado; barra superior con iniciales, nombre, rol y botón de cerrar sesión; pantalla "Cerraste sesión" en `/signed-out`; barra de progreso de navegación. Diseño según los tableros Login, Login-Error, Login-Bloqueo, Sesion-Cerrada y Barra superior del lienzo. Componentes de shadcn/ui agregados: `button`, `input` y `label` (revisados con `--dry-run` y `--view` antes de escribirlos; sin dependencias nuevas).

Comprobaciones:

| Comprobación | Resultado |
| --- | --- |
| `npm run test` | 53 pruebas aprobadas (16 nuevas): validación sin llamar a la API, orden CSRF y login, regreso a la ruta pedida y descarte de un regreso a otro sitio, credenciales incorrectas, bloqueo con reloj simulado, error inesperado, estado de envío, cierre de sesión (correcto, 401 y 500) y vuelta al inicio de sesión |
| `typecheck`, `lint`, `format:check` y `build` | Sin errores |
| Navegador integrado contra Laravel | Validación de campos vacíos con foco en el primero; con un correo inexistente, `csrf-cookie` 204 y `POST /login` 422 con el aviso del lienzo; tras agotar los intentos, `POST /login` 429 con aviso ámbar y "Reintentar en 0:14" según `Retry-After` |
| Inicio y cierre de sesión con una cuenta demo (realizado por el responsable en su navegador) | Entra a `/tickets` con iniciales, nombre y rol en la barra superior; el cierre de sesión funciona. Ambos tardan de 4 a 5 segundos |

Incidencias:

- El panel del navegador está en modo oscuro y los campos se veían grises: Tailwind 4 activa `dark:` con el modo oscuro del sistema y los componentes de shadcn/ui lo usan. Se limitó `dark:` a una clase `.dark`.
- En este equipo cada intento de inicio de sesión tarda unos 10 segundos (dos viajes a PHP), así que seis intentos desde el formulario no caben en la ventana de 60 segundos del límite. Para comprobar el 429 se agotaron los intentos con curl y el intento final se hizo en el navegador, con un correo inexistente para no bloquear cuentas demo.
- Lentitud del entorno local: incluso `GET /up` tarda de 2,4 a 5,6 segundos. La causa es que `backend/vendor` vive en la carpeta de Windows montada en el contenedor y OPcache revisa cada archivo en cada solicitud (`revalidate_freq = 0`). Una prueba temporal con `revalidate_freq = 2` bajó una solicitud en caliente a 0,22 segundos, pero la lentitud vuelve tras 2 segundos sin uso. Solo afecta al desarrollo en Windows; se resolvió en la tarea siguiente (volumen `backend-vendor`).
- El paquete JavaScript pasó de 152 kB a 211 kB comprimido (Zod, React Hook Form y Base UI) y Vite avisa del tamaño. Queda pendiente dividirlo por pantalla en E5; no se subió el umbral del aviso.

### 2026-12-01 · Entorno · Dependencias PHP en un volumen de Docker

Cambio: `compose.yaml` monta el volumen `backend-vendor` en `/var/www/html/vendor`, igual que `frontend-node-modules` en el frontend. Se recreó el servicio `backend` y se ejecutó `composer install` dentro del contenedor para llenar el volumen.

Comprobaciones (6 solicitudes separadas por 3 segundos, como clics de una persona):

| Solicitud | Antes | Después |
| --- | --- | --- |
| `GET /up` por Nginx | 2,6 a 8,4 s | 0,11 a 0,43 s |
| `GET /api/v1/me` por Nginx | 2,3 a 3,0 s | 0,13 a 0,16 s |
| `GET /api/v1/me` por Vite | No medido | 0,12 a 0,16 s |
| `php artisan test` | 201 pruebas aprobadas | 201 pruebas aprobadas |
| Larastan nivel 5 y Pint | Sin errores | Sin errores |

Consecuencias: la carpeta `backend/vendor` del equipo deja de actualizarse; si un editor la usa para autocompletar, ve la versión anterior. Las pruebas, Larastan, Pint y Laravel Boost se ejecutan dentro del contenedor y usan el volumen. `docker compose down -v` borra el volumen y obliga a repetir `composer install`. Producción no monta carpetas del equipo, así que el problema no aplica allí.

### 2026-12-01 · E4-03 · Listado de tickets

Cambios: listado paginado por el servidor (`GET /api/v1/tickets`) con tabla, etiquetas de estado y prioridad, responsable o "Sin asignar", fecha en hora de Chile y pie con rango, zona horaria y paginación; pestañas por rol en la barra superior; estados de carga, vacío por vista, página inexistente y error con reintento. Diseño según los tableros Main, Listado-Agente y Estados del lienzo.

Comprobaciones:

| Comprobación | Resultado |
| --- | --- |
| `npm run test` | 81 pruebas aprobadas (28 nuevas), estables en tres ejecuciones seguidas: filas y etiquetas, fecha 12:15 UTC → 09:15 en Chile, cambio de día, GMT-3 y GMT-4, paginación con caché, vistas por rol, columna de solicitante oculta, vacíos por vista, página inexistente, error con reintento y valores inválidos en la dirección |
| `typecheck`, `lint`, `format:check` y `build` | Sin errores |
| Navegador con `admin@demo.test` (revisado por el responsable) | "Todos los tickets" muestra los 12 tickets de demostración del más nuevo al más antiguo, con empate resuelto por número; pie "1–12 de 12 tickets · Horas en GMT-3", página 1 de 1. "Mis solicitudes" (`?view=mine`) muestra el mensaje vacío |

Incidencias:

- oxlint (regla `react/purity`) detectó `new Date()` durante el dibujo del pie del listado. Se toma la hora una vez al montar con `useState(() => new Date())`.
- Tres pruebas fallaban de forma intermitente: revisaban la solicitud a la API apenas aparecía el título, que no depende de los datos. Ahora esperan la solicitud con `waitFor`.

### 2026-12-01 · E4-04 · Crear tickets

Cambios: pantalla `/tickets/new` con título y descripción, contadores, ayudas, aviso de valores iniciales (Abierto y Media) y botones Cancelar y Crear ticket; botón "Nuevo ticket" en el listado; aviso flotante al crear y apertura del detalle; invalidación de la caché del listado. Diseño según los tableros Crear-ticket y Confirmaciones del lienzo. Nueva dependencia: `sonner` 2.0.8 (sin dependencias propias ni scripts de instalación; `npm audit` sin vulnerabilidades). Componente `textarea` de shadcn/ui, sin dependencias nuevas.

Comprobaciones:

| Comprobación | Resultado |
| --- | --- |
| `npm run test` | 94 pruebas aprobadas (13 nuevas), estables en tres ejecuciones: botón desde el listado, aviso de valores iniciales, validación sin llamar a la API, conteo de caracteres con emoji, creación con datos recortados, aviso y detalle, historial reemplazado, listado actualizado, errores 422 bajo su campo, error del servidor que conserva lo escrito, envío deshabilitado y Cancelar |
| `typecheck`, `lint`, `format:check` y `build` | Sin errores. Paquete JavaScript: 234 kB comprimido (antes 216 kB) |
| Navegador con `admin@demo.test` (revisado por el responsable) | Se creó el ticket #13 con un emoji en título y descripción; el contador contó el emoji como un carácter; se abrió `/tickets/13`, el ticket apareció primero en "Todos los tickets" y en "Mis solicitudes" ("1–1 de 1 ticket") |

Incidencia: el contador mostraba "10.000" (formato de números del español) y la ayuda "10 000" (texto del lienzo). Se unificaron los textos en español a "10.000", el separador de miles que se usa en Chile.

### 2026-12-02 · E4-05 · Detalle del ticket

Cambios: pantalla `/tickets/{id}` de solo lectura con ruta de migas, número, etiquetas de estado y prioridad, título, descripción y panel de detalles (estado, prioridad, responsable, solicitante y fechas de creación, actualización y resolución en hora de Chile, con año); nota para el solicitante; "No encontramos este ticket" ante un 404 o una dirección inválida; carga y error con reintento. El ticket recién creado se guarda en la caché del detalle. Diseño según el tablero TicketDetail del lienzo; comentarios, controles e historial quedan para E4-06, E4-07 y E5-02.

Comprobaciones:

| Comprobación | Resultado |
| --- | --- |
| `npm run test` | 106 pruebas aprobadas (12 nuevas), estables en tres ejecuciones: datos y fechas, resuelto y sin asignar, descripción como texto plano con saltos de línea, ruta de migas por rol, nota del solicitante, 404, dirección inválida sin consultar la API, carga y reintento, apertura desde el listado y detalle del ticket creado sin una segunda solicitud |
| `typecheck`, `lint`, `format:check` y `build` | Sin errores |
| Navegador con `admin@demo.test` (revisado por el responsable) | #1 en progreso, #5 resuelto con fecha de resolución y `/tickets/999` con "No encontramos este ticket" |

Incidencia: en una de las capturas, las fechas del panel de detalles se partían en dos líneas porque la columna de nombres reservaba 120 px fijos. Ahora esa columna toma solo el ancho que necesita y las fechas no se parten.

### 2026-12-02 · E4-06 · Comentarios

Cambios: sección "Comentarios" en el detalle con lista paginada (`useInfiniteQuery`), autor con iniciales, rol y fecha, texto plano con saltos de línea, "Mostrar más comentarios" y formulario con contador, nota y aviso flotante al publicar. En tickets resueltos el formulario se reemplaza por un aviso; si el ticket se resuelve mientras se escribe (403), se muestra el texto y se recarga el detalle. Borrador del comentario en `sessionStorage`, restaurado tras una sesión expirada y borrado al publicar o cerrar sesión. Diseño según el tablero TicketDetail del lienzo.

Comprobaciones:

| Comprobación | Resultado |
| --- | --- |
| `npm run test` | 124 pruebas aprobadas (18 nuevas), estables en tres ejecuciones: lista con autor, rol y fecha; texto plano; vacío; paginación; publicar con texto recortado, aviso y campo vacío; validación de vacío, solo espacios y más de 5.000; error 422 y 500; envío deshabilitado; ticket resuelto; 403 durante la escritura; borrador restaurado, separado por cuenta y borrado al publicar y al cerrar sesión; separador de miles |
| `typecheck`, `lint`, `format:check` y `build` | Sin errores |
| Navegador con `admin@demo.test` (revisado por el responsable) | En el #1 se publicó un comentario (aviso, campo vacío, iniciales de soporte y rol "Administrador"); "Actualizado" del ticket no cambió (DEC-006). El #5 resuelto muestra el aviso en lugar del formulario. Un texto sin enviar se recuperó tras recargar la página |

Incidencias:

- Después de publicar, el campo conservaba el texto: React Hook Form lo había vaciado por dentro, pero `reset(valores)` borra el registro de los campos y depende de que la pantalla se vuelva a dibujar, algo que React Compiler evita al memorizar esa parte. Se usa `resetField`, que actualiza el campo directamente.
- El contador mostraba "5000" y la ayuda "5.000": el español no agrupa por defecto los números de cuatro cifras. Los contadores usan ahora `formatNumber` con `useGrouping: 'always'`.

### 2026-12-02 · E4-07 · Controles de atención

Cambios: panel "Atención" para el agente responsable (iniciar atención y resolver) y panel "Gestión" para el administrador (responsable, prioridad y estado: iniciar, resolver, devolver a Abierto y reabrir), habilitados según el objeto `can`; confirmación al resolver y al reabrir; avisos flotantes de éxito; aviso de conflicto 409 con "Ver información actualizada", aviso y recarga ante un 403 y motivo del servidor ante un 422. Diseño según los tableros TicketDetail y Confirmaciones del lienzo. Componente `alert-dialog` de shadcn/ui, sin dependencias nuevas; su CLI reescribió `button.tsx` solo con cambios de formato, que Prettier revirtió.

Comprobaciones:

| Comprobación | Resultado |
| --- | --- |
| `npm run test` | 138 pruebas aprobadas (14 nuevas), estables en tres ejecuciones: controles por rol, lista de responsables solo para administradores, iniciar atención con la versión vigente, confirmación al resolver (cancelar y confirmar), ticket resuelto sin comentarios, asignar, "Sin responsable" deshabilitado en progreso, reabrir con confirmación, prioridad, iniciar deshabilitado sin responsable, devolver a Abierto, conflicto 409, 403 y 422 |
| `typecheck`, `lint`, `format:check` y `build` | Sin errores. Paquete JavaScript: 264 kB comprimido (antes 241 kB) |
| Navegador (revisado por el responsable) | El responsable probó los controles en su navegador e informó que funcionan correctamente; no se registraron capturas |

### 2026-12-03 · E4-08 · Selector de idioma

Cambios: selector ES / EN en la barra superior; cambio inmediato con `PATCH /api/v1/me/locale` y reversión si falla; idioma de la cuenta aplicado al verificar la sesión y al iniciarla; regreso a español al cerrar o perder la sesión; `lang` del documento según el idioma; ejemplo de correo traducido en el inicio de sesión. Con esta tarea se completan las ocho tareas de E4.

Comprobaciones:

| Comprobación | Resultado |
| --- | --- |
| `npm run test` | 145 pruebas aprobadas (7 nuevas), estables en cinco ejecuciones de la suite completa: idioma activo, cambio inmediato con textos, etiquetas, fechas y rol en inglés, reversión ante un error, zona privada abierta en el idioma de la cuenta, idioma aplicado al iniciar sesión y regreso a español al cerrar y al perder la sesión |
| `typecheck`, `lint`, `format:check` y `build` | Sin errores |
| Navegador (revisado por el responsable) | El responsable probó el selector en su navegador e informó que funciona correctamente; no se registraron capturas |

Incidencia: con la suite completa, una prueba de comentarios falló una vez de tres; ejecutada sola pasó seis de seis. Era la primera prueba de su archivo y, con los archivos en paralelo, superó el segundo que `findBy…` espera por defecto. Se subió la espera a 3 segundos en la configuración de las pruebas; la duración total no cambió (11 a 12 segundos).

### 2026-12-03 · E5-01 · Búsqueda y filtros

Cambios: barra de búsqueda y filtros en el listado (texto o número, estado, prioridad y responsable para administradores) con "Limpiar filtros"; filtros en la dirección y en la clave de caché; búsqueda con espera de 300 ms o Enter; mensaje "No hay tickets que coincidan" que indica qué se buscó. Diseño según los tableros Main y Estados del lienzo. Sin cambios en la API, que filtra desde E3-01.

Comprobaciones:

| Comprobación | Resultado |
| --- | --- |
| `npm run test` | 167 pruebas aprobadas (22 nuevas), estables en tres ejecuciones: una sola búsqueda por palabra escrita, historial reemplazado, letras conservadas durante la navegación, Enter, `#128`, estado y prioridad con vuelta a la página 1, responsable y sin asignar, filtro de responsable solo para administradores, filtros leídos desde la dirección, paginación con filtros, limpiar, botón atrás, cambio de pestaña, sin coincidencias y lectura segura de la dirección |
| Prueba de mutación | Con la espera en 0 ms, la prueba de la búsqueda falla (`[null, 'v', 'vp', 'vpn']`); restaurada a 300 ms |
| `typecheck`, `lint`, `format:check` y `build` | Sin errores |
| Navegador (revisado por el responsable) | El responsable probó la búsqueda y los filtros en su navegador e informó que funcionan correctamente; no se registraron capturas |

Incidencias:

- Al revisar por qué fallaba la prueba de mutación se encontró un error real: si se escribía una letra justo mientras la dirección se actualizaba con la búsqueda anterior, el campo se sincronizaba con esa dirección y la letra se perdía. El campo ahora recuerda la búsqueda que envió y solo se sincroniza ante cambios externos; una prueba lo cubre.
- Los selectores de filtros repiten textos de la tabla y de la barra superior ("En progreso", el nombre de la cuenta). Seis pruebas anteriores que buscaban esos textos en toda la pantalla se acotaron a la tabla o a la barra superior.

### 2026-12-03 · E5-02 · Historial del ticket

Cambios: panel "Historial" en el detalle para administradores (`can.view_history`), con cada evento en una frase traducida, quién lo hizo en negrita y la fecha con año en hora de Chile; paginación con "Mostrar más eventos"; carga y error con reintento; recarga del historial después de cada cambio desde "Gestión". Diseño según el tablero TicketDetail del lienzo. Sin cambios en la API, que lo ofrece desde E3-06.

Comprobaciones:

| Comprobación | Resultado |
| --- | --- |
| `npm run test` | 173 pruebas aprobadas (6 nuevas), estables en tres ejecuciones: los seis tipos de frase en orden, fecha y negrita, traducción al inglés, paginación, panel oculto y sin solicitud sin permiso, error con reintento y evento nuevo tras un cambio de prioridad |
| `typecheck`, `lint`, `format:check` y `build` | Sin errores |
| Navegador (revisado por el responsable) | El responsable probó el historial en su navegador e informó que funciona correctamente; no se registraron capturas |

### 2026-12-03 · E5-03 · Responsive

Cambios: versión para celular (menos de 768 px) según los tableros Móvil-Listado, Móvil-Filtros y Móvil-Detalle del lienzo. Barra superior con botón ☰ y panel lateral (pestañas, cuenta, idioma y cierre de sesión); listado en tarjetas; búsqueda con botón "Filtros", hoja inferior con los selectores, "Ver N tickets" y etiquetas de filtros activos que se quitan con un toque; detalle en una columna con los controles arriba y el historial al final; campos y botones de 44 px de alto. Se agregó el componente `sheet` de shadcn/ui (sin dependencias nuevas). Sin cambios en la API.

Comprobaciones:

| Comprobación | Resultado |
| --- | --- |
| `npm run test` | 189 pruebas aprobadas (16 nuevas), estables en cuatro ejecuciones: menú (apertura, contenido, cierre al elegir pestaña, con Escape y con su botón, foco de vuelta, cambio a escritorio), tarjetas, botón "Nuevo", cambio a tabla al ensanchar, hoja de filtros, etiquetas, "Limpiar" que conserva la búsqueda, orden del detalle en celular y en escritorio |
| Prueba de mutación | Quitar el cierre del menú al elegir una pestaña y cambiar el orden del detalle hacen fallar las pruebas correspondientes |
| `typecheck`, `lint`, `format:check` y `build` | Sin errores. El JavaScript pasa de 269 a 275 kB comprimido; la división del código queda para E5-04 |
| Navegador (revisado por el responsable) | El responsable probó la versión para celular en el modo dispositivo de su navegador (menú, tarjetas, filtros y detalle) y la de escritorio, e informó que funcionan correctamente; no se registraron capturas |

Incidencias:

- Con la suite completa en paralelo, dos pruebas nuevas comprobaban el resultado antes de que la navegación terminara (la dirección ya había cambiado, pero la pantalla aún no). Se cambiaron para esperar el resultado visible.

### 2026-12-03 · E5-04 · Accesibilidad básica y rendimiento

Cambios: título de la pestaña por pantalla, en español e inglés; foco visible común con `:focus-visible`; borde de campos y selectores más oscuro (`#858c96`, 3,39:1 sobre blanco); enlace "Saltar al contenido"; foco al contenido principal al cambiar de pantalla, pero no al filtrar ni paginar; animaciones reducidas si el sistema lo pide. Cada pantalla se descarga al visitarla (rutas `lazy`), con React y React Router en un archivo propio que se guarda en caché. Nueva dependencia de desarrollo: axe-core 4.14 (ajuste de DEC-009). Sin cambios en la API.

Comprobaciones:

| Comprobación | Resultado |
| --- | --- |
| `npm run test` | 200 pruebas aprobadas (11 nuevas), estables en cinco ejecuciones: axe-core sin problemas en inicio de sesión, listado en escritorio y celular (con menú y hoja de filtros abiertos), detalle de administrador, formulario con errores y página inexistente; títulos de pestaña en ambos idiomas; "Saltar al contenido"; foco al cambiar de pantalla y no al filtrar |
| Prueba de mutación | Una imagen sin texto alternativo hace fallar la revisión de axe-core con la regla `image-alt`; quitar el foco al cambiar de pantalla hace fallar su prueba |
| Contraste | Todos los pares de texto calculados con la fórmula de WCAG superan 4,5:1; el más bajo es 5,58:1. El borde de los campos tenía 1,52:1, bajo el 3:1 que WCAG pide para controles; el responsable aprobó oscurecerlo a `#858c96` (3,39:1 sobre blanco, 3,14:1 sobre el fondo de página) |
| `typecheck`, `lint`, `format:check` y `build` | Sin errores ni advertencia de tamaño. Carga inicial del listado: unos 210 kB comprimidos (antes 275 kB); Zod y React Hook Form (36 kB) solo con los formularios |
| Navegador (revisado por el responsable) | El responsable recorrió la aplicación con el teclado en su navegador (salto al contenido, foco visible, títulos de pestaña en ambos idiomas) e informó que funciona correctamente; no se registraron capturas. El borde más oscuro se aplicó después de esa revisión, comprobado con el cálculo de contraste y la suite |

Incidencias:

- Con la carga diferida, la primera prueba de cada archivo esperaba a que Vitest transformara la pantalla y superaba los 3 segundos (12 fallas). La configuración de pruebas ahora importa las pantallas antes de empezar.
- Dos pruebas de filtros de E5-01 fallaban a veces: comprobaban la solicitud apenas cambiaba la dirección, antes de que la pantalla la enviara. Ahora esperan el resultado; las que leían la pantalla en ese mismo instante también.

### 2026-12-03 · E5-05a · Recorrido integral con Playwright

Cambios: entorno aislado `compose.e2e.yaml` (proyecto `ticket-management-e2e`: MySQL en memoria con `tickets_e2e`, backend que recarga los datos de demostración con una contraseña generada en cada ejecución, compilación servida con `vite preview` y Playwright 1.65 con Chromium); recorrido de los tres roles en escritorio, variante en celular y revisión con axe-core en el navegador. Playwright reemplaza a Pest Browser (ajuste de DEC-009). Corrección de accesibilidad encontrada por el recorrido: los botones ES/EN ahora se llaman "ES Español" y "EN English", con el texto visible al inicio (WCAG 2.5.3). Sin cambios en la API.

Comprobaciones:

| Comprobación | Resultado |
| --- | --- |
| Recorrido (`docker compose -f compose.e2e.yaml run --rm --build playwright`) | 7 pruebas aprobadas en unos 30 s, estables en tres ejecuciones desde cero: crear y comentar; tickets ajenos ocultos en listado, búsqueda, interfaz y API (404); prioridad, asignación e historial; inicio, comentario y resolución con confirmación; ticket resuelto sin comentarios; idioma inglés persistente; celular; axe-core con contraste en inicio de sesión, listado y detalle |
| Entorno de desarrollo | Siguió levantado y sin cambios durante las ejecuciones; `compose.yaml` no se modificó |
| `npm run test` | 200 pruebas aprobadas, estables en tres ejecuciones; Vitest excluye `e2e/` |
| `typecheck`, `lint`, `format:check` y `build` | Sin errores; `e2e/` tiene su propio `tsconfig.e2e.json` |
| Ejecución por el responsable | 7 pruebas aprobadas (revisado por el responsable, sin capturas) |

Incidencias:

- axe-core en Chromium encontró que los botones ES/EN tenían un nombre accesible distinto del texto visible ("English" para "EN"): quien usa control por voz no podía nombrarlos. En jsdom esa regla no se detecta. Se corrigió y no hubo problemas de contraste.
- La consulta directa a la API desde la prueba respondió 401: Sanctum solo usa la cookie de sesión si la solicitud indica que viene de la aplicación (`Referer`), como hace el navegador. La prueba ahora la envía y obtiene 404.
- La prueba en celular usaba la cuenta que el recorrido de escritorio deja en inglés; ahora usa otra solicitante para no depender del orden.

### 2026-12-03 · E5-05c · Huecos de la matriz de evidencia

Cambios: `DemoSeeder` se niega a ejecutarse en producción, incluso con `db:seed --force` (RF-13); prueba de Playwright de la protección CSRF contra el stack real (RNF-01); RF-16 y DEC-010 nombran la ubicación real del selector de idioma. La matriz pasa a 22 requisitos verificados y 3 parciales, que dependen de E5-06 y E6-02. Corrección en la interfaz, encontrada por el recorrido: la búsqueda pendiente ya no interrumpe la apertura de un ticket. Sin cambios en la API.

Comprobaciones:

| Comprobación | Resultado |
| --- | --- |
| `php artisan test --coverage` | 202 pruebas aprobadas (1 nueva); cobertura 99,8 % |
| Prueba de mutación de la protección de producción | Sin la verificación, la prueba nueva falla; restaurada, pasa |
| Recorrido (`docker compose -f compose.e2e.yaml run --rm --build playwright`) | 9 pruebas aprobadas en unos 32 s, estables en tres ejecuciones seguidas. Sin la cabecera CSRF, `POST /login` responde 419 con "Tu sesión expiró. Vuelve a iniciar sesión."; con ella, 422 por credenciales |
| Prueba de mutación de la búsqueda pendiente | Sin la corrección, `navegacion.spec.ts` falla; con ella, pasa |
| `npm run test` | 200 pruebas aprobadas, estables en tres ejecuciones |
| Larastan nivel 5 y Pint | Sin errores |
| `typecheck`, `lint`, `format:check` y `build` | Sin errores. oxlint muestra dos avisos previos (E5-04) en `vite.config.ts` |

Incidencia: Pest no puede comprobar el 419. Laravel omite la verificación CSRF mientras corren sus pruebas, así que esa prueba siempre pasaría. Por eso se agregó al recorrido, que usa el backend real.

Incidencia: en una segunda ejecución falló el paso de la administradora (1 de 6 ejecuciones del recorrido desde E5-05a). La traza mostró la causa, un error real de la interfaz y no de la prueba. Quien escribe en Buscar y abre un ticket antes de que pasen los 300 ms de espera queda en el listado. La pantalla de detalle se descarga al visitarla por primera vez (E5-04). Si esa descarga tarda, la búsqueda pendiente se cumple durante la navegación y la reemplaza por una vuelta al listado. Ahora la búsqueda se descarta si ya hay una navegación hacia otra pantalla. `navegacion.spec.ts` lo reproduce siempre, retrasando a propósito la descarga del detalle.

### 2026-12-11 · E5-06a · Instalación desde cero con la interfaz completa

Se clonó `develop` (commit `e1d5701`) en una carpeta temporal y se siguió el [procedimiento de ejecución local](#procedimiento-de-ejecución-local) en PowerShell, sobre Windows 11 Home (10.0.26300) con Docker 29.10.1 y Compose v5.8.1. Para no afectar el entorno en uso, el clon se ejecutó con `COMPOSE_PROJECT_NAME=e506-clon-limpio` y puertos 18080, 15173 y 18081. Al terminar se eliminaron sus contenedores, volúmenes, redes, imágenes y carpeta, y también los del entorno aislado de Playwright.

Resultados:

| Comprobación | Resultado |
| --- | --- |
| Pasos 1 a 5 (copiar `.env`, levantar, `composer install`, `key:generate`, `migrate`) | Sin errores; `up` en 27 s y `composer install` en 28 s |
| Datos de demostración (`db:seed`) | Sin errores, en 2,7 s |
| El frontend instala sus dependencias al iniciar | 520 paquetes en 27 s; Vite listo |
| `/up` directo, `/up` por el proxy, frontend y phpMyAdmin | 200, 200, 200 y 200 |
| Inicio de sesión con `admin@demo.test` en el navegador | **Falló con el puerto alternativo** (ver incidencia); correcto tras ajustar `backend/.env` |
| Backend: Pest con cobertura mínima de 80 % | 202 pruebas aprobadas; cobertura 99,8 %; 41 s |
| Backend: Larastan y Pint | Sin errores; 95 archivos conformes |
| Frontend: typecheck, lint, format:check, pruebas y build | Sin errores (lint: 0 errores, 2 avisos); 200 pruebas aprobadas |
| Recorrido integral con Playwright (`compose.e2e.yaml`) | 9 de 9 aprobados en 42 s (75 s con el arranque) |
| Persistencia tras `down` y `up` | 6 migraciones conservadas |

Tamaños: `vendor` 172 MB, `node_modules` 366 MB, imagen del backend 913 MB. Las imágenes base ya estaban en la caché del equipo, por lo que no se midió la descarga de una primera instalación.

Incidencias:

- Al cambiar `FRONTEND_PORT`, el inicio de sesión respondía 200, pero `/api/v1/me` devolvía 401 y la aplicación volvía a "Tu sesión expiró". Causa: `SANCTUM_STATEFUL_DOMAINS` y `APP_URL` de `backend/.env` siguen apuntando al puerto 5173. Se documentó en [Problemas frecuentes](#problemas-frecuentes).
- `compose.e2e.yaml` usa volúmenes con nombre fijo (`ticket-management-app_*`); con otro `COMPOSE_PROJECT_NAME` hay que indicarlos con un archivo adicional de Compose. Se documentó en [Pruebas](testing.md).
- `DEMO_USER_PASSWORD` se pide ahora junto con las demás contraseñas locales, en el paso 2.
- Aviso no bloqueante de oxlint: escape innecesario `\/` en `frontend/vite.config.ts`. Sin cambios.

Con esta verificación, RNF-03 pasa a verificado en la [matriz de evidencia](evidence.md).
