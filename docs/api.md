# Contrato de la API

Estado: contrato completo del MVP definido en E2-04 (2026-12-01). Los endpoints de sesión e idioma están verificados; los de tickets están propuestos y se implementan en E3. Cada endpoint indica si está **propuesto**, **implementado** o **verificado**; al implementar uno, este documento se actualiza junto con el código.

## Convenciones

- La SPA llama con rutas relativas a través del proxy de Vite (`http://127.0.0.1:5173`). En desarrollo, Nginx (`http://127.0.0.1:8080`) responde las mismas rutas.
- Todas las solicitudes envían `Accept: application/json`.
- La autenticación usa la sesión de Laravel con cookies (Sanctum, DEC-003). No hay tokens en el navegador.
- Las solicitudes que modifican datos (`POST`, `PUT`, `PATCH`, `DELETE`) envían el encabezado `X-XSRF-TOKEN` con el valor de la cookie `XSRF-TOKEN`. axios lo hace automáticamente.
- Las respuestas exitosas con recursos usan la envoltura `{"data": ...}`.
- Las fechas se entregan en ISO 8601 con desfase y se muestran en `America/Santiago` (RN-13).
- La API de negocio usa el prefijo `/api/v1`. Las rutas de sesión (`/login`, `/logout`) y la cookie CSRF (`/sanctum/csrf-cookie`) están fuera de ese prefijo.

## Flujo de sesión de la SPA

1. `GET /sanctum/csrf-cookie` para obtener la cookie `XSRF-TOKEN`.
2. `POST /login` con correo y contraseña.
3. `GET /api/v1/me` para conocer la cuenta y su rol al cargar la aplicación.
4. `POST /logout` para cerrar la sesión.

## Autorización sobre tickets · Implementada (E2-03)

Cada solicitud sobre tickets pasa por dos controles:

1. **Ámbito de visibilidad** (`Ticket::visibleTo`): el administrador ve todos los tickets; el agente, los que solicitó y los que tiene asignados; el solicitante, solo los suyos. Se aplica a los listados antes de contar y paginar, y a las rutas `/tickets/{ticket}`: un ticket fuera del ámbito responde **404**, igual que uno inexistente.
2. **Permisos por acción** (`TicketPolicy`): sobre un ticket visible, una acción no permitida para el rol responde **403**.

| Acción | Solicitante | Agente | Administrador |
| --- | --- | --- | --- |
| Ver el detalle | Propio | Propio o asignado | Todos |
| Crear | Sí | Sí | Sí |
| Comentar (ticket no resuelto) | Propio | Propio o asignado | Todos |
| Asignar o quitar responsable | No | No | Sí |
| Cambiar prioridad | No | No | Sí |
| Avanzar estado | No | Si es el responsable | Sí |
| Devolver de en progreso a abierto | No | No | Sí |
| Reabrir un ticket resuelto | No | No | Sí |
| Ver el historial | No | No | Sí |
| Editar o eliminar | No | No | No |

Las reglas de estado (por ejemplo, no resolver un ticket abierto o no reasignar uno resuelto) se validan en cada operación y responden **422**. Las versiones desactualizadas responden **409** (DEC-011).

## Endpoints de sesión

### `GET /sanctum/csrf-cookie` · Verificado

Entrega la cookie `XSRF-TOKEN` y la cookie de sesión. Responde `204` sin cuerpo.

### `POST /login` · Verificado

Inicia sesión y regenera el identificador de sesión.

Solicitud:

```json
{ "email": "admin@demo.test", "password": "********" }
```

El correo se compara sin espacios y en minúsculas.

| Respuesta | Caso |
| --- | --- |
| `200` | Credenciales válidas. Cuerpo: el usuario actual (ver `/api/v1/me`) |
| `422` | Datos faltantes o credenciales inválidas. El mensaje es el mismo exista o no el correo |
| `429` | Más de 5 intentos fallidos por minuto para el mismo correo e IP (DEC-012). Incluye `Retry-After` en segundos |
| `419` | Falta el token CSRF o expiró |

Ejemplo de `422`:

```json
{
  "message": "Estas credenciales no coinciden con nuestros registros.",
  "errors": { "email": ["Estas credenciales no coinciden con nuestros registros."] }
}
```

### `POST /logout` · Verificado

Cierra la sesión, la invalida en el servidor y renueva el token CSRF.

