# Registro de decisiones

Este registro distingue decisiones acordadas, diseño inicial para revisión y asuntos pendientes. Una decisión de diseño no acredita su implementación. Fecha de esta línea base: 2026-11-23.

## DEC-001 — Monorepo y separación frontend/backend

**Estado:** acordada; implementación pendiente.

**Contexto:** se necesita una interfaz web y una API con responsabilidades distinguibles en un único repositorio.

**Alternativas:** repositorios separados; renderizado de servidor con integración de páginas; monorepo con SPA y API.

**Decisión:** un monorepo con Laravel en `backend/`, React/TypeScript/Vite en `frontend/`, infraestructura en `docker/` y documentación en `docs/`.

**Justificación:** facilita coordinar contratos y cambios sin mezclar reglas del servidor con presentación.

**Consecuencias:** deben documentarse dos conjuntos de dependencias, su ejecución conjunta y el manejo de sesiones entre sus entradas HTTP. No se adopta Inertia ni un segundo backend en Node.

## DEC-002 — Tres roles desde el MVP

**Estado:** acordada; implementación pendiente.

**Contexto:** atender tickets y administrar el sistema requieren permisos diferentes.

**Alternativas:** usuario/administrador; usuario/agente/administrador; permisos configurables por cuenta.

**Decisión:** incluir `user`, `agent` y `admin`, con un rol por usuario. La matriz inicial se define en [Requerimientos](requirements.md).

**Justificación:** permite asignar atención sin entregar permisos administrativos. Un sistema dinámico de permisos no es necesario para este alcance.

**Consecuencias:** se necesitan pruebas de visibilidad y operaciones para cada rol. El agente consulta tickets propios y asignados; no hay bandeja global de autoasignación en el MVP.

## DEC-003 — Sanctum, sesiones y Policies

**Estado:** diseño inicial para revisión; configuración pendiente de verificar con versiones instaladas.

**Contexto:** la SPA es un cliente propio y la aplicación debe autorizar cada recurso.

**Alternativas:** tokens personales persistidos por el navegador; sesiones mediante Sanctum; OAuth para clientes de terceros.

**Decisión propuesta:** Sanctum con cookies de sesión y CSRF, sesiones en MySQL y Policies de Laravel. No almacenar tokens de acceso en `localStorage`.

**Justificación:** se utiliza la autenticación mantenida por Laravel y no existe un requisito de clientes externos.

**Consecuencias:** validar cookies y proxy desde navegador; configurar orígenes y credenciales explícitamente si cambia la topología. Los listados requieren ámbito de visibilidad además de Policies.

