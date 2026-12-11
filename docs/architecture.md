# Arquitectura

Estado: diseño aprobado el 2026-12-01. El entorno de desarrollo (scaffolds y Docker Compose) está implementado; las funcionalidades del dominio, no.

## Enfoque

Un monorepo aloja una SPA React/TypeScript y una API Laravel organizada como monolito modular. El backend concentra reglas de negocio y persistencia; React se encarga de interacción, navegación y representación del estado recibido.

No se incorporan microservicios, Redis, colas ni una capa de repositorios genérica. Se introduce una abstracción cuando una operación concreta lo justifique.

```mermaid
flowchart LR
    B[Navegador] --> V[Vite en desarrollo]
    V -->|Proxy HTTP: API y autenticación| N[Nginx]
    N -->|FastCGI| P[Laravel en PHP-FPM]
    P --> D[(MySQL)]
```

## Estructura objetivo

Este árbol describe responsabilidades futuras. Los directorios se crean con contenido útil; no todos forman parte del primer entregable.

```text
ticket-management-app/
├── backend/
│   ├── app/
│   │   ├── Actions/
│   │   ├── Enums/
│   │   ├── Http/
│   │   │   ├── Controllers/
│   │   │   ├── Requests/
│   │   │   └── Resources/
│   │   ├── Models/
│   │   └── Policies/
│   ├── bootstrap/
│   ├── config/
│   ├── database/
│   │   ├── factories/
│   │   ├── migrations/
│   │   └── seeders/
│   ├── public/
│   ├── routes/
│   ├── storage/
│   ├── tests/
│   ├── artisan
│   ├── composer.json
│   ├── composer.lock
│   └── .env.example
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── app/
│   │   ├── components/
│   │   ├── features/
│   │   │   ├── auth/
│   │   │   └── tickets/
│   │   ├── i18n/
│   │   ├── services/
│   │   ├── test/
│   │   └── types/
│   ├── e2e/
│   ├── package.json
│   ├── package-lock.json
│   └── .env.example
├── docker/
│   ├── php/Dockerfile
│   ├── php/conf.d/dev.ini
│   ├── nginx/default.conf
│   └── mysql/init/01-create-test-database.sh
├── docs/
├── .dockerignore
├── .editorconfig
├── .env.example
├── .gitignore
├── AGENTS.md
├── compose.e2e.yaml
├── compose.yaml
└── README.md
```

Laravel, Vite y TypeScript generarán otros archivos propios de sus scaffolds. El árbol no sustituye sus estructuras oficiales. `scripts/` y `.github/workflows/` se incorporarán cuando existan automatizaciones.

## Responsabilidades

| Componente | Responsabilidad |
| --- | --- |
| Controllers | Coordinar entrada HTTP y salida, sin acumular reglas del dominio. |
| Form Requests | Validar los campos permitidos y colaborar con la autorización. |
| Policies | Decidir permisos por rol y relación con el ticket. |
| Actions | Ejecutar operaciones de negocio que coordinen reglas, transacciones y actividad. |
| Models / Eloquent | Relaciones, consultas y persistencia en MySQL. |
| API Resources | Definir qué atributos salen del servidor. |
| React `app/` | Composición de proveedores, navegación y estructura general. |
| React `features/` | Páginas, componentes y hooks propios de autenticación y tickets. |
| React `components/` | Elementos visuales reutilizados entre funcionalidades. |
| React `services/` | Transporte HTTP, credenciales y normalización de errores. |
| React `types/` | Contratos compartidos; los tipos específicos permanecen junto a su funcionalidad. |
| `docker/` | Imágenes y configuración de servicios. |
| `docs/` | Requerimientos, contratos, decisiones y procedimientos públicos. |

## Flujo de una solicitud

1. React envía una solicitud relativa con credenciales de sesión y CSRF cuando corresponde.
2. En desarrollo, Vite reenvía API y rutas de autenticación a Nginx.
3. Nginx entrega la solicitud a PHP-FPM y Laravel.
4. Laravel autentica, limita el recurso a su ámbito visible, autoriza y valida la operación.
5. La operación aplica reglas y persiste el resultado. Si modifica el ticket, registra su actividad en la misma transacción.
6. Un API Resource devuelve JSON; React actualiza la interfaz o muestra el error correspondiente.

Las consultas deben evitar N+1 mediante carga explícita de relaciones necesarias. Los campos de ordenación y actualización usarán listas permitidas. La paginación se realiza en el servidor.