| Respuesta | Caso |
| --- | --- |
| `204` | Sesión cerrada |
| `401` | No había sesión |
| `419` | Falta el token CSRF |

### `GET /api/v1/me` · Verificado

Devuelve la cuenta con la sesión iniciada.

```json
{
  "data": {
    "id": 1,
    "name": "Carla Méndez",
    "email": "admin@demo.test",
    "role": "admin",
    "locale": "es"
  }
}
```

`role` es `user`, `agent` o `admin`; `locale` es `es` o `en`. Nunca se devuelven contraseñas, tokens ni fechas internas.

| Respuesta | Caso |
| --- | --- |
| `200` | Sesión iniciada |
| `401` | Sin sesión |

### `PATCH /api/v1/me/locale` · Verificado

Cambia el idioma de trabajo de la propia cuenta (RF-16). Se aplica desde la solicitud siguiente y se mantiene entre sesiones.

Solicitud:

```json
{ "locale": "en" }
```

| Respuesta | Caso |
| --- | --- |
| `200` | Idioma guardado. Cuerpo: el usuario actual con el nuevo `locale` |
| `401` | Sin sesión |
| `419` | Falta el token CSRF |
| `422` | `locale` ausente o distinto de `es` o `en` |

Solo se modifica `locale`; cualquier otro campo enviado se ignora.

## Endpoints de tickets

Contrato definido en E2-04 (2026-12-01) antes de implementar. Todos requieren sesión (`401` sin ella) y aplican el ámbito visible: un ticket fuera de él responde `404`. Las solicitudes que modifican datos requieren el token CSRF (`419` sin él).

| Método y ruta | Uso | Permiso | Estado | Tarjeta |
| --- | --- | --- | --- | --- |
| `GET /api/v1/tickets` | Listar con búsqueda, filtros y paginación | Todas las cuentas, dentro de su ámbito | Verificado | E3-01 |
| `POST /api/v1/tickets` | Crear | Todas las cuentas | Verificado | E3-01 |
| `GET /api/v1/tickets/{ticket}` | Detalle | `view` | Verificado | E3-01 |
| `PUT /api/v1/tickets/{ticket}/assignee` | Asignar, reasignar o quitar responsable | `assign` | Verificado | E3-02 |
| `PUT /api/v1/tickets/{ticket}/status` | Cambiar estado | `changeStatus` y la habilidad de la transición | Verificado | E3-03 |
| `PUT /api/v1/tickets/{ticket}/priority` | Cambiar prioridad | `changePriority` | Verificado | E3-04 |
| `GET /api/v1/tickets/{ticket}/comments` | Listar comentarios | `view` | Verificado | E3-05 |
| `POST /api/v1/tickets/{ticket}/comments` | Comentar | `comment` | Verificado | E3-05 |
| `GET /api/v1/tickets/{ticket}/activities` | Historial | `viewHistory` | Verificado | E3-06 |
| `GET /api/v1/assignees` | Cuentas que pueden ser responsables | Solo administradores | Verificado | E3-02 |

### Representación de un ticket

Resumen, usado en el listado:

```json
{
  "id": 128,
  "title": "No puedo acceder a la VPN desde casa",
  "status": "in_progress",
  "priority": "high",
  "requester": { "id": 4, "name": "Diego Fuentes" },
  "assignee": { "id": 2, "name": "Marta Soto" },
  "created_at": "2026-11-26T12:15:00+00:00"
}
```

Detalle: el resumen más `description`, `updated_at`, `resolved_at`, `version` y `can`:

```json
{
  "data": {
    "id": 128,
    "title": "No puedo acceder a la VPN desde casa",
    "description": "Desde ayer la conexión a la VPN falla al validar el usuario...",
    "status": "in_progress",
    "priority": "high",
    "requester": { "id": 4, "name": "Diego Fuentes" },
    "assignee": { "id": 2, "name": "Marta Soto" },
    "created_at": "2026-11-26T12:15:00+00:00",
    "updated_at": "2026-11-26T13:15:00+00:00",
    "resolved_at": null,
    "version": 4,
    "can": {
      "comment": true,
      "assign": false,
      "change_priority": false,
      "change_status_to": ["resolved"],
      "view_history": false
    }
  }
}
```

