# Registro de decisiones

Este registro distingue decisiones acordadas, diseño inicial para revisión y asuntos pendientes. Una decisión de diseño no acredita su implementación. Fecha de esta línea base: 2026-11-23.

## DEC-001 — Monorepo y separación frontend/backend

**Estado:** acordada; implementada en E1 (`backend/` y `frontend/` en un solo repositorio).

**Contexto:** se necesita una interfaz web y una API con responsabilidades distinguibles en un único repositorio.

**Alternativas:** repositorios separados; renderizado de servidor con integración de páginas; monorepo con SPA y API.

**Decisión:** un monorepo con Laravel en `backend/`, React/TypeScript/Vite en `frontend/`, infraestructura en `docker/` y documentación en `docs/`.

**Justificación:** facilita coordinar contratos y cambios sin mezclar reglas del servidor con presentación.

**Consecuencias:** deben documentarse dos conjuntos de dependencias, su ejecución conjunta y el manejo de sesiones entre sus entradas HTTP. No se adopta Inertia ni un segundo backend en Node.

## DEC-002 — Tres roles desde el MVP

**Estado:** acordada; implementada en el backend (E2-03) y reflejada en la interfaz (E4).

**Contexto:** atender tickets y administrar el sistema requieren permisos diferentes.

**Alternativas:** usuario/administrador; usuario/agente/administrador; permisos configurables por cuenta.

**Decisión:** incluir `user`, `agent` y `admin`, con un rol por usuario. La matriz inicial se define en [Requerimientos](requirements.md).

**Justificación:** permite asignar atención sin entregar permisos administrativos. Un sistema dinámico de permisos no es necesario para este alcance.

**Consecuencias:** se necesitan pruebas de visibilidad y operaciones para cada rol. El agente consulta tickets propios y asignados; no hay bandeja global de autoasignación en el MVP.

## DEC-003 — Sanctum, sesiones y Policies

**Estado:** acordada (revisión E0-02, 2026-12-01). Sanctum instalado en E1; la configuración de sesión de la SPA se implementa en E2.

**Contexto:** la SPA es un cliente propio y la aplicación debe autorizar cada recurso.

**Alternativas:** tokens personales persistidos por el navegador; sesiones mediante Sanctum; OAuth para clientes de terceros.

**Decisión propuesta:** Sanctum con cookies de sesión y CSRF, sesiones en MySQL y Policies de Laravel. No almacenar tokens de acceso en `localStorage`.

**Justificación:** se utiliza la autenticación mantenida por Laravel y no existe un requisito de clientes externos.

**Consecuencias:** validar cookies y proxy desde navegador; configurar orígenes y credenciales explícitamente si cambia la topología. Los listados requieren ámbito de visibilidad además de Policies.