## Frontend · Implementado (E4-01 a E4-08 y E5-01 a E5-04)

La SPA se organiza por funcionalidades (DEC-005):

| Carpeta | Contenido |
| --- | --- |
| `src/app/` | `create-app.ts` (crea y conecta la caché y el router), `routes.tsx` (mapa de rutas), `query-client.ts`, `providers.tsx`, la barra superior con su menú para el celular (`mobile-menu.tsx`) y las pantallas de error de ruta |
| `src/services/` | `http.ts` (instancia única de axios) y `api-error.ts` (convierte cada respuesta de error en un `ApiError` con tipo) |
| `src/features/auth/` | Consulta de la cuenta actual, protección de rutas, ruta de regreso segura, inicio y cierre de sesión |
| `src/features/tickets/` | Listado con vistas por rol y paginación (E4-03), creación (E4-04), detalle (E4-05), comentarios en `comments/` (E4-06), controles de atención en `controls/` (E4-07) e historial en `history/` (E5-02) |
| `src/components/` | Pantallas de carga y error, avisos, avisos flotantes (`toaster.tsx`, con sonner) e ícono de la marca. `components/ui/` contiene los componentes de shadcn/ui (botón, campo, etiqueta, diálogo de confirmación y panel deslizable `sheet`), copiados al proyecto y editables |
| `src/i18n/` | Textos en `es` y `en`. TypeScript exige las mismas claves en ambos idiomas |
| `src/types/` | Contratos compartidos con la API |
| `src/test/` | Configuración de pruebas, API simulada con MSW, ancho de pantalla simulado y revisión con axe-core |

**Estado del servidor y de la interfaz.** Los datos que vienen de la API (cuenta actual, tickets, comentarios) viven en la caché de TanStack Query. El estado puramente visual usa `useState`. No hay una tienda global adicional.

**Rutas.** React Router en modo de datos (`createBrowserRouter`). La zona privada tiene un `loader` (`requireSession`) que pide la cuenta actual a la caché antes de dibujar la pantalla; sin sesión, redirige a `/sign-in?redirect=<ruta pedida>`. La ruta de regreso solo acepta rutas internas, para evitar redirecciones a otros sitios. Mientras se verifica la sesión en la primera carga se muestra un indicador de carga.

La pantalla de inicio de sesión vive en `/sign-in` y no en `/login`: el proxy de Vite reenvía `/login` a Laravel (`POST /login`), así que recargar una pantalla de React en esa ruta pediría la página a la API.

**Errores.** `services/api-error.ts` traduce cada respuesta a un tipo: `unauthenticated` (401), `sessionExpired` (419), `forbidden` (403), `notFound` (404), `conflict` (409, con `currentVersion`), `validation` (422, con errores por campo), `tooManyRequests` (429, con `retryAfter`) y `unexpected` (5xx o sin red, sin exponer el mensaje del servidor). Un 401 o 419 en cualquier consulta o mutación borra la caché y lleva al inicio de sesión con aviso de sesión expirada; la consulta que averigua si hay sesión queda excluida, porque para ella un 401 es la respuesta normal. Las pantallas de error de ruta distinguen inexistente, prohibido e inesperado, y conservan la barra superior cuando la sesión es válida.

**CSRF.** Las solicitudes son del mismo origen, así que axios copia la cookie `XSRF-TOKEN` en la cabecera `X-XSRF-TOKEN` sin configuración adicional y no hace falta `withCredentials`.

**Inicio y cierre de sesión (E4-02).** El formulario valida con React Hook Form y Zod antes de llamar a la API; los mensajes salen de i18next. Al enviar: `GET /sanctum/csrf-cookie`, luego `POST /login`. La cuenta que devuelve `/login` se guarda en la caché, así la zona privada abre sin volver a consultar `/me`. Un 422 muestra un aviso de credenciales incorrectas con texto propio de la interfaz, vacía la contraseña y le da el foco; un 429 bloquea el botón con una cuenta regresiva según `Retry-After`. Cerrar sesión (`POST /logout`) lleva a `/signed-out`, una confirmación pública, y después borra la caché; un 401 o 419 al cerrar se trata como sesión ya cerrada, y un error de red mantiene la sesión e informa. Las solicitudes que resuelven su propio 401 o 419 (consulta de sesión, login y logout) se marcan con `meta.handlesSessionErrors` para que no disparen el aviso de sesión expirada. Mientras una navegación espera su loader, una barra fina en la parte superior indica que hay carga en curso.

