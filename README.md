# Ticket Management App

[![CI](https://github.com/kikedb-dev/ticket-management-app/actions/workflows/ci.yml/badge.svg?branch=develop)](https://github.com/kikedb-dev/ticket-management-app/actions/workflows/ci.yml)

Proyecto de aplicación web para centralizar solicitudes internas de soporte, incidencias y su seguimiento. Su objetivo es reunir la descripción del problema, el responsable de atención, los comentarios y el estado de cada solicitud en un solo lugar.

## Estado del proyecto

**Etapa actual: preparación del entorno (E1).** Existen los scaffolds de Laravel en `backend/` y de React en `frontend/`, sin funcionalidades del dominio. El entorno de desarrollo con Docker Compose está operativo.

Esta documentación constituye una línea base para revisión. No acredita funcionalidades implementadas ni un despliegue en producción.

## Alcance planificado

- Autenticación mediante sesiones y autorización con tres roles: usuario, agente y administrador.
- Creación, listado y detalle de tickets.
- Estados abierto, en progreso y resuelto; prioridades baja, media y alta.
- Asignación de responsables y comentarios de seguimiento.
- Búsqueda, filtros y paginación.
- Historial operativo básico de creación, asignación y cambios de estado o prioridad.
- Interfaz en español por defecto, con opción de inglés por usuario; fechas mostradas en hora de Chile (`America/Santiago`).
- Validación, manejo de errores, interfaz responsive y pruebas de flujos críticos.
- Datos sintéticos de demostración mediante seeders.

Dashboard, notificaciones por correo, adjuntos, categorías configurables, auditoría avanzada, métricas, administración avanzada de usuarios y exportación de reportes quedan fuera del MVP.

## Tecnologías previstas

| Área | Selección |
| --- | --- |
| Backend | PHP 8.5, Laravel 13, API REST, Sanctum, Eloquent y MySQL 8.4 |
| Frontend | React 19, TypeScript, Vite 8, React Router, TanStack Query, React Hook Form, Zod y Tailwind CSS 4 |
| Entorno local | Docker Compose, PHP-FPM, Nginx y Node 26 |
| Calidad | Pest, Larastan, Pint, Vitest, oxlint y Prettier |
| Asistencia al desarrollo | Laravel Boost y Context7 |
| Documentación | Markdown y Mermaid |

Las versiones y herramientas están definidas en [DEC-009](docs/decisions.md#dec-009--versiones-y-herramientas-del-entorno) y fijadas en los archivos de bloqueo (`composer.lock` y `package-lock.json`).

Boost es una dependencia de desarrollo del backend. Context7 es una integración de documentación para asistentes, independiente de la ejecución del frontend. Ambos están configurados en `.mcp.json` y verificados (DEC-007).

## Arquitectura general

Un monorepo contendrá una SPA React y un backend Laravel organizado como monolito modular. El frontend consumirá la API mediante HTTP; Laravel controlará autenticación, permisos, reglas de negocio y acceso a MySQL.

La arquitectura propuesta utiliza sesiones y cookies para la SPA propia, con protección CSRF. En desarrollo, Vite reenviará las solicitudes de API y autenticación a Nginx; en producción se prevé servir frontend y API bajo un mismo origen.

## Requisitos previos

Para la futura ejecución local se prevén Git y Docker con Docker Compose. En Windows será necesario disponer de un entorno de contenedores Linux compatible. Las versiones mínimas, recursos y comandos se comprobarán durante la preparación del entorno.

## Instalación y ejecución

El entorno de desarrollo se levanta con Docker Compose (frontend, Nginx, PHP-FPM, MySQL y phpMyAdmin). El procedimiento paso a paso y la minuta de lo ejecutado están en [Despliegue](docs/deployment.md). La aplicación todavía no tiene funcionalidades del dominio.

La siguiente etapa documentará un procedimiento comprobado para configurar variables, construir imágenes, instalar dependencias, generar la clave de Laravel, aplicar migraciones y cargar datos de demostración.

## Pruebas

Existe una suite inicial mínima en `backend/` (Pest) y en `frontend/` (Vitest). Se planifican pruebas de autenticación, autorización por recurso, validación, transiciones, filtros y persistencia, además de un recorrido integral desde el navegador. Cada funcionalidad incorporará sus comprobaciones antes de considerarse terminada. Los comandos previstos y la medición de cobertura se describen en [Pruebas](docs/testing.md).

## Estructura actual

```text
ticket-management-app/
├── backend/          # Scaffold de Laravel 13 (API)
├── frontend/         # Scaffold de React 19 + TypeScript + Vite 8
├── docker/           # Imagen de PHP y configuración de Nginx y MySQL
├── docs/
│   ├── requirements.md
│   ├── architecture.md
│   ├── database.md
│   ├── decisions.md
│   ├── roadmap.md
│   ├── api.md
│   ├── testing.md
│   └── deployment.md
├── .env.example
├── .gitignore
├── compose.yaml
├── AGENTS.md
├── LICENSE
└── README.md
```

Las carpetas de código e infraestructura se crearán cuando tengan contenido. El árbol objetivo se encuentra en [Arquitectura](docs/architecture.md).

## Documentación

- [Requerimientos y criterios de aceptación](docs/requirements.md)
- [Arquitectura y entorno de ejecución](docs/architecture.md)
- [Modelo de datos](docs/database.md)
- [Decisiones técnicas](docs/decisions.md)
- [Roadmap y estado de avance](docs/roadmap.md)
- [Pruebas y cobertura](docs/testing.md)
- [Contrato de la API](docs/api.md)
- [Despliegue, ejecución local y minuta](docs/deployment.md)

El contrato de la API está en [API](docs/api.md); se completa por etapas.

## Licencia

Distribuido bajo la licencia MIT. Ver [LICENSE](LICENSE).