- `status` es `open`, `in_progress` o `resolved`; `priority` es `low`, `medium` o `high`. La interfaz traduce las etiquetas (DEC-010).
- `requester` y `assignee` incluyen solo `id` y `name`: no se exponen correos de otras cuentas. `assignee` es `null` sin responsable.
- `version` se envía de vuelta al modificar el ticket (DEC-011).
- `can` indica las acciones disponibles para la cuenta actual, según la Policy y el estado del ticket, para que la interfaz muestre solo los controles que corresponden. No reemplaza la verificación del servidor. `change_status_to` lista los estados a los que la cuenta puede llevar el ticket ahora.

### `GET /api/v1/tickets` · Verificado

Lista los tickets visibles, ordenados por creación descendente e ID descendente (RN-14). El orden no es configurable en el MVP.

| Parámetro | Valores | Efecto |
| --- | --- | --- |
| `q` | Texto, hasta 150 caracteres | Si es un número, coincide con el ID exacto o con el texto; si no, busca en título y descripción (RF-10). Los comodines `%` y `_` se tratan como texto |
| `status` | `open`, `in_progress`, `resolved`, separados por comas | Filtra por uno o varios estados. Ejemplo: `status=open,in_progress` para "no resueltos" |
| `priority` | `low`, `medium`, `high`, separados por comas | Filtra por prioridad |
| `assignee` | ID de una cuenta, o `none` | Filtra por responsable o por tickets sin asignar |
| `view` | `mine`, `assigned` | `mine`: solo los que solicitó la cuenta. `assigned`: solo los asignados a la cuenta. Sin valor: todo el ámbito visible |
| `page` | Entero desde 1 | Página |
| `per_page` | 1 a 100; por defecto 20 | Tamaño de página (RN-14) |

Los filtros se combinan entre sí y siempre se aplican dentro del ámbito visible, antes de contar y paginar.

Respuesta `200`:

```json
{
  "data": [ { "id": 128, "title": "...", "status": "in_progress", "priority": "high", "requester": { "id": 4, "name": "Diego Fuentes" }, "assignee": { "id": 2, "name": "Marta Soto" }, "created_at": "2026-11-26T12:15:00+00:00" } ],
  "links": { "first": "...", "last": "...", "prev": null, "next": "..." },
  "meta": { "current_page": 1, "last_page": 7, "per_page": 20, "total": 128 }
}
```

| Respuesta | Caso |
| --- | --- |
| `200` | Listado, posiblemente vacío |
| `422` | Valor de filtro no permitido o `per_page` fuera de rango |

### `POST /api/v1/tickets` · Verificado

```json
{ "title": "No puedo acceder a la VPN desde casa", "description": "Desde ayer la conexión a la VPN falla..." }
```

- `title`: obligatorio, de 5 a 150 caracteres; `description`: obligatoria, de 10 a 10 000 (RN-09). No se aceptan textos compuestos solo por espacios.
- El servidor fija solicitante (cuenta actual), estado `open`, prioridad `medium`, responsable nulo y versión 1 (RN-01, RN-02). Cualquier otro campo enviado se ignora.
- Registra la actividad `created` en la misma transacción (RN-10).

| Respuesta | Caso |
| --- | --- |
| `201` | Creado. Cuerpo: el detalle del ticket |
| `422` | Validación |

### `GET /api/v1/tickets/{ticket}` · Verificado

| Respuesta | Caso |
| --- | --- |
| `200` | Detalle del ticket |
| `404` | Inexistente o fuera del ámbito visible |

### `PUT /api/v1/tickets/{ticket}/assignee` · Verificado

```json
{ "assignee_id": 2, "version": 4 }
```

- `assignee_id`: ID de una cuenta agente o administradora (RN-03), o `null` para quitar el responsable.
- No se modifica la asignación de un ticket resuelto; solo se quita el responsable de un ticket abierto (RN-06).
- Registra `assignee_changed` si el valor cambia; enviar el mismo responsable no genera actividad (RN-10).

| Respuesta | Caso |
| --- | --- |
| `200` | Detalle actualizado, con `version` incrementada si hubo cambio |
| `403` | La cuenta no es administradora |
| `404` | Ticket fuera del ámbito |
| `409` | Versión desactualizada |
| `422` | Cuenta inexistente o solicitante, ticket resuelto, o quitar responsable de un ticket en progreso |

### `PUT /api/v1/tickets/{ticket}/status` · Verificado

```json
{ "status": "resolved", "version": 5 }
```