**Listado (E4-03).** La barra superior muestra las vistas del rol como pestañas: el solicitante, "Mis tickets"; el agente, "Asignados a mí" y "Mis solicitudes"; el administrador, "Todos los tickets" y "Mis solicitudes". La primera es la inicial. La vista y la página viven en la dirección (`/tickets?view=mine&page=2`), así que recargar, compartir y volver atrás funcionan; un valor inválido se reemplaza por el valor por defecto. Cada combinación de vista y página es una entrada de la caché (`['tickets', 'list', { view, page }]`); al cambiar de página se mantiene la anterior atenuada hasta que llega la nueva (`keepPreviousData`). Las fechas se muestran en hora de Chile con `Intl.DateTimeFormat` (`lib/dates.ts`), con el desfase calculado (GMT-3 en verano, GMT-4 en invierno). En el celular se muestran tarjetas (E5-03).

**Búsqueda y filtros (E5-01).** Una barra sobre la tabla filtra por texto o número (`#128` se busca como 128), estado y prioridad, y por responsable solo para administradores. Los filtros viven en la dirección (`/tickets?q=vpn&status=open`), forman parte de la clave de caché y se conservan al paginar; al cambiar un filtro se vuelve a la página 1, y al cambiar de pestaña se empieza sin filtros. La búsqueda se aplica 300 ms después de la última tecla (`lib/use-debounced-callback.ts`) o al pulsar Enter, y reemplaza la entrada del historial en lugar de sumar una por tecla. El campo recuerda la búsqueda que envió: si la dirección cambia a ese mismo valor no toca el texto, para no borrar letras escritas mientras la navegación termina. Sin resultados, se indica qué se buscó y se ofrece limpiar los filtros.

**Creación (E4-04).** `/tickets/new` valida título (5 a 150) y descripción (10 a 10.000) con los mismos límites que el backend (RN-09). Los caracteres se cuentan como `mb_strlen` de PHP (`lib/text.ts`): `"🙂".length` vale 2 en JavaScript y 1 en Laravel. Los espacios de los extremos no cuentan y un texto solo con espacios se rechaza. Los errores 422 del servidor se muestran bajo su campo. Al crear, se invalida la caché del listado, se muestra un aviso flotante y se abre el detalle reemplazando el formulario en el historial. Los avisos flotantes usan `sonner` directamente: el componente de shadcn/ui para sonner depende de `next-themes`, que la aplicación no necesita.

**Detalle (E4-05).** `/tickets/{id}` consulta `GET /api/v1/tickets/{id}` con la clave de caché `['tickets', 'detail', id]`, que reutilizarán comentarios (E4-06) y controles (E4-07). Muestra etiquetas, título, descripción como texto plano con sus saltos de línea y los detalles con fechas en hora de Chile, con año. Un 404 (ticket inexistente o fuera del ámbito) muestra "No encontramos este ticket" sin revelar si existe; una dirección que no es un número no consulta la API. Al crear un ticket, la respuesta de `POST /api/v1/tickets` se guarda en la caché del detalle, así la pantalla abre sin una segunda solicitud.

**Comentarios (E4-06).** La sección del detalle usa `useInfiniteQuery`: la API entrega los comentarios de a 20, del más antiguo al más nuevo, y "Mostrar más comentarios" pide la página siguiente. El formulario aparece solo si `can.comment` lo permite; en un ticket resuelto se muestra que no admite comentarios (RN-08). Publicar invalida solo la lista, porque comentar no modifica el ticket (DEC-006). Si el servidor responde 403 porque el ticket se resolvió mientras se escribía, se muestra el texto para que no se pierda y se recarga el detalle. El texto a medio escribir se guarda como borrador en `sessionStorage`, con una clave por cuenta y ticket: si la sesión expira, al volver se restaura. Se borra al publicar, al cerrar sesión y al cerrar la pestaña.