**Referencia:** [Autenticación de SPA con Sanctum](https://laravel.com/docs/sanctum#spa-authentication).

## DEC-004 — Docker de desarrollo con cuatro servicios

**Estado:** diseño inicial para revisión; implementación pendiente.

**Contexto:** el entorno debe ser reproducible con MySQL, PHP y recarga del frontend.

**Alternativas:** herramientas instaladas solo en el host; servidor de desarrollo PHP; PHP-FPM con Nginx y contenedores separados.

**Decisión propuesta:** Vite, Nginx, PHP-FPM y MySQL mediante Compose; MySQL con volumen persistente y sin puerto publicado por defecto.

**Justificación:** separa procesos y proporciona una entrada HTTP para PHP-FPM. El proxy de Vite simplifica la comunicación del navegador durante desarrollo.

**Consecuencias:** comprobar montajes y recarga en Windows, health checks y ejecución de herramientas PHP dentro del contenedor. La configuración local no será la configuración de producción.

## DEC-005 — Organización por funcionalidades y abstracciones acotadas

**Estado:** diseño inicial para revisión; implementación pendiente.

**Contexto:** se necesita que el código permanezca localizable a medida que crezcan autenticación y tickets.

**Alternativas:** frontend organizado solo por tipos de archivo; organización por funcionalidades; múltiples paquetes internos. Backend con repositorios genéricos o uso directo de Eloquent.

**Decisión propuesta:** `features/auth` y `features/tickets` en React; Form Requests, Policies, Resources y Eloquent en Laravel, con Actions cuando la operación lo requiera.

**Justificación:** mantiene juntos los cambios relacionados y evita capas sin una necesidad concreta.

**Consecuencias:** compartir código cuando exista reutilización real y evitar componentes o servicios que acumulen toda la aplicación.

## DEC-006 — Historial operativo mínimo

**Estado:** diseño inicial para revisión; implementación pendiente.

**Contexto:** el administrador necesita consultar cambios sin incorporar auditoría avanzada al MVP.

**Alternativas:** solo fechas en tickets; eventos operativos mínimos; auditoría genérica de todas las entidades.

**Decisión propuesta:** `ticket_activities` registra creación, asignación, prioridad y estado, con actor y fecha. Las modificaciones y su actividad serán transaccionales.

**Justificación:** cubre seguimiento básico sin almacenar copias completas ni añadir una plataforma de auditoría.

**Consecuencias:** las pruebas comprobarán consistencia de eventos; no habrá edición de actividades, auditoría de todas las lecturas ni métricas de atención en esta versión.

## DEC-007 — Laravel Boost y Context7

**Estado:** incorporación acordada; instalación y verificación pendientes.

**Contexto:** el desarrollo asistido requiere documentación ajustada a las dependencias utilizadas y herramientas para comprender el entorno.

**Alternativas:** consultas manuales a documentación; solo instrucciones estáticas; integraciones especializadas.

**Decisión:** instalar Laravel Boost como dependencia de desarrollo del backend y configurar Context7 para documentación del frontend y sus bibliotecas.

**Justificación:** Boost aporta contexto del ecosistema Laravel; Context7 complementa consultas de React, TypeScript y otras bibliotecas. No reemplazan pruebas ni revisión de cambios.

**Consecuencias:** revisar archivos generados por Boost, preservar las reglas del repositorio, ejecutar PHP dentro del contenedor y mantener claves/configuración personal fuera de Git. Context7 no se agrega como dependencia de ejecución de React ni obliga a un servicio adicional de Compose. Las versiones y el método de conexión se concretarán al preparar el entorno.

**Referencias:** [Laravel Boost](https://laravel.com/docs/boost), [Context7](https://github.com/upstash/context7).

## DEC-008 — Alcance controlado y avance verificable

**Estado:** acordada.

**Contexto:** el proyecto debe avanzar por tareas revisables sin ampliar el MVP de forma implícita.

**Alternativas:** generar toda la solución de una vez; construir por entregables con aceptación explícita.

**Decisión:** documentar primero, luego entorno, autenticación y recorrido funcional completo. El responsable del proyecto realiza todos los commits.

**Justificación:** permite comprobar permisos, comportamiento e instalación antes de ampliar funciones.

**Consecuencias:** cada tarea requiere alcance, aceptación, propuesta técnica y aprobación antes de implementación. No hay commits, pushes o publicaciones como efecto automático del trabajo.

## Decisiones aún pendientes

- Versiones compatibles de PHP, Laravel, MySQL, Node y paquetes frontend; imágenes y archivos de bloqueo.
- Herramientas de pruebas, lint y formato, priorizando las convenciones de los scaffolds elegidos.
- Contrato exacto de endpoints, JSON y respuesta de concurrencia.
- Mecanismo concreto para impedir actualizaciones concurrentes incompatibles.
- Aprovisionamiento y recuperación de acceso para cuentas reales.
- Proveedor, recursos, dominio, respaldos y procedimiento de despliegue.

Los límites de longitud, transiciones, filtros y reglas detalladas de [Requerimientos](requirements.md) conforman la propuesta inicial para revisión. Cualquier ajuste debe reflejarse también en el modelo y los criterios de aceptación antes de programar.