- `status`: `open`, `in_progress` o `resolved`. `version`: obligatoria (DEC-011).
- La ruta admite solo al agente responsable y a los administradores (`changeStatus`). La transición concreta se autoriza con la habilidad que indica la tabla (`advanceStatus`, `returnToOpen` o `reopen`), evaluada sobre el estado vigente del ticket.

| Transición | Quién | Regla |
| --- | --- | --- |
| `open → in_progress` | Agente responsable o administrador | Requiere responsable (RN-04) |
| `in_progress → resolved` | Agente responsable o administrador | Fija `resolved_at` (RN-07) |
| `in_progress → open` | Administrador | Conserva el responsable (RN-04) |
| `resolved → open` | Administrador | Conserva el responsable y limpia `resolved_at` (RN-05) |

Cualquier otra combinación, como `open → resolved`, responde `422` sin cambiar datos. Enviar el estado actual responde `200` sin cambios ni actividad (RN-10). Registra `status_changed` con los estados anterior y nuevo (`{"from": "open", "to": "in_progress"}`).

Orden de verificación: sesión, ámbito visible y `changeStatus`; formato; versión (`409`); estado actual (sin cambios); existencia de la transición (`422`); permiso de la transición (`403`); responsable requerido (`422`).

| Respuesta | Caso |
| --- | --- |
| `200` | Detalle actualizado |
| `403` | La cuenta no es el agente responsable ni administradora, o no puede realizar esa transición (por ejemplo, un agente que intenta reabrir) |
| `404` | Ticket fuera del ámbito |
| `409` | Versión desactualizada |
| `422` | Transición no permitida o ticket sin responsable |

### `PUT /api/v1/tickets/{ticket}/priority` · Verificado

```json
{ "priority": "high", "version": 4 }
```

- `priority`: `low`, `medium` o `high`. `version`: obligatoria (DEC-011).
- Se puede cambiar en cualquier estado, incluso en un ticket resuelto. No modifica estado, responsable ni `resolved_at`.
- Registra `priority_changed` con la prioridad anterior y la nueva si el valor cambia. Enviar la prioridad actual responde `200` sin cambios ni actividad (RF-07, RN-10).

| Respuesta | Caso |
| --- | --- |
| `200` | Detalle actualizado |
| `403` | La cuenta no es administradora |
| `404` | Ticket fuera del ámbito |
| `409` | Versión desactualizada |
| `422` | Prioridad no permitida o versión ausente |

### `GET /api/v1/tickets/{ticket}/comments` · Verificado

Comentarios en orden cronológico ascendente (creación e ID), paginados con `page` y `per_page` (20 por defecto, máximo 100). Cualquier cuenta que ve el ticket puede leerlos, también si está resuelto. El autor incluye `role` para distinguir las respuestas del equipo de soporte; no se exponen correos.

```json
{
  "data": [
    {
      "id": 31,
      "body": "Hola, Diego. ¿Qué versión del cliente VPN tienes instalada?",
      "author": { "id": 2, "name": "Marta Soto", "role": "agent" },
      "created_at": "2026-11-26T12:40:00+00:00"
    }
  ],
  "links": { "...": "..." },
  "meta": { "...": "..." }
}
```

### `POST /api/v1/tickets/{ticket}/comments` · Verificado

```json
{ "body": "Aparece la versión 4.2." }
```

- `body`: obligatorio, de 1 a 5 000 caracteres, texto plano; no solo espacios (RN-08, RN-09). Se recortan los espacios de los extremos y se conservan los saltos de línea internos.
- El autor es la cuenta actual y el ticket, el de la ruta; `author_id` o `ticket_id` enviados se ignoran.
- El texto se guarda y se devuelve tal cual, sin limpiar ni interpretar HTML. La interfaz lo muestra como texto plano.
- No modifica la versión del ticket ni genera actividad (DEC-006).
- Respuesta `201`: el comentario, con la misma forma que en el listado.

| Respuesta | Caso |
| --- | --- |
| `201` | Comentario creado |
| `403` | Ticket resuelto (también para administradores), o la cuenta no puede comentar |
| `404` | Ticket fuera del ámbito |
| `422` | Validación |

### `GET /api/v1/tickets/{ticket}/activities` · Verificado