**Controles de atención (E4-07).** En el detalle, el agente responsable ve el panel "Atención" y el administrador el panel "Gestión"; el solicitante no ve controles. Cada acción se habilita según el objeto `can` de la API, y el servidor vuelve a verificar todo. Los cambios de estado, prioridad y responsable envían la `version` del ticket que se está viendo (DEC-011); la respuesta trae el detalle actualizado, que se guarda en la caché sin otra solicitud, y se invalida el listado. Resolver y reabrir piden confirmación con el diálogo de Base UI (`alert-dialog` de shadcn/ui). Un 409 muestra el aviso de conflicto con "Ver información actualizada"; un 403 avisa y recarga el detalle; un 422 muestra el motivo que envía el servidor. Los selectores de responsable y prioridad son `<select>` nativos.

**Idioma (E4-08).** La barra superior tiene el selector ES / EN del lienzo. Al elegir un idioma, la interfaz cambia al instante y la preferencia se guarda con `PATCH /api/v1/me/locale`; si el servidor no la guarda, se vuelve al idioma anterior con un aviso. El idioma de la cuenta se aplica en el loader que verifica la sesión y al iniciar sesión, antes de dibujar la zona privada, así no hay un instante en español. Al cerrar o perder la sesión vuelve a español (DEC-010). El atributo `lang` del documento sigue al idioma activo, y las fechas, los números y los mensajes del servidor también cambian.

**Historial (E5-02).** El panel "Historial" del detalle aparece solo si `can.view_history` lo permite (administradores) y usa `GET /api/v1/tickets/{id}/activities` con `useInfiniteQuery`, del evento más reciente al más antiguo. `history/describe-activity.ts` convierte cada evento en una frase traducida ("asignó el ticket a Marta Soto", "cambió el estado de Abierto a En progreso"); el `switch` sobre el tipo de evento es exhaustivo, así un tipo nuevo de la API obliga a darle su frase. Cada cambio desde "Gestión" invalida el historial, que muestra el evento nuevo sin recargar la página.

**Responsive (E5-03).** Desde 768 px de ancho (el `md` de Tailwind) se usa la versión de escritorio; por debajo, la del celular, según los tableros Móvil-Listado, Móvil-Filtros y Móvil-Detalle del lienzo. Cuando solo cambian tamaños o espacios se usan clases de Tailwind (`max-md:h-11`, `md:text-[28px]`). Cuando cambia lo que se dibuja (tabla o tarjetas, barra o menú, orden del detalle) se usa `useIsDesktop()` (`lib/use-media-query.ts`), que lee `matchMedia` con `useSyncExternalStore` y se actualiza al girar el teléfono; así no quedan dos versiones en el documento, una oculta, que el lector de pantalla podría anunciar dos veces.

- Barra superior: la marca y un botón ☰ que abre un panel lateral con las pestañas, la cuenta, el idioma y "Cerrar sesión". El panel es el `sheet` de shadcn/ui sobre el diálogo de Base UI: lleva el foco adentro, se cierra con Escape, tocando fuera, con su botón o al elegir una pestaña, y devuelve el foco al botón ☰.
- Listado: una tarjeta por ticket (número, fecha, título, estado, prioridad y, para agentes y administradores, el solicitante); toda la tarjeta abre el ticket, pero el enlace es solo el título, cuya área se estira con un pseudo-elemento. El botón de crear dice "Nuevo" y su nombre accesible sigue siendo "Nuevo ticket".
- Filtros: la búsqueda queda a la vista y un botón "Filtros", con la cantidad de filtros activos, abre los selectores en una hoja inferior. Cada cambio se aplica al instante, así el botón "Ver N tickets" muestra el total real; "Limpiar" quita los filtros de la hoja y conserva la búsqueda. Los filtros activos quedan como etiquetas que se quitan con un toque. `use-applied-filters.ts` arma sus nombres y lo comparte con el mensaje "sin resultados".
- Detalle: una columna con, en orden, etiquetas y título, controles de atención, detalles, descripción, comentarios e historial, para que lo que se usa al atender quede arriba.
- Campos y botones miden al menos 44 px de alto en el celular; las etiquetas de filtro miden 36 px a la vista, con un área de toque de 44 px.

**Accesibilidad (E5-04, RNF-06).**

