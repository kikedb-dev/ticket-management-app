# Despliegue y ejecución local

Estado: documento en construcción. Existen los scaffolds de `backend/` y `frontend/`, pero todavía no hay `compose.yaml` (E1-04). El procedimiento de ejecución local se verificará desde un clon limpio en E1-06. No existe configuración de producción (E6).

Este documento reúne dos cosas:

1. **Procedimiento:** cómo levantar el proyecto. Las secciones marcadas como *previsto* aún no se han ejecutado.
2. **Minuta de despliegue:** registro cronológico de lo que efectivamente se ejecutó en el entorno, con su resultado.

## Requisitos del equipo anfitrión

| Herramienta | Uso | Versión comprobada (2026-11-30) |
| --- | --- | --- |
| Git | Clonar y versionar | 2.55 |
| Docker con Compose | Ejecutar PHP, Node, MySQL y Nginx | Docker 29.9 · Compose 5.7 |

No es necesario instalar PHP, Composer ni Node en el equipo: se ejecutan dentro de contenedores con las versiones de [DEC-009](decisions.md#dec-009--versiones-y-herramientas-del-entorno). En Windows se requiere Docker Desktop con contenedores Linux.

## Servicios previstos

| Servicio | Imagen base | Acceso desde el equipo |
| --- | --- | --- |
| `frontend` | `node:26-alpine` | `http://127.0.0.1:5173` |
| `nginx` | Nginx | `http://127.0.0.1:8080` |
| `backend` | `php:8.5-fpm` con `pdo_mysql`, `bcmath`, `intl` y PCOV | Solo red interna |
| `mysql` | `mysql:8.4` | Solo red interna |
| `phpmyadmin` | phpMyAdmin | `http://127.0.0.1:8081` (solo desarrollo) |

## Variables de entorno

| Archivo | Variables relevantes |
| --- | --- |
| `backend/.env` (copia de `backend/.env.example`) | `APP_KEY`, `APP_LOCALE=es`, conexión `DB_*` al servicio `mysql`, `SESSION_DRIVER=database`, `QUEUE_CONNECTION=sync` |
| Entorno del servicio `frontend` | `API_PROXY_TARGET` (por defecto `http://nginx:80`) y `WATCH_POLLING=true` para detectar cambios en carpetas montadas desde Windows |

Los archivos `.env` no se versionan. El frontend no usa variables `VITE_`: la API se consume con rutas relativas a través del proxy de Vite.

## Procedimiento de ejecución local (previsto)

Se completará y verificará en E1-04 y E1-06:

1. Clonar el repositorio y cambiar a la rama `develop`.
2. Copiar `backend/.env.example` a `backend/.env` y definir la contraseña local de la base.
3. Construir y levantar los servicios con Docker Compose.
4. Instalar dependencias de PHP y Node dentro de sus contenedores.
5. Generar `APP_KEY` y ejecutar las migraciones de forma explícita.
6. Opcional: cargar los datos de demostración con los seeders.
7. Abrir `http://127.0.0.1:5173`.

Las migraciones y los seeders nunca se ejecutan automáticamente al iniciar los contenedores.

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
