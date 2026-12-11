# Roadmap

Estado actualizado: 2026-12-03. El calendario de cuatro semanas es orientativo; no constituye una fecha de entrega ni una estimación cerrada.

## Estado real

| Entregable | Estado |
| --- | --- |
| Línea base documental | Revisada y aprobada el 2026-12-01 |
| Inicialización de Git y primer commit | Realizados por el responsable del proyecto; remoto `origin` en GitHub; desarrollo en la rama `develop` |
| Versiones y herramientas locales | Definidas en DEC-009 |
| Laravel | API REST completa en `backend/` (E2 y E3) con Sanctum, Pest, Larastan y Pint; conectada a MySQL |
| React | Recorrido completo de E4 (E4-01 a E4-08): navegación y sesión, inicio y cierre de sesión, listado por rol, creación, detalle, comentarios, controles de atención y selector de idioma. En E5: búsqueda y filtros, historial, responsive, accesibilidad, recorrido integral con Playwright y [matriz de evidencia](evidence.md) (E5-01 a E5-05c) |
| Laravel Boost y Context7 | Instalados y verificados por línea de comandos y desde Claude Code (E1-05) |
| Docker Compose | Cinco servicios verificados el 2026-12-01 (incluye phpMyAdmin), también desde un clon limpio (E1-06). Dependencias PHP en el volumen `backend-vendor` |
| Funcionalidades y pruebas | Esquema, factories y seeder (E2-01); sesión con Sanctum (E2-02); idioma por cuenta en el backend (E2-05); visibilidad y permisos sobre tickets (E2-03); contrato completo de la API (E2-04); crear, listar y ver tickets con búsqueda y filtros (E3-01); asignación con control de versión (E3-02); cambios de estado con transiciones y permisos por transición (E3-03); cambio de prioridad (E3-04); comentarios (E3-05); historial y pruebas de atomicidad (E3-06). API de E3 completa; interfaz React pendiente (E4) |
| CI | GitHub Actions configurado el 2026-12-01 (adelantado desde E6, DEC-013) |
| Producción | No configurada |

## Semana 1 — Definición y entorno

### E0. Línea base documental — prioridad alta

**Dependencia:** aprobación para crear documentación, recibida.

**Entregables:** README, AGENTS, requerimientos, arquitectura, modelo de datos, decisiones y roadmap.

**Criterios de finalización:** roles y alcance explícitos; transiciones y permisos coherentes; modelo suficiente para los requisitos; documentación distingue planificación de implementación. Cierre sujeto a revisión del responsable del proyecto.

### E1. Bases y ejecución local — prioridad alta

**Dependencias:** revisión de E0 y aprobación de la tarea con archivos y versiones concretas.

**Entregables:** scaffolds Laravel y React/TypeScript, Dockerfiles, Compose, ejemplos de entorno, exclusiones de Git/Docker y `docs/deployment.md`. Instalación y conexión de Laravel Boost y Context7.

**Orden previsto:** verificar versiones; definir archivos y comandos; crear bases; preparar contenedores y dependencias; conectar herramientas; probar arranque y documentar el resultado.

**Criterios de finalización:** Laravel responde por HTTP, conecta a MySQL, React carga con recarga en desarrollo y alcanza el backend; el volumen conserva datos tras recrear contenedores; Boost responde desde el contexto Laravel y Context7 resuelve una consulta documental de React. Las instrucciones funcionan desde una instalación limpia en el entorno disponible.

## Semana 2 — API y recorrido de negocio

### E2. Autenticación y autorización — prioridad alta

**Dependencia:** E1 verificado y aprobación de la tarea.

**Entregables:** esquema inicial, sesiones con Sanctum, login/logout, usuario actual, roles, preferencia de idioma (`locale`) y middleware de idioma, ámbito de visibilidad, Policies, factories y seeders. Inicio de `docs/api.md` con contrato y estado de endpoints.

**Criterios de finalización:** sesión probada desde navegador, CSRF operativo, login limitado frente a intentos repetidos y pruebas de 401/403/404 con cuentas y recursos distintos. Seeders generan únicamente datos sintéticos mediante ejecución explícita.

### E3. Primer recorrido de tickets — prioridad alta

**Dependencia:** E2 y aprobación por tareas pequeñas.

**Entregables:** crear, listar y consultar; asignar, comentar y transicionar; prioridad e historial básico. Validaciones y respuestas de error documentadas.

**Criterios de finalización:** API completa el recorrido abierto → en progreso → resuelto; permite reapertura administrativa; rechaza transiciones, asignaciones y comentarios no autorizados. Pruebas de reglas y atomicidad de actividad. El control de concurrencia tiene estrategia y verificación concretas.

**Estado:** completada el 2026-12-01. Los criterios se verifican con pruebas automatizadas; el detalle por tarea está en `docs/deployment.md`.

## Semana 3 — Interfaz e integración

### E4. Recorrido desde React — prioridad alta

**Dependencias:** contrato de E2/E3 disponible y aprobación de cada funcionalidad.

**Entregables:** navegación, sesión frontend, textos en español e inglés con selector de idioma, formulario de creación, listado, detalle, comentarios y controles de atención según permisos.

**Criterios de finalización:** cada rol completa sus acciones desde el navegador; formularios muestran errores del servidor; se distinguen carga, vacío, fallos y sesión expirada; las rutas responden correctamente a navegación y recarga. Los controles visuales reflejan permisos sin reemplazar verificaciones del backend.

