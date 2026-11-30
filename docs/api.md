# Contrato de la API

Estado: en construcción. Este documento se inició en E2-02 con los endpoints de sesión; E2-04 lo completa con los endpoints de tickets antes de implementarlos. Cada endpoint indica si está **propuesto**, **implementado** o **verificado**.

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

## Formato de errores

| Código | Significado | Cuerpo |
| --- | --- | --- |
| `401` | Sin sesión | `{"message": "..."}` |
| `403` | Operación prohibida sobre un recurso visible | `{"message": "..."}` |
| `404` | Recurso inexistente o fuera del ámbito visible | `{"message": "..."}` |
| `409` | Versión del ticket desactualizada (DEC-011) | Se define en E2-04 |
| `419` | Token CSRF ausente o expirado | `{"message": "..."}` |
| `422` | Validación | `{"message": "...", "errors": {"campo": ["..."]}}` |
| `429` | Demasiados intentos | `{"message": "..."}` y encabezado `Retry-After` |
| `500` | Error inesperado | `{"message": "..."}` sin detalles internos |

### Idioma de los mensajes

Los mensajes (`message` y `errors`) llegan en el idioma de la cuenta con sesión iniciada; sin sesión, en español (RN-15, DEC-010). Los mensajes de `401` y `419` son propios de la aplicación (`backend/lang/*/errors.php`) y no incluyen detalles internos:

| Código | Español | Inglés |
| --- | --- | --- |
| `401` | Debes iniciar sesión para continuar. | You must sign in to continue. |
| `419` | Tu sesión expiró. Vuelve a iniciar sesión. | Your session has expired. Please sign in again. |

Con `APP_DEBUG=true` (solo desarrollo), Laravel agrega a otros errores el nombre de la excepción y la traza. En producción `APP_DEBUG` debe ser `false`; la interfaz solo debe leer `message` y `errors`.