- Cada pantalla pone el título de la pestaña ("Mis tickets · Gestión de Tickets", "Ticket #128 · {título} · Gestión de Tickets") con `components/page-title.tsx`, que dibuja `<title>`: React 19 lo lleva al `<head>` y lo cambia al cambiar de pantalla o de idioma. Las pantallas de error lo ponen a través de `ErrorScreen`.
- Foco visible: una regla base en `index.css` dibuja un anillo de 2 px con `:focus-visible` en todo lo que recibe el foco con el teclado; los componentes con anillo propio lo reemplazan con `outline-none`.
- "Saltar al contenido" es el primer elemento al pulsar Tab en la zona privada y mueve el foco al `<main>`. Al cambiar de ruta (`pathname`), el foco pasa al `<main>`; al filtrar o paginar no se mueve, para no sacar a la persona del campo que está usando.
- Si el sistema pide menos movimiento (`prefers-reduced-motion`), las animaciones y transiciones duran casi cero.
- Contraste: los pares de colores fijos del código se calcularon con la fórmula de WCAG; el texto más bajo es 5,58:1 (botón destructivo), sobre el mínimo de 4,5:1. El borde de campos y selectores (`--input`) pasó de `#cdd2da` (1,52:1) a `#858c96` (3,39:1 sobre blanco), sobre el 3:1 que WCAG pide para identificar un control.

**JavaScript por pantalla (E5-04).** Cada pantalla se descarga al visitarla: las rutas usan `lazy` de React Router y `import()`, y Vite separa un archivo por pantalla. Los loaders no se difieren, porque deciden si hay que redirigir antes de descargar nada. React y React Router van en un archivo propio (`codeSplitting` en `vite.config.ts`), que el navegador conserva en caché entre versiones de la aplicación; el resto de las librerías se reparte solo, así Zod y React Hook Form se descargan únicamente con los formularios. La carga inicial del listado bajó de 275 a unos 210 kB comprimidos y la compilación ya no advierte por tamaño. Algunos archivos compartidos toman el nombre de un módulo que contienen (por ejemplo, `page-title-….js` o `useTimeout-….js`): es el nombre automático de Rolldown, no su único contenido.

**Formularios y React Compiler.** Para vaciar un campo después de enviar se usa `resetField` y no `reset`: `reset(valores)` borra el registro interno de los campos y espera que la pantalla se vuelva a dibujar para registrarlos de nuevo, pero React Compiler memoriza esa parte y el texto seguiría visible. Los contadores usan `formatNumber` (`lib/text.ts`) con `useGrouping: 'always'`, porque el español no agrupa por defecto los números de cuatro cifras ("5000" pero "10.000").

**Modo oscuro.** El MVP no tiene modo oscuro. `index.css` hace que las clases `dark:` dependan de una clase `.dark` que la aplicación no usa; de lo contrario se activarían con el modo oscuro del sistema operativo y los componentes de shadcn/ui quedarían a medias.

## Autenticación y autorización

Se utilizará Sanctum con sesiones y cookies para la SPA propia, sin tokens guardados en `localStorage`. El flujo incluye inicialización CSRF, login con regeneración de sesión, consulta del usuario actual y logout con invalidación de sesión.

La cookie de sesión será `HttpOnly`; en producción tendrá `Secure` y configuración SameSite adecuada. Se propone almacenar sesiones en MySQL para no requerir otro servicio. No se compartirán sesiones entre bases de pruebas y desarrollo.

El proxy deberá preservar correctamente el contexto de origen necesario para Sanctum y reenviar las rutas de CSRF, login, logout y API. Esta configuración requiere una prueba real desde el navegador antes de dar por terminado el entorno de autenticación.

Un origen único simplifica el acceso del navegador. Si cambia la topología, deben revisarse CORS con credenciales, dominios stateful, cookies y CSRF; no se habilitarán comodines indiscriminados.

Las Policies validarán acciones individuales. Los listados aplicarán su propio ámbito de visibilidad antes de contar y paginar. React ocultará acciones no disponibles, pero no será la frontera de seguridad.