Historial en orden cronológico descendente, con desempate por ID descendente (RF-14). Solo administradores (`403` para el resto). Paginado con `page` y `per_page` (20 por defecto, máximo 100), con `links` y `meta` como el listado de tickets.

```json
{
  "data": [
    {
      "id": 77,
      "event": "assignee_changed",
      "actor": { "id": 1, "name": "Carla Méndez" },
      "changes": { "from": null, "to": { "id": 2, "name": "Marta Soto" } },
      "created_at": "2026-11-26T12:23:00+00:00"
    },
    {
      "id": 76,
      "event": "priority_changed",
      "actor": { "id": 1, "name": "Carla Méndez" },
      "changes": { "from": "medium", "to": "high" },
      "created_at": "2026-11-26T12:22:00+00:00"
    }
  ],
  "links": { "...": "..." },
  "meta": { "...": "..." }
}
```

- `event`: `created`, `assignee_changed`, `status_changed` o `priority_changed`.
- `changes` es `null` para `created`. En los demás eventos tiene siempre las claves `from` y `to`, en ese orden: estados o prioridades como texto, y responsables como `{ "id", "name" }` o `null` sin responsable.
- Los nombres son los actuales de cada cuenta; en la base el evento guarda solo los IDs (DEC-006).

| Respuesta | Caso |
| --- | --- |
| `200` | Historial, posiblemente vacío |
| `403` | La cuenta no es administradora |
| `404` | Ticket fuera del ámbito |
| `422` | Paginación fuera de rango |

### `GET /api/v1/assignees` · Verificado

Cuentas que pueden ser responsables (agentes y administradores), para el selector de asignación y el filtro por responsable del administrador. Ordenadas por nombre.

```json
{ "data": [ { "id": 1, "name": "Carla Méndez", "role": "admin" }, { "id": 2, "name": "Marta Soto", "role": "agent" } ] }
```

| Respuesta | Caso |
| --- | --- |
| `200` | Listado |
| `403` | La cuenta no es administradora |

## Conflicto por versión (`409`)

Asignación, prioridad y estado reciben la `version` que conoce la interfaz (DEC-011). Si otra persona modificó el ticket antes, la operación no se aplica, no registra actividad y responde:

```json
{
  "message": "Alguien actualizó este ticket mientras lo editabas. Revisa la información vigente y vuelve a intentarlo.",
  "current_version": 6
}
```

La interfaz vuelve a pedir el detalle y muestra los datos vigentes. Si falta `version` o no es un entero, la respuesta es `422`.

## Formato de errores

| Código | Significado | Cuerpo |
| --- | --- | --- |
| `401` | Sin sesión | `{"message": "..."}` |
| `403` | Operación prohibida sobre un recurso visible | `{"message": "..."}` |
| `404` | Recurso inexistente o fuera del ámbito visible | `{"message": "..."}` |
| `409` | Versión del ticket desactualizada (DEC-011) | `{"message": "...", "current_version": 6}` |
| `419` | Token CSRF ausente o expirado | `{"message": "..."}` |
| `422` | Validación | `{"message": "...", "errors": {"campo": ["..."]}}` |
| `429` | Demasiados intentos | `{"message": "..."}` y encabezado `Retry-After` |
| `500` | Error inesperado | `{"message": "..."}` sin detalles internos |

### Idioma de los mensajes

Los mensajes (`message` y `errors`) llegan en el idioma de la cuenta con sesión iniciada; sin sesión, en español (RN-15, DEC-010). Los mensajes de `401`, `403`, `404` y `419` son propios de la aplicación (`backend/lang/*/errors.php`) y no incluyen detalles internos:

| Código | Español | Inglés |
| --- | --- | --- |
| `401` | Debes iniciar sesión para continuar. | You must sign in to continue. |
| `403` | No tienes permiso para realizar esta acción. | You do not have permission to perform this action. |
| `404` | No encontramos lo que buscas o no tienes acceso. | We could not find what you are looking for, or you do not have access. |
| `419` | Tu sesión expiró. Vuelve a iniciar sesión. | Your session has expired. Please sign in again. |

El `404` es idéntico para un ticket inexistente y uno fuera del ámbito visible, de modo que la respuesta no revela qué tickets existen.

Con `APP_DEBUG=true` (solo desarrollo), Laravel agrega a otros errores el nombre de la excepción y la traza. En producción `APP_DEBUG` debe ser `false`; la interfaz solo debe leer `message` y `errors`.