**Referencia:** [Autenticación de SPA con Sanctum](https://laravel.com/docs/sanctum#spa-authentication).

## DEC-004 — Docker de desarrollo con cinco servicios

**Estado:** acordada (revisión E0-02, 2026-12-01); implementada en E1-04.

**Contexto:** el entorno debe ser reproducible con MySQL, PHP y recarga del frontend.

**Alternativas:** herramientas instaladas solo en el host; servidor de desarrollo PHP; PHP-FPM con Nginx y contenedores separados.

**Decisión propuesta:** Vite, Nginx, PHP-FPM y MySQL mediante Compose; MySQL con volumen persistente y sin puerto publicado por defecto.

**Justificación:** separa procesos y proporciona una entrada HTTP para PHP-FPM. El proxy de Vite simplifica la comunicación del navegador durante desarrollo.

**Consecuencias:** comprobar montajes y recarga en Windows, health checks y ejecución de herramientas PHP dentro del contenedor. La configuración local no será la configuración de producción.

**Implementación 2026-12-01:** `compose.yaml` con imágenes `mysql:8.4`, `nginx:1.30-alpine`, `node:26-alpine` (sin Dockerfile propio) y una imagen propia de PHP 8.5 en `docker/php/`. Las credenciales se definen una vez en el `.env` de la raíz y Compose las entrega a cada servicio. Detalle y resultados en [Despliegue](deployment.md).

**Actualización 2026-11-30:** se agrega un quinto servicio, phpMyAdmin, solo para desarrollo y publicado en `127.0.0.1:8081`, para revisar datos durante las pruebas manuales. Se conecta a MySQL por la red interna, por lo que MySQL sigue sin publicarse. No forma parte de producción.

## DEC-005 — Organización por funcionalidades y abstracciones acotadas

**Estado:** acordada (revisión E0-02, 2026-12-01). Implementada en el backend (E2 y E3) y en la base del frontend (E4-01); la estructura real está en [Arquitectura](architecture.md#frontend--implementado-e4-01-a-e4-08-y-e5-01-a-e5-04).

**Contexto:** se necesita que el código permanezca localizable a medida que crezcan autenticación y tickets.

**Alternativas:** frontend organizado solo por tipos de archivo; organización por funcionalidades; múltiples paquetes internos. Backend con repositorios genéricos o uso directo de Eloquent.

**Decisión propuesta:** `features/auth` y `features/tickets` en React; Form Requests, Policies, Resources y Eloquent en Laravel, con Actions cuando la operación lo requiera.

**Justificación:** mantiene juntos los cambios relacionados y evita capas sin una necesidad concreta.

**Consecuencias:** compartir código cuando exista reutilización real y evitar componentes o servicios que acumulen toda la aplicación.

## DEC-006 — Historial operativo mínimo

**Estado:** acordada (revisión E0-02, 2026-12-01). Implementada y verificada en E3 (registro en E3-01 a E3-04, consulta y pruebas de atomicidad en E3-06); visible para administradores en el detalle desde E5-02.

**Contexto:** el administrador necesita consultar cambios sin incorporar auditoría avanzada al MVP.

**Alternativas:** solo fechas en tickets; eventos operativos mínimos; auditoría genérica de todas las entidades.

**Decisión propuesta:** `ticket_activities` registra creación, asignación, prioridad y estado, con actor y fecha. Las modificaciones y su actividad serán transaccionales.

**Justificación:** cubre seguimiento básico sin almacenar copias completas ni añadir una plataforma de auditoría.

**Consecuencias:** las pruebas comprueban la consistencia de los eventos y que un fallo al registrar la actividad revierte el cambio; no habrá edición de actividades, auditoría de todas las lecturas ni métricas de atención en esta versión. Los cambios de responsable guardan IDs y la consulta muestra el nombre actual de la cuenta; si en el futuro se permite renombrar cuentas y se necesita el nombre histórico, habrá que guardarlo en `changes`.

## DEC-007 — Laravel Boost y Context7

**Estado:** instalados el 2026-12-01; servidores MCP verificados por línea de comandos y desde Claude Code (E1-05).

**Contexto:** el desarrollo asistido requiere documentación ajustada a las dependencias utilizadas y herramientas para comprender el entorno.

**Alternativas:** consultas manuales a documentación; solo instrucciones estáticas; integraciones especializadas.

**Decisión:** instalar Laravel Boost como dependencia de desarrollo del backend y configurar Context7 para documentación del frontend y sus bibliotecas.

**Justificación:** Boost aporta contexto del ecosistema Laravel; Context7 complementa consultas de React, TypeScript y otras bibliotecas. No reemplazan pruebas ni revisión de cambios.

**Consecuencias:** revisar archivos generados por Boost, preservar las reglas del repositorio, ejecutar PHP dentro del contenedor y mantener claves/configuración personal fuera de Git. Context7 no se agrega como dependencia de ejecución de React ni obliga a un servicio adicional de Compose.

**Implementación 2026-12-01:**

- Laravel Boost 2.10 (con `laravel/mcp` 1.3 como dependencia propia), configurado en `backend/boost.json` para Claude Code, sin opciones de Laravel Cloud.
- Guías generadas en `backend/AGENTS.md` y skills en `backend/.claude/skills/` (`laravel-best-practices`, `testing-best-practices` e `infer-conventions`), versionadas. Las reglas del proyecto para Boost están en `backend/.ai/guidelines/project.md` y se incluyen al inicio de las guías generadas; regenerar con `docker compose exec backend php artisan boost:update`.
- `.mcp.json` en la raíz, versionado y sin claves: Boost se ejecuta dentro del contenedor (`docker compose exec -T backend php artisan boost:mcp`) y Context7 se conecta a `https://mcp.context7.com/mcp` sin clave. Una clave de Context7, si se usa, va en la configuración personal de Claude Code y nunca en el repositorio.
- El instalador de Boost no escribe `.mcp.json` (`"mcp": false`), porque generaría un comando que usa el PHP del equipo y no el del contenedor.

**Referencias:** [Laravel Boost](https://laravel.com/docs/boost), [Context7](https://github.com/upstash/context7).

## DEC-008 — Alcance controlado y avance verificable

**Estado:** acordada.

**Contexto:** el proyecto debe avanzar por tareas revisables sin ampliar el MVP de forma implícita.

**Alternativas:** generar toda la solución de una vez; construir por entregables con aceptación explícita.

**Decisión:** documentar primero, luego entorno, autenticación y recorrido funcional completo. El responsable del proyecto realiza todos los commits.

**Justificación:** permite comprobar permisos, comportamiento e instalación antes de ampliar funciones.

**Consecuencias:** cada tarea requiere alcance, aceptación, propuesta técnica y aprobación antes de implementación. No hay commits, pushes o publicaciones como efecto automático del trabajo.

## DEC-009 — Versiones y herramientas del entorno

**Estado:** acordada el 2026-11-30; instalada y verificada en E1 (E1-02 a E1-06) y de nuevo en E5-06a. Las versiones exactas de parche están fijadas en `composer.lock` y `package-lock.json`.

**Contexto:** antes de crear los scaffolds se necesitan versiones compatibles entre sí y con soporte vigente durante el desarrollo del MVP.

**Alternativas evaluadas:** PHP 8.4 o 8.5; imagen oficial de PHP o imágenes de terceros; Node 24 o 26; npm o pnpm; Xdebug o PCOV; Mailtrap o Mailpit; base de pruebas en el mismo servidor MySQL o en un contenedor aparte.

**Decisión — backend e infraestructura:**

| Componente | Selección |
| --- | --- |
| PHP | 8.5, imagen oficial `php:8.5-fpm` con las extensiones necesarias declaradas en su Dockerfile |
| Framework | Laravel 13 (admite PHP 8.3 a 8.5) |
| Base de datos | MySQL 8.4 LTS, imagen oficial `mysql:8.4` |
| Base de pruebas | Segunda base en el mismo servidor MySQL, exclusiva para la suite |
| Autenticación | Laravel Sanctum (sesiones de SPA) |
| Asistencia | Laravel Boost como dependencia de desarrollo; `laravel/mcp` llega solo como dependencia de Boost |
| Pruebas | Pest 5 con `pest-plugin-laravel` (confirmado al instalar el 2026-11-30: Pest 5.3.7 sobre Laravel 13.44 y PHP 8.5.13) |
| Cobertura | PCOV, solo en la imagen de desarrollo |
| Análisis estático | Larastan, empezando en nivel 5 |
| Formato PHP | Laravel Pint (excluye los archivos generados de `lang/`) |
| Traducciones | `laravel-lang/common` como dependencia de desarrollo; archivos versionados en `lang/es` y `lang/en` |
| Extensiones de PHP | Incluir `bcmath` en la imagen, requerida por `laravel-lang` |

**Decisión — frontend:**

| Componente | Selección |
| --- | --- |
| Entorno | Node 26 LTS, imagen `node:26-alpine`; npm como gestor |
| Base | React 19, TypeScript 7 y Vite 8 (plantilla oficial `react-ts`) |
| Optimización | React Compiler 1.0 mediante `@rolldown/plugin-babel`; la variante nativa en Rust sigue experimental |
| Navegación | React Router |
| Datos del servidor | TanStack Query sobre axios |
| Formularios | React Hook Form con esquemas Zod para las reglas de RN-09 |
| Traducciones | react-i18next (ver DEC-010) |
| Estilos | Tailwind CSS 4 con la paleta "Sobria y operativa" en variables CSS |
| Componentes accesibles | shadcn/ui (estilo `base-nova`, sobre Base UI) e íconos Lucide, incorporando solo los componentes utilizados |
| Tipografías | Inter y Space Grotesk servidas desde el proyecto con Fontsource, sin depender de servicios externos |
| Pruebas | Vitest y Testing Library; revisión automática de accesibilidad con axe-core; recorrido integral con Playwright |
| Lint y formato | oxlint (incluido por la plantilla oficial de Vite) y Prettier |

Versiones instaladas el 2026-12-01: React 19.3, React Router 8.5, TanStack Query 5.108, axios 1.21, React Hook Form 7.92, Zod 4.6, i18next 27.2, react-i18next 18.0, Vite 8.4, TypeScript 7.0, Tailwind CSS 4.3, Vitest 5.1, oxlint 1.96 y Prettier 3.10. Las versiones exactas quedan en `frontend/package-lock.json`.

**Ajuste 2026-12-01:** la plantilla oficial de Vite reemplazó ESLint por oxlint y adopta TypeScript 7. Se mantienen ambas por ser la configuración oficial y más rápida, en lugar de ESLint como se había previsto.

**Ajuste 2026-12-03 (E5-04):** se agrega axe-core 4.14 como dependencia de desarrollo para revisar la accesibilidad de las pantallas en las pruebas (RNF-06). No llega a la aplicación publicada.

**Ajuste 2026-12-03 (E5-05a):** el recorrido integral usa Playwright 1.65 (`@playwright/test`) en lugar de Pest Browser. Pest Browser está pensado para pantallas que sirve Laravel (Blade o Inertia) y necesita Node, Playwright y Chromium dentro del contenedor de PHP; esta interfaz es una aplicación React aparte, servida por Vite. Playwright, que Pest Browser usa por dentro, corre en su propio contenedor con la imagen oficial `mcr.microsoft.com/playwright`, contra un entorno aislado (`compose.e2e.yaml`). La versión de la imagen debe coincidir con la de `@playwright/test`.

**Correo:** el MVP no envía correos. Si se aprueban las vistas de correo, se usará Mailpit para desarrollo local y Mailtrap para un ambiente de pruebas compartido.

**Excluidos:** Laravel Reverb, porque el MVP no tiene requisitos de tiempo real; `laravel/mcp` como dependencia directa, porque la aplicación no expone un servidor MCP propio.

**Justificación:** PHP 8.5 mantiene soporte activo hasta diciembre de 2027, frente al cierre del soporte activo de PHP 8.4 en diciembre de 2026. MySQL 8.4 y Node 26 son líneas LTS. Las herramientas del frontend cubren estados de carga y error, validación compartida y accesibilidad sin desarrollar esas capacidades desde cero.

**Consecuencias:** la compatibilidad de Pest y de cada paquete con PHP 8.5 se confirma al instalar; si falla, se registra la versión alternativa en esta decisión. Las herramientas descartadas requieren una nueva decisión para incorporarse. El procedimiento de pruebas se describe en [Pruebas](testing.md).

**Referencias:** [Notas de versión de Laravel 13](https://laravel.com/docs/13.x/releases), [versiones soportadas de PHP](https://www.php.net/supported-versions.php), [ciclo de vida de MySQL](https://dev.mysql.com/doc/refman/8.4/en/mysql-releases.html), [calendario de Node.js](https://nodejs.org/en/about/previous-releases), [Vite 8](https://vite.dev/blog/announcing-vite8.html), [Laravel Boost](https://laravel.com/docs/13.x/boost).

## DEC-010 — Idioma de la interfaz y zona horaria

**Estado:** acordada el 2026-11-30. Backend implementado y verificado en E2-05 (2026-12-01). En la interfaz, la base de traducciones (`es` y `en`, con claves verificadas por TypeScript) se adelantó a E4-01 para que cada pantalla nazca traducida, y las etiquetas de estado y prioridad y las fechas en hora de Chile se adelantaron a E4-03, porque el listado las necesita. El selector de idioma, la preferencia guardada en la cuenta y su aplicación al iniciar sesión se implementaron en E4-08 (2026-12-03). Ajuste 2026-12-03 (E5-05c): según el lienzo de diseño, el selector está en la barra superior, junto a la cuenta, y en el celular dentro del menú ☰; RF-16 se redactó de nuevo con esa ubicación.

**Contexto:** el responsable pidió que la aplicación funcione en español por defecto y que cada usuario pueda trabajar en inglés. Los usuarios operan en Chile.

**Alternativas:** solo español; idioma según el navegador; preferencia guardada por usuario. Para las fechas: guardar y mostrar en `America/Santiago`, o guardar en UTC y mostrar en `America/Santiago`.

**Decisión:**

- Idiomas `es` (predeterminado) y `en`. La preferencia se guarda en `users.locale` y se cambia desde el menú de la cuenta; antes de iniciar sesión la interfaz está en español.
- El backend fija el idioma de cada solicitud según la cuenta autenticada, de modo que validaciones y errores llegan traducidos. Las traducciones de Laravel provienen de `laravel-lang`.
- El frontend traduce sus textos con react-i18next, con archivos por idioma dentro de `src/`. Los valores técnicos de la API (`open`, `high`, etc.) se traducen en la interfaz.
- Laravel mantiene la zona horaria `UTC` para guardar. La API entrega fechas ISO 8601 con desfase y la interfaz las muestra en `America/Santiago`.

**Justificación:** guardar en UTC evita horas duplicadas o inexistentes en los cambios de horario de verano. Guardar la preferencia en la cuenta la mantiene entre dispositivos.

**Consecuencias:** se agrega la columna `locale` a `users`, un middleware de idioma y pruebas de validación en ambos idiomas. La página Mi cuenta sigue fuera del MVP; el selector vive en el menú de la cuenta. El contenido escrito por usuarios no se traduce.

**Referencias:** [Localización en Laravel](https://laravel.com/docs/13.x/localization), [Laravel Lang](https://laravel-lang.com), [react-i18next](https://react.i18next.com).

## DEC-011 — Control de concurrencia optimista

**Estado:** acordada el 2026-12-01 (revisión E0-02). Implementada y verificada en la asignación (E3-02) en el cambio de estado (E3-03) y en el cambio de prioridad (E3-04) mediante `Ticket::updateVersioned()`.

**Contexto:** dos personas pueden modificar el mismo ticket casi al mismo tiempo, por ejemplo dos administradores asignando responsable. RNF-05 exige que un cambio no pise a otro sin aviso.

**Alternativas:** bloqueo de fila dentro de la transacción, donde el segundo cambio espera y se aplica después, pudiendo sobrescribir sin aviso; versión verificable con rechazo explícito.

**Decisión:** columna `tickets.version`, que aumenta en cada modificación. Las operaciones de asignación, prioridad y estado reciben la versión que conoce el cliente. Si no coincide con la guardada, la API responde 409 sin cambiar datos ni registrar actividad, y la interfaz muestra el aviso "Alguien actualizó este ticket" con la información vigente.

**Justificación:** quien llega segundo sabe que su cambio no se aplicó y decide con datos actuales. No retiene bloqueos mientras el usuario lee el ticket.

**Consecuencias:** la comprobación de versión y el incremento ocurren en la misma transacción que el cambio y su actividad. Se agregan pruebas de modificación con versión vigente y desactualizada. El cuerpo de la respuesta 409 está definido en [API](api.md#conflicto-por-versión-409).

## DEC-012 — Reglas confirmadas en la revisión de la línea base

**Estado:** acordada el 2026-12-01 (E0-02).

**Decisión:**

- Se confirman sin cambios la matriz de permisos, RN-01 a RN-03 y RN-05 a RN-15, la respuesta 404 para recursos fuera del ámbito visible y 403 para operaciones prohibidas sobre recursos visibles, y DEC-003, DEC-005 y DEC-006.
- RN-04 se amplía: solo el administrador puede devolver un ticket de `in_progress` a `open`.
- Solo el administrador asigna; no hay bandeja de autoasignación para agentes.
- El inicio de sesión admite 5 intentos por minuto por combinación de correo e IP (valor predeterminado de Laravel).
- Cobertura mínima del backend para cerrar el MVP (E5): 80 % del código de `app/`, medido con PCOV (`php artisan test --coverage --min=80`). Prioridad a Policies, Actions y Form Requests.

**Consecuencias:** cualquier cambio posterior a estas reglas requiere actualizar requerimientos, modelo de datos y criterios de aceptación antes de programar.

## DEC-013 — Integración continua adelantada al cierre de E2

**Estado:** acordada e implementada el 2026-12-01.

**Contexto:** el roadmap ubicaba GitHub Actions en E6, junto al despliegue. Al cerrar E2 ya existían comandos de prueba estables (57 pruebas en el backend) y el remoto en GitHub. La integración continua no requiere un servidor de despliegue: corre en máquinas temporales de GitHub.

**Alternativas:** mantenerla en E6; adelantarla antes de implementar la API de tickets (E3).

**Decisión:** adelantar E6-01. Un workflow en `.github/workflows/ci.yml` verifica backend y frontend en cada push y Pull Request hacia `develop` y `main`, con las mismas versiones del entorno local y la cobertura mínima de DEC-012.

**Justificación:** cada tarea de E3 y E4 queda verificada en un entorno limpio, los fallos se detectan en minutos y el estado del proyecto es visible en el repositorio.

**Consecuencias:** E6 conserva solo la preparación del despliegue. El repositorio es privado: se dispone de 2 000 minutos mensuales de GitHub Actions y la insignia solo es visible para quien tenga acceso hasta que el repositorio sea público.

## Decisiones aún pendientes

- Aprovisionamiento y recuperación de acceso para cuentas reales (fuera del MVP; vistas propuestas en el lienzo de diseño).
- Proveedor, recursos, dominio, respaldos y procedimiento de despliegue (E6).
- Visibilidad pública del repositorio. La licencia ya está definida: MIT (`LICENSE`).