Referencia de diseño: [Sanctum, autenticación de SPA](https://laravel.com/docs/sanctum#spa-authentication). La configuración exacta se contrastará con la versión instalada.

## Contrato de API y errores

Se propone `/api/v1` para recursos de negocio y las rutas de sesión/CSRF compatibles con Sanctum. Los endpoints y ejemplos JSON se definen en `docs/api.md` antes de su implementación; allí figura el estado de cada uno.

Las operaciones de asignación y transición tendrán entradas específicas. No se permitirá que una actualización genérica cambie cualquier atributo del ticket.

Se diferenciarán errores de autenticación (401), autorización (403), recurso ausente o fuera del ámbito visible (404), sesión/CSRF (419), conflicto por versión desactualizada (409, DEC-011), validación (422), límite de solicitudes (429) y fallos internos (500). No se expondrán trazas ni SQL al cliente.

## Docker de desarrollo

| Servicio | Función | Puertos propuestos |
| --- | --- | --- |
| `frontend` | Node y Vite con recarga | Host `127.0.0.1:5173` a contenedor `5173` |
| `nginx` | Entrada HTTP de Laravel | Host `127.0.0.1:8080` a contenedor `80` |
| `backend` | PHP-FPM | `9000` dentro de la red Compose |
| `mysql` | Persistencia | `3306` dentro de la red Compose |
| `phpmyadmin` | Revisión manual de datos, solo en desarrollo | Host `127.0.0.1:8081` a contenedor `80` |

Todos los servicios se comunicarán mediante nombres DNS de Compose. El proxy de Vite utilizará `nginx:80`; Laravel utilizará `mysql:3306`; Nginx enviará FastCGI a `backend:9000`. `localhost` dentro de un contenedor identifica ese contenedor, no otro servicio.

Nginx se incluye porque PHP-FPM no es un servidor HTTP. El puerto 8080 ofrece acceso local directo a la API para diagnóstico; el navegador usará normalmente la entrada de Vite. MySQL no se publicará al host por defecto.

### Volúmenes y arranque

- Volumen nombrado para los datos de MySQL.
- Montajes del código para iterar sin reconstruir imágenes por cada cambio.
- Volumen separado para `node_modules` Linux, evitando dependencias nativas del host Windows.
- Volumen separado para `backend/vendor` (`backend-vendor`): Laravel lee cientos de archivos de `vendor/` en cada solicitud y, en Windows, leerlos desde la carpeta montada tardaba de 2 a 8 segundos por solicitud; desde el volumen tarda menos de 0,2. Las dependencias PHP se instalan con Composer dentro del contenedor. La carpeta `backend/vendor` del equipo no se actualiza.
- Health check de MySQL y espera condicionada a su disponibilidad; comprobación HTTP de Laravel durante la verificación del entorno.
- No ejecutar migraciones destructivas o seeders automáticamente al iniciar contenedores.

La ordenación de arranque no garantiza recuperación frente a un fallo posterior. Véase [dependencias y health checks de Compose](https://docs.docker.com/compose/how-tos/startup-order/).

### Variables previstas

| Ubicación | Propósito |
| --- | --- |
| `.env` raíz | Variables utilizadas por Compose: puertos y configuración local de servicios. |
| `backend/.env` | Clave de Laravel, conexión MySQL, sesiones, origen y configuración de Sanctum. |
| `frontend/.env` | Configuración pública de compilación; la API usará rutas relativas. |

Se documentará explícitamente cómo Compose transmite variables a cada servicio: su archivo `.env` no las inyecta por sí solo en todos los contenedores. Los `.env.example` incluirán marcadores; no se versionarán valores secretos. Cualquier variable `VITE_` se considera pública.

## Herramientas del asistente

- **Laravel Boost:** instalación obligatoria como dependencia de desarrollo cuando exista el backend. Se revisarán sus instrucciones y configuración generadas. La conexión ejecutará PHP dentro del contenedor, en el directorio Laravel.
- **Context7:** configuración obligatoria para consultar documentación de React, TypeScript, Vite y bibliotecas utilizadas. Es una integración del asistente, no un servicio de negocio ni una dependencia de ejecución del frontend.

Ambas se instalaron y verificaron en E1-05 ([DEC-007](decisions.md#dec-007--laravel-boost-y-context7)). No se añaden claves o rutas locales de un equipo a la configuración pública. Cada integración se verificó con una consulta real; no basta con instalar un paquete.

## Producción y decisiones pendientes

Producción utilizará React compilado, HTTPS y frontend/API bajo un mismo origen. No ejecutará el servidor de Vite ni montará el código del host. PHP-FPM y MySQL seguirán separados conceptualmente; el servicio de base de datos podría ser administrado según el destino.

Se necesitarán imágenes reproducibles, dependencias sin herramientas de desarrollo, debug desactivado, secretos externos, respaldos con restauración comprobada y un procedimiento explícito de migraciones. No se ha elegido proveedor ni existe configuración de producción.

Las versiones y herramientas están definidas en DEC-009 y la concurrencia en DEC-011. Permanecen pendientes el aprovisionamiento de cuentas reales y el destino de despliegue. Las decisiones aprobadas se registran en [Decisiones](decisions.md).
