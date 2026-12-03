# Pruebas

Estado: los comandos de esta página se verificaron el 2026-12-01 con Docker Compose (ver la minuta en [Despliegue](deployment.md)). El backend tiene pruebas de toda la API (E2 y E3); el frontend, de la base de navegación, sesión y errores (E4-01).

Las herramientas se definen en [DEC-009](decisions.md#dec-009--versiones-y-herramientas-del-entorno).

## Qué se prueba

| Capa | Herramienta | Alcance |
| --- | --- | --- |
| Backend | Pest | Autenticación, autorización por recurso, validación, transiciones, filtros y persistencia |
| Frontend | Vitest, Testing Library y MSW | Navegación, sesión, errores, componentes, formularios y estados de carga, vacío y error |
| Accesibilidad | axe-core, dentro de Vitest | Etiquetas, nombres de botones y enlaces, roles e ids en las pantallas principales (E5-04) |
| Recorrido integral | Pest Browser | Flujos completos desde el navegador (etapa E5) |
| Calidad estática | Larastan, Pint, TypeScript, oxlint y Prettier | Tipos, errores comunes y formato |

## Base de datos de pruebas

La suite usa `tickets_test`, una segunda base en el mismo servidor MySQL, exclusiva para pruebas. MySQL la crea la primera vez que inicia y le da permisos al usuario de la aplicación.

- Las pruebas pueden vaciar y recrear esa base en cada ejecución.
- Nunca deben apuntar a la base de desarrollo ni a datos reales.
- `backend/phpunit.xml` fija la base con `<server name="DB_DATABASE" value="tickets_test" force="true"/>`. Se usa `<server>` y no `<env>` porque Docker Compose define `DB_DATABASE=tickets` como variable del contenedor y Laravel la leería primero.
- La prueba `tests/Feature/TestDatabaseTest.php` falla si la suite apunta a otra base. No debe eliminarse.

## Comandos

PHP y Node se ejecutan dentro de los contenedores, no en el equipo anfitrión. Los nombres de servicio corresponden a [Arquitectura](architecture.md#docker-de-desarrollo).

| Objetivo | Comando |
| --- | --- |
| Pruebas del backend | `docker compose exec backend php artisan test` |
| Un archivo o filtro | `docker compose exec backend php artisan test --filter=NombreDeLaPrueba` |
| Cobertura del backend | `docker compose exec backend php artisan test --coverage` |
| Cobertura con mínimo | `docker compose exec backend php artisan test --coverage --min=<umbral>` |
| Análisis estático | `docker compose exec backend ./vendor/bin/phpstan analyse` |
| Formato PHP (solo revisar) | `docker compose exec backend ./vendor/bin/pint --test` |
| Pruebas del frontend | `docker compose exec frontend npm run test` |
| Pruebas del frontend en modo vigilancia | `docker compose exec frontend npm run test:watch` |
| Tipos de TypeScript | `docker compose exec frontend npm run typecheck` |
| Lint del frontend (oxlint) | `docker compose exec frontend npm run lint` |
| Formato del frontend (solo revisar) | `docker compose exec frontend npm run format:check` |
| Compilación de producción | `docker compose exec frontend npm run build` |

El umbral mínimo de cobertura para cerrar el MVP es 80 % del código de `app/` (DEC-012), por lo que `<umbral>` es `80`. Los servicios deben estar levantados (`docker compose up -d`).

## Cobertura de código y PCOV

La **cobertura** indica qué líneas del código se ejecutaron durante las pruebas y cuáles nunca. Sirve para detectar comportamientos sin probar: por ejemplo, si ninguna prueba reabre un ticket, ese código aparece sin cubrir.

Para medirla, PHP necesita una extensión que registre cada línea ejecutada:

- **Xdebug** mide cobertura y además permite depurar paso a paso, pero hace que las pruebas sean varias veces más lentas.
- **PCOV** solo mide cobertura y es mucho más rápido.

El proyecto usa PCOV. Se instala únicamente en la imagen de desarrollo y nunca en producción. Sin PCOV, `php artisan test` funciona igual, pero la opción `--coverage` no puede generar el reporte.

Cómo leer el resultado:

- El reporte muestra un porcentaje por archivo y un total.
- Un porcentaje bajo en Policies, Actions o Form Requests indica reglas de negocio o permisos sin probar y merece atención.
- Una cobertura alta no garantiza que las pruebas verifiquen el resultado correcto; solo indica que el código se ejecutó.

## Integración continua

Cada push a `develop` o `main`, y cada Pull Request hacia esas ramas, ejecuta en GitHub Actions las mismas comprobaciones de esta página (`.github/workflows/ci.yml`). Corre en una máquina temporal de GitHub: no usa el equipo local ni ningún servidor, y no despliega nada.

| Trabajo | Comprobaciones |
| --- | --- |
| Backend (PHP 8.5, MySQL 8.4 como servicio temporal con `tickets_test`) | `php artisan test --coverage --min=80`, Larastan y Pint |
| Frontend (Node 26) | `npm ci`, `typecheck`, `lint`, `format:check`, `test` y `build` |

- La cobertura mínima de 80 % sobre `app/` (DEC-012) se exige en cada ejecución: si baja, la CI falla.
- El resultado aparece como ✅ o ❌ junto a cada commit en GitHub, en la pestaña **Actions** y en la insignia del README.
- Las credenciales de MySQL del workflow son valores de prueba que solo existen dentro de la máquina temporal; el workflow no usa secretos y solo tiene permiso de lectura sobre el repositorio.

**Si la CI falla:** abrir la ejecución en la pestaña **Actions**, ver qué paso falló y repetir ese comando en local con Docker (tabla de [Comandos](#comandos)). Por ejemplo, si falla "Formato (Pint)", ejecutar `docker compose exec backend vendor/bin/pint` para corregir y volver a hacer commit.

## Pruebas del frontend con MSW

Las pruebas del frontend no llaman a Laravel. MSW (Mock Service Worker) intercepta las solicitudes reales de axios y responde lo que define cada prueba, así se prueban el cliente HTTP, la caché y el router tal como funcionan en el navegador.

- `src/test/server.ts` crea el servidor simulado y ofrece respuestas comunes (`signedInAs()`, `signedOut()`).
- `src/test/setup.ts` lo activa con `onUnhandledFrame: 'error'`: una solicitud sin respuesta definida hace fallar la prueba. En MSW 3 la opción se llama así; el nombre anterior (`onUnhandledRequest`) no existe y TypeScript lo rechaza.
- `src/test/render-app.tsx` monta la aplicación completa en cualquier ruta con `createMemoryRouter`, como si se abriera esa dirección en el navegador.
- Para simular a una persona se usa `@testing-library/user-event`, que dispara los eventos completos de un clic o del teclado.
- `findBy…` y `waitFor` esperan hasta 3 segundos (`asyncUtilTimeout`). Con la suite completa los archivos corren en paralelo y la primera prueba de cada uno puede tardar más que el segundo que se espera por defecto; solo se espera más cuando hace falta.
- Cada prueba empieza sin borradores de comentarios (`sessionStorage`) y en español.
- Las pantallas se cargan con `import()` (rutas `lazy`). `setup.ts` las importa antes de las pruebas de cada archivo: si no, la primera prueba esperaría a que Vitest transforme la pantalla y sus dependencias, y con la suite en paralelo superaría los 3 segundos.
- `src/test/axe.ts` ofrece `expectNoAccessibilityViolations()`, que revisa la pantalla con axe-core y falla mostrando la regla y el elemento con problemas. La regla de contraste está desactivada porque jsdom no calcula estilos; el contraste se revisa calculando los pares de colores (ver [Arquitectura](architecture.md)) y en el navegador.
- Después de una navegación, la dirección (`router.state.location`) cambia antes de que la pantalla se dibuje y antes de que salga la solicitud nueva. Lo que depende del dibujo se comprueba con `waitFor`, no justo después de esperar la dirección.
- jsdom no tiene `matchMedia`. `src/test/viewport.ts` lo simula con un ancho de pantalla: cada prueba empieza en escritorio (1280 px); `setMobileViewport()` la pasa a un celular de 390 px y `setViewportWidth()` simula girar el teléfono o ensanchar la ventana. Los tamaños de CSS no se pueden comprobar en jsdom; se revisan en el navegador.

## Registro de resultados

Al cerrar una tarea se registran los comandos ejecutados y su resultado real, incluidos fallos y limitaciones. No se reportan pruebas que no se hayan ejecutado.
