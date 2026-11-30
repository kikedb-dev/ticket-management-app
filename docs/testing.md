# Pruebas

Estado: los comandos de esta página se verificaron el 2026-12-01 con Docker Compose (ver la minuta en [Despliegue](deployment.md)). La suite todavía contiene solo pruebas del scaffold; las pruebas del dominio llegan desde E2.

Las herramientas se definen en [DEC-009](decisions.md#dec-009--versiones-y-herramientas-del-entorno).

## Qué se prueba

| Capa | Herramienta | Alcance |
| --- | --- | --- |
| Backend | Pest | Autenticación, autorización por recurso, validación, transiciones, filtros y persistencia |
| Frontend | Vitest y Testing Library | Componentes, formularios y estados de carga, vacío y error |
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

## Registro de resultados

Al cerrar una tarea se registran los comandos ejecutados y su resultado real, incluidos fallos y limitaciones. No se reportan pruebas que no se hayan ejecutado.