**Tareas.** Cada una se propone, se aprueba y se entrega en su propio commit. El 2026-12-02 la tarea de detalle, comentarios y controles se dividió en E4-05, E4-06 y E4-07 para revisarlas por separado; el selector de idioma pasó de E4-06 a E4-08.

| Tarea | Contenido | Requisitos | Estado |
| --- | --- | --- | --- |
| E4-01 | Base del frontend: navegación, cliente HTTP, sesión, errores y traducciones | RF-12 | Hecha |
| E4-02 | Inicio y cierre de sesión | RF-01, RF-11 | Hecha |
| E4-03 | Listado de tickets con vistas por rol y paginación | RF-04 | Hecha |
| E4-04 | Crear tickets | RF-03, RF-11, RN-09 | Hecha |
| E4-05 | Detalle del ticket (solo lectura) | RF-05 | Hecha |
| E4-06 | Comentarios en el detalle | RF-09, RN-08, RN-09 | Hecha |
| E4-07 | Controles de atención: estado, prioridad, responsable y conflicto 409 | RF-06 a RF-08, DEC-011 | Hecha |
| E4-08 | Selector de idioma y preferencia de la cuenta | RF-16 | Hecha |

## Semana 4 — Completar y verificar el MVP

### E5. Consulta, calidad y documentación — prioridad alta

**Dependencias:** recorrido integral de E4.

**Entregables:** búsqueda y filtros combinados, paginación, historial administrativo, ajustes responsive y accesibilidad básica; pruebas críticas y documentación de instalación actualizada.

**Criterios de finalización:** RF-01 a RF-16 tienen evidencia de implementación y comprobación; un usuario ajeno no accede mediante listados, búsqueda o ID directo; móvil y escritorio permiten las acciones principales; se ejecuta un recorrido integral y se prueba instalación desde cero. No quedan errores conocidos que impidan el recorrido principal.

**Tareas.** Cada una se propone, se aprueba y se entrega en su propio commit. El 2026-12-03 la tarea de responsive y accesibilidad se dividió en E5-03 y E5-04 para revisarlas por separado; el recorrido integral pasó de E5-04 a E5-05 y la documentación final de E5-05 a E5-06. El mismo día E5-05 se dividió en E5-05a (entorno aislado y recorrido automatizado con Playwright) y E5-05b (matriz de evidencia), para revisar la infraestructura por separado. E5-05c se agregó al cerrar la matriz, para resolver los huecos de bajo costo que encontró. El 2026-12-11 E5-06 se dividió en E5-06a (instalación desde cero) y E5-06b (documentación final), para revisar la verificación por separado. El orden deja para el final la verificación y la documentación, que se hacen sobre el producto terminado.

| Tarea | Contenido | Requisitos | Estado |
| --- | --- | --- | --- |
| E5-01 | Búsqueda y filtros en el listado (la API los ofrece desde E3-01) | RF-10 | Hecha |
| E5-02 | Historial del ticket para administradores | RF-14 | Hecha |
| E5-03 | Responsive: listado en tarjetas, menú móvil y detalle en una columna | RF-15 | Hecha |
| E5-04 | Accesibilidad básica y rendimiento: foco, teclado, títulos de pestaña y JavaScript por pantalla | RNF-06 | Hecha |
| E5-05a | Recorrido integral automatizado con los tres roles, en escritorio y celular, sobre un entorno aislado | RNF-04 | Hecha |
| E5-05b | Matriz de evidencia de RF-01 a RF-16: implementación y comprobación de cada requisito | RNF-04 | Hecha |
| E5-05c | Cerrar los huecos de la matriz: `DemoSeeder` bloqueado en producción, 419 sin token CSRF probado y redacción de RF-16 | RF-13 · RF-16 · RNF-01 | Hecha |
| E5-06a | Instalación desde cero con la interfaz completa, desde un clon limpio, y correcciones del procedimiento | RNF-03 | Hecha |
| E5-06b | Documentación final: README y revisión de la documentación técnica | — | Pendiente |

### E6. Automatización y preparación de despliegue — prioridad posterior al recorrido

**Dependencias:** decisión sobre destino y aprobación de la tarea. La CI (E6-01) se adelantó al cierre de E2 (DEC-013).

**Entregables previstos:** documentación de diferencias entre desarrollo y producción. Configuración de producción solo cuando se apruebe su alcance concreto.

**Criterios de finalización:** el pipeline ejecuta comandos reproducibles y reporta fallos; el procedimiento de despliegue define secretos, HTTPS, migraciones y respaldos. Un despliegue o publicación requiere autorización separada y no se considera realizado por disponer de una guía.

Si el calendario requiere ajustes, se conserva el flujo funcional y se reprograma E6 antes de ampliar el alcance. No se omiten requisitos críticos del MVP para cumplir cuatro semanas.

## Método por tarea

1. Seleccionar requerimientos y definir criterios de aceptación.
2. Presentar enfoque, archivos y comprobaciones previstas.
3. Esperar aprobación explícita de implementación.
4. Implementar solo el alcance acordado.
5. Ejecutar comprobaciones disponibles y documentar resultados reales.
6. Actualizar los documentos afectados y preparar revisión del diff.
7. Proponer un mensaje de commit. El responsable revisa y realiza el commit.

## Fuera del MVP

Dashboard, correo, adjuntos, categorías configurables, auditoría avanzada, métricas de atención, administración avanzada de usuarios y exportación de reportes requieren priorización y aprobación posteriores. No forman parte de los entregables anteriores.
