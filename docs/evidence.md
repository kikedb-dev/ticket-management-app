# Matriz de evidencia

Estado: revisada el 2026-12-03, al cierre de E5-05a. Backend: 201 pruebas, cobertura 99,8 %. Frontend: 200 pruebas de Vitest. Recorrido integral: 7 pruebas de Playwright.

Esta página relaciona cada requisito de [Requerimientos](requirements.md) con el código que lo implementa y con lo que comprueba que funciona. Solo cuenta como evidencia lo que una prueba automática o una revisión registrada comprobó. Lo que falta se indica con su motivo.

| Estado | Significado |
| --- | --- |
| Verificado | Todo el criterio está comprobado por pruebas automáticas y, en la interfaz, revisado en el navegador |
| Parcial | Una parte del criterio no tiene comprobación o depende de una etapa posterior |
| Pendiente | Aún no hay implementación o comprobación |

Las pruebas se citan por archivo, con una frase sobre lo que comprueban, y sin números de línea. Las revisiones manuales están en las minutas de [Despliegue](deployment.md), una por tarea (por ejemplo, "minuta E4-02"). En ellas el responsable revisó la interfaz en su navegador, sin capturas registradas. Cómo ejecutar cada suite está en [Pruebas](testing.md).

Carpetas usadas en las rutas:

- Pruebas de la API: `backend/tests/Feature/`.
- Pruebas de la interfaz: `frontend/src/`.
- Recorrido integral: `frontend/e2e/`.

## Resumen

| ID | Requerimiento | Estado |
| --- | --- | --- |
| [RF-01](#rf-01-iniciar-y-cerrar-sesión) | Iniciar y cerrar sesión | Verificado |
| [RF-02](#rf-02-autorizar-por-rol-y-recurso) | Autorizar por rol y recurso | Verificado |
| [RF-03](#rf-03-crear-tickets) | Crear tickets | Verificado |
| [RF-04](#rf-04-listar-tickets) | Listar tickets | Verificado |
| [RF-05](#rf-05-consultar-detalle) | Consultar detalle | Verificado |
| [RF-06](#rf-06-gestionar-estados) | Gestionar estados | Verificado |
| [RF-07](#rf-07-gestionar-prioridades) | Gestionar prioridades | Verificado |
| [RF-08](#rf-08-asignar-responsables) | Asignar responsables | Verificado |
| [RF-09](#rf-09-comentar) | Comentar | Verificado |
| [RF-10](#rf-10-buscar-y-filtrar) | Buscar y filtrar | Verificado |
| [RF-11](#rf-11-validar-entradas) | Validar entradas | Verificado |
| [RF-12](#rf-12-manejar-errores) | Manejar errores | Verificado |
| [RF-13](#rf-13-ofrecer-datos-de-demostración) | Ofrecer datos de demostración | Parcial |
| [RF-14](#rf-14-mostrar-historial-básico) | Mostrar historial básico | Verificado |
| [RF-15](#rf-15-adaptar-la-interfaz) | Adaptar la interfaz | Verificado |
| [RF-16](#rf-16-elegir-el-idioma-de-la-interfaz) | Elegir el idioma de la interfaz | Verificado |
| [RNF-01 a RNF-09](#requerimientos-no-funcionales) | Requerimientos no funcionales | 6 verificados, 3 parciales |

## Requerimientos funcionales

### RF-01 Iniciar y cerrar sesión

**Criterio.** Una cuenta válida accede; credenciales inválidas no crean sesión; el cierre invalida la sesión. Una solicitud sin sesión a un recurso protegido devuelve 401.

- **API:** [`AuthenticatedSessionController`](../backend/app/Http/Controllers/Auth/AuthenticatedSessionController.php), [`LoginRequest`](../backend/app/Http/Requests/Auth/LoginRequest.php) (límite de 5 intentos) y `auth:sanctum` en [`routes/api.php`](../backend/routes/api.php).
- **Interfaz:** [`sign-in-page.tsx`](../frontend/src/features/auth/sign-in-page.tsx), [`use-sign-out.ts`](../frontend/src/features/auth/use-sign-out.ts) y [`signed-out-page.tsx`](../frontend/src/features/auth/signed-out-page.tsx).
- **Pruebas:**
  - [`Auth/AuthenticationTest.php`](../backend/tests/Feature/Auth/AuthenticationTest.php): acceso válido, contraseña incorrecta sin sesión, correo inexistente con la misma respuesta, 429 tras cinco intentos, 401 sin sesión, cierre con 204.
  - La regla "exige sesión" se repite en cada archivo de `Tickets/`.
  - [`sign-in-page.test.tsx`](../frontend/src/features/auth/sign-in-page.test.tsx): validación, credenciales incorrectas, cuenta regresiva del bloqueo y regreso a la ruta pedida.
  - [`sign-out.test.tsx`](../frontend/src/features/auth/sign-out.test.tsx): borra la caché y trata un 401 como sesión cerrada.
  - [`app.test.tsx`](../frontend/src/app/app.test.tsx): las rutas privadas llevan al inicio de sesión.
  - Recorrido: cada paso de [`recorrido.spec.ts`](../frontend/e2e/recorrido.spec.ts) inicia sesión desde la pantalla de acceso, y el último cierra sesión.
- **Revisión manual:** minutas E2-02 (por el proxy: `login` 200, `me` tras `logout` 401, cookie `HttpOnly`) y E4-02.
- **Estado:** Verificado.

### RF-02 Autorizar por rol y recurso

**Criterio.** Un solicitante no puede listar ni abrir tickets ajenos; un agente solo ve propios y asignados; el administrador ve todos. Las escrituras respetan la matriz.

- **API:**
  - [`TicketPolicy`](../backend/app/Policies/TicketPolicy.php) con la matriz de permisos.
  - Ámbito `visibleTo` en [`Ticket`](../backend/app/Models/Ticket.php), aplicado también al buscar `{ticket}` en las rutas: un ticket ajeno responde 404.
- **Interfaz:**
  - Los controles se muestran según el campo `can` que envía la API, en [`ticket-controls.tsx`](../frontend/src/features/tickets/controls/ticket-controls.tsx).
  - Las pestañas dependen del rol, en [`views.ts`](../frontend/src/features/tickets/views.ts).
  - La interfaz no decide permisos: solo refleja los de la API.
- **Pruebas:**
  - [`Authorization/TicketPolicyTest.php`](../backend/tests/Feature/Authorization/TicketPolicyTest.php): 10 acciones con 6 perfiles; 404 idéntico para un ticket ajeno y uno inexistente; 403 para una acción prohibida sobre un ticket visible.
  - [`Authorization/TicketVisibilityTest.php`](../backend/tests/Feature/Authorization/TicketVisibilityTest.php): ámbito por rol, aplicado antes de contar y paginar; el agente reasignado pierde el acceso (RN-12).
  - Los archivos de escritura de `Tickets/` (asignar, estado, prioridad, comentarios, historial) comprueban el 403 y el 404 de cada endpoint.
  - [`ticket-controls.test.tsx`](../frontend/src/features/tickets/controls/ticket-controls.test.tsx): quién ve cada control y aviso ante un 403.
  - Recorrido: el solicitante no ve un ticket ajeno por listado, búsqueda ni número, y la API responde 404.
- **Revisión manual:** minutas E2-03 y E4-07.
- **Estado:** Verificado.

### RF-03 Crear tickets

**Criterio.** Un usuario autenticado envía título y descripción válidos; el servidor fija autor, estado abierto, prioridad media y responsable nulo.

- **API:** [`TicketController@store`](../backend/app/Http/Controllers/Api/V1/TicketController.php), [`StoreTicketRequest`](../backend/app/Http/Requests/StoreTicketRequest.php) y [`CreateTicket`](../backend/app/Actions/CreateTicket.php), que registra la actividad en la misma transacción.
- **Interfaz:** [`new-ticket-page.tsx`](../frontend/src/features/tickets/new-ticket-page.tsx).
- **Pruebas:**
  - [`Tickets/CreateTicketTest.php`](../backend/tests/Feature/Tickets/CreateTicketTest.php): valores fijados por el servidor; ignora autor, estado, prioridad, responsable y versión enviados por el cliente; actividad de creación; límites de longitud.
  - [`DomainModelTest.php`](../backend/tests/Feature/DomainModelTest.php): asignación en bloque limitada a título y descripción.
  - [`new-ticket-page.test.tsx`](../frontend/src/features/tickets/new-ticket-page.test.tsx): informa Abierto y Media (RN-02), crea, avisa y abre el detalle.
  - Recorrido: el detalle del ticket creado muestra Abierto, Media y Sin asignar, en escritorio y en el celular.
- **Revisión manual:** minuta E4-04.
- **Estado:** Verificado.

### RF-04 Listar tickets

**Criterio.** El resultado es paginado, tiene orden determinista e incluye únicamente recursos visibles para la cuenta.

- **API:** [`TicketController@index`](../backend/app/Http/Controllers/Api/V1/TicketController.php) y [`ListTicketsRequest`](../backend/app/Http/Requests/ListTicketsRequest.php): 20 por página por defecto, 100 como máximo.
- **Interfaz:**
  - [`tickets-page.tsx`](../frontend/src/features/tickets/tickets-page.tsx), con tabla en escritorio ([`tickets-table.tsx`](../frontend/src/features/tickets/tickets-table.tsx)) y tarjetas en el celular ([`tickets-cards.tsx`](../frontend/src/features/tickets/tickets-cards.tsx)).
  - Paginación en [`tickets-pagination.tsx`](../frontend/src/features/tickets/tickets-pagination.tsx).
- **Pruebas:**
  - [`Tickets/ListTicketsTest.php`](../backend/tests/Feature/Tickets/ListTicketsTest.php): ámbito por rol, del más nuevo al más antiguo; desempate por ID; paginación dentro del ámbito; resumen sin correos; sin una consulta por fila.
  - [`tickets-page.test.tsx`](../frontend/src/features/tickets/tickets-page.test.tsx): página en la dirección, carga, error con reintento, página inexistente y vistas por rol.
- **Revisión manual:** minuta E4-03, con los 12 tickets de demostración.
- **Estado:** Verificado.

### RF-05 Consultar detalle

**Criterio.** Se muestran título, descripción, estado, prioridad, responsable y comentarios autorizados. Un identificador ajeno no expone datos.

- **API:** [`TicketController@show`](../backend/app/Http/Controllers/Api/V1/TicketController.php) con [`TicketResource`](../backend/app/Http/Resources/TicketResource.php), y comentarios en [`TicketCommentController`](../backend/app/Http/Controllers/Api/V1/TicketCommentController.php).
- **Interfaz:** [`ticket-detail-page.tsx`](../frontend/src/features/tickets/ticket-detail-page.tsx) y [`comments-section.tsx`](../frontend/src/features/tickets/comments/comments-section.tsx).
- **Pruebas:**
  - [`Tickets/ShowTicketTest.php`](../backend/tests/Feature/Tickets/ShowTicketTest.php): detalle completo, 404 sin diferencia entre un ticket ajeno y uno inexistente, acciones disponibles por rol.
  - [`ticket-detail-page.test.tsx`](../frontend/src/features/tickets/ticket-detail-page.test.tsx): datos, texto plano, 404 propio sin revelar si existe, carga y error.
  - Recorrido: un número ajeno muestra "No encontramos este ticket" sin su título.
- **Revisión manual:** minuta E4-05 (#1, #5 y `/tickets/999`).
- **Estado:** Verificado.

### RF-06 Gestionar estados

**Criterio.** El responsable o administrador aplica transiciones permitidas; una transición inválida no cambia datos ni genera actividad de éxito.

- **API:** [`TicketStatusController`](../backend/app/Http/Controllers/Api/V1/TicketStatusController.php), [`ChangeTicketStatusRequest`](../backend/app/Http/Requests/ChangeTicketStatusRequest.php) y [`ChangeTicketStatus`](../backend/app/Actions/ChangeTicketStatus.php).
- **Interfaz:** panel Atención en [`ticket-controls.tsx`](../frontend/src/features/tickets/controls/ticket-controls.tsx), con confirmación al resolver y al reabrir ([`confirm-dialog.tsx`](../frontend/src/features/tickets/controls/confirm-dialog.tsx)).
- **Pruebas:**
  - [`Tickets/ChangeTicketStatusTest.php`](../backend/tests/Feature/Tickets/ChangeTicketStatusTest.php): recorrido abierto → en progreso → resuelto → reabierto; transiciones inexistentes sin cambios; responsable obligatorio para iniciar; `resolved_at` del servidor; 403 por transición; 409.
  - [`ticket-controls.test.tsx`](../frontend/src/features/tickets/controls/ticket-controls.test.tsx): confirmación al resolver y al reabrir, "Iniciar atención" deshabilitado sin responsable, 422 con su motivo.
  - Recorrido: la agente inicia la atención y resuelve con confirmación.
- **Revisión manual:** minuta E4-07.
- **Estado:** Verificado.

### RF-07 Gestionar prioridades

**Criterio.** Solo el administrador cambia entre baja, media y alta; se conserva el cambio en el historial.

- **API:** [`TicketPriorityController`](../backend/app/Http/Controllers/Api/V1/TicketPriorityController.php) y [`ChangeTicketPriority`](../backend/app/Actions/ChangeTicketPriority.php).
- **Interfaz:** panel Gestión en [`ticket-controls.tsx`](../frontend/src/features/tickets/controls/ticket-controls.tsx).
- **Pruebas:**
  - [`Tickets/ChangeTicketPriorityTest.php`](../backend/tests/Feature/Tickets/ChangeTicketPriorityTest.php): cambio con actividad, 403 al solicitante y al agente, sin actividad si la prioridad no cambia (RN-10), 409.
  - [`ticket-controls.test.tsx`](../frontend/src/features/tickets/controls/ticket-controls.test.tsx): cambio desde la interfaz.
  - Recorrido: la administradora sube la prioridad y el historial muestra "cambió la prioridad de Media a Alta".
- **Revisión manual:** minuta E4-07.
- **Estado:** Verificado.

### RF-08 Asignar responsables

**Criterio.** Solo el administrador asigna a una cuenta agente o administradora existente; no se acepta un usuario solicitante como responsable.

- **API:** [`TicketAssigneeController`](../backend/app/Http/Controllers/Api/V1/TicketAssigneeController.php), [`AssignTicketRequest`](../backend/app/Http/Requests/AssignTicketRequest.php), [`AssignTicket`](../backend/app/Actions/AssignTicket.php) y la lista de cuentas asignables en [`AssigneeController`](../backend/app/Http/Controllers/Api/V1/AssigneeController.php).
- **Interfaz:** selector Responsable en [`ticket-controls.tsx`](../frontend/src/features/tickets/controls/ticket-controls.tsx), con datos de [`assignees-query.ts`](../frontend/src/features/tickets/controls/assignees-query.ts).
- **Pruebas:**
  - [`Tickets/AssignTicketTest.php`](../backend/tests/Feature/Tickets/AssignTicketTest.php): 422 para un solicitante o una cuenta inexistente, RN-06, 403 a quien no es administrador, 409 y cambio simultáneo.
  - [`Tickets/ListAssigneesTest.php`](../backend/tests/Feature/Tickets/ListAssigneesTest.php): solo agentes y administradores, sin correos.
  - [`ticket-controls.test.tsx`](../frontend/src/features/tickets/controls/ticket-controls.test.tsx): asignar y no quitar el responsable en progreso.
  - Recorrido: la administradora asigna a Marta y la agente lo ve en "Asignados a mí".
- **Revisión manual:** minuta E4-07.
- **Estado:** Verificado.

### RF-09 Comentar

**Criterio.** Una cuenta autorizada agrega texto a un ticket no resuelto; el autor proviene de la sesión y el comentario persiste.

- **API:** [`TicketCommentController`](../backend/app/Http/Controllers/Api/V1/TicketCommentController.php) y [`StoreCommentRequest`](../backend/app/Http/Requests/StoreCommentRequest.php).
- **Interfaz:** [`comments-section.tsx`](../frontend/src/features/tickets/comments/comments-section.tsx), con un borrador local por cuenta.
- **Pruebas:**
  - [`Tickets/TicketCommentsTest.php`](../backend/tests/Feature/Tickets/TicketCommentsTest.php): participantes que pueden comentar; autor de la sesión aunque el cuerpo diga otro; texto guardado tal cual; nadie comenta un ticket resuelto (RN-08); 1 a 5000 caracteres.
  - [`comments-section.test.tsx`](../frontend/src/features/tickets/comments/comments-section.test.tsx): publicar, límites, 422, ticket resuelto y borrador.
  - Recorrido: solicitante y agente comentan; con el ticket resuelto ya no aparece el campo.
- **Revisión manual:** minuta E4-06.
- **Estado:** Verificado.

### RF-10 Buscar y filtrar

**Criterio.** Se puede buscar por ID exacto o coincidencia en título/descripción y combinar filtros de estado, prioridad y responsable. La visibilidad se aplica antes de paginar.

- **API:** [`ListTicketsRequest`](../backend/app/Http/Requests/ListTicketsRequest.php) y los filtros de [`Ticket`](../backend/app/Models/Ticket.php), aplicados después de `visibleTo`.
- **Interfaz:** [`tickets-filters.tsx`](../frontend/src/features/tickets/tickets-filters.tsx) y [`use-applied-filters.ts`](../frontend/src/features/tickets/use-applied-filters.ts), con los filtros guardados en la dirección.
- **Pruebas:**
  - [`Tickets/ListTicketsTest.php`](../backend/tests/Feature/Tickets/ListTicketsTest.php): texto, ID exacto, comodines tratados como texto, sin tickets ajenos, filtros combinados, filtros no permitidos.
  - [`tickets-filters.test.tsx`](../frontend/src/features/tickets/tickets-filters.test.tsx) y [`views.test.ts`](../frontend/src/features/tickets/views.test.ts): "#128" como número, una solicitud por búsqueda, filtros en la dirección y al paginar.
  - Recorrido: búsqueda por número y filtro por estado en el celular; una búsqueda no encuentra un ticket ajeno.
- **Revisión manual:** minuta E5-01.
- **Estado:** Verificado.

### RF-11 Validar entradas

**Criterio.** El frontend muestra errores de formulario; el backend rechaza datos inválidos incluso si se omite el frontend y responde con errores por campo.

- **API:** un Form Request por endpoint en [`app/Http/Requests`](../backend/app/Http/Requests/), con nombres de campo traducidos.
- **Interfaz:**
  - Validación con Zod antes de llamar a la API.
  - Errores 422 bajo cada campo, a partir de [`http.ts`](../frontend/src/services/http.ts).
- **Pruebas:**
  - En la API, las pruebas llaman directamente a los endpoints, sin pasar por la interfaz: límites en [`CreateTicketTest.php`](../backend/tests/Feature/Tickets/CreateTicketTest.php) y [`TicketCommentsTest.php`](../backend/tests/Feature/Tickets/TicketCommentsTest.php); valores permitidos en [`ListTicketsTest.php`](../backend/tests/Feature/Tickets/ListTicketsTest.php), [`ChangeTicketStatusTest.php`](../backend/tests/Feature/Tickets/ChangeTicketStatusTest.php) y [`ChangeTicketPriorityTest.php`](../backend/tests/Feature/Tickets/ChangeTicketPriorityTest.php); errores en el idioma de la cuenta en [`LocaleTest.php`](../backend/tests/Feature/LocaleTest.php).
  - En la interfaz: [`new-ticket-page.test.tsx`](../frontend/src/features/tickets/new-ticket-page.test.tsx), [`sign-in-page.test.tsx`](../frontend/src/features/auth/sign-in-page.test.tsx), [`comments-section.test.tsx`](../frontend/src/features/tickets/comments/comments-section.test.tsx) y [`http.test.ts`](../frontend/src/services/http.test.ts) (errores por campo de un 422).
  - El conteo de caracteres coincide con el del servidor, en [`text.test.ts`](../frontend/src/lib/text.test.ts).
- **Revisión manual:** minutas E4-02 y E4-04.
- **Estado:** Verificado.

### RF-12 Manejar errores

**Criterio.** La interfaz distingue falta de sesión, acceso denegado, recurso inexistente, validación y error inesperado sin mostrar detalles internos.

- **API:** mensajes propios y traducidos para 401, 403, 404 y 419 en [`bootstrap/app.php`](../backend/bootstrap/app.php), con el formato de [API](api.md#formato-de-errores).
- **Interfaz:**
  - Cada respuesta se traduce a un tipo de error en [`http.ts`](../frontend/src/services/http.ts) y [`api-error.ts`](../frontend/src/services/api-error.ts).
  - Las pantallas de error son [`error-screen.tsx`](../frontend/src/components/error-screen.tsx) y [`route-error.tsx`](../frontend/src/app/route-error.tsx).
- **Pruebas:**
  - [`http.test.ts`](../frontend/src/services/http.test.ts): 422, 409, 429, falla de red y error del servidor sin su mensaje interno.
  - [`app.test.tsx`](../frontend/src/app/app.test.tsx): sesión perdida, dirección inexistente y error inesperado con reintento.
  - [`ticket-controls.test.tsx`](../frontend/src/features/tickets/controls/ticket-controls.test.tsx): 403, 409 y 422.
  - [`ticket-detail-page.test.tsx`](../frontend/src/features/tickets/ticket-detail-page.test.tsx): 404.
  - [`sign-in-page.test.tsx`](../frontend/src/features/auth/sign-in-page.test.tsx): error inesperado sin detalles técnicos.
  - En la API, [`LocaleTest.php`](../backend/tests/Feature/LocaleTest.php) prueba el 401 traducido, y cada archivo de `Tickets/` prueba sus 403 y 404.
- **Revisión manual:** minutas E2-05 (419 traducido) y E4-01.
- **Estado:** Verificado.
- **Nota:** en desarrollo, la API incluye el nombre de la excepción en los errores 500 (`APP_DEBUG=true`). La interfaz no lo muestra. Desactivarlo en producción es parte de E6-02.

### RF-13 Ofrecer datos de demostración

**Criterio.** Los seeders generan cuentas de los tres roles y tickets sintéticos con relaciones válidas, únicamente mediante ejecución explícita en entorno no productivo.

- **Implementación:** [`DemoSeeder`](../backend/database/seeders/DemoSeeder.php), llamado por [`DatabaseSeeder`](../backend/database/seeders/DatabaseSeeder.php).
  - Solo se ejecuta con `php artisan db:seed`, nunca al iniciar los contenedores.
  - Exige `DEMO_USER_PASSWORD` y se niega a ejecutarse si ya hay tickets.
- **Pruebas:**
  - [`DemoSeederTest.php`](../backend/tests/Feature/DemoSeederTest.php): tres roles con la contraseña configurada, tickets coherentes con las reglas, parada sin contraseña y negativa con tickets existentes.
  - El recorrido integral usa estos datos en cada ejecución.
- **Revisión manual:** minuta E2-01 (base de desarrollo cargada).
- **Estado:** Parcial.
- **Lo que falta:** la parte "entorno no productivo" depende de la protección de Laravel. En producción, `db:seed` pide confirmación, pero con `--force` se ejecuta. El seeder no comprueba el entorno y ninguna prueba lo cubre. Puede cerrarse con una verificación de `app()->isProduction()` en `DemoSeeder` y su prueba.

### RF-14 Mostrar historial básico

**Criterio.** El administrador consulta creación y cambios de asignación, prioridad y estado, con actor, fecha y valores relevantes.

- **API:** [`TicketActivityController`](../backend/app/Http/Controllers/Api/V1/TicketActivityController.php) con [`ActivityResource`](../backend/app/Http/Resources/ActivityResource.php). Cada Action registra su evento en la misma transacción que el cambio.
- **Interfaz:** [`history-panel.tsx`](../frontend/src/features/tickets/history/history-panel.tsx), con las frases de [`describe-activity.ts`](../frontend/src/features/tickets/history/describe-activity.ts).
- **Pruebas:**
  - [`Tickets/TicketActivitiesTest.php`](../backend/tests/Feature/Tickets/TicketActivitiesTest.php): recorrido completo en orden, forma de cada evento, 403 al solicitante y al agente, paginación.
  - [`Tickets/ActivityAtomicityTest.php`](../backend/tests/Feature/Tickets/ActivityAtomicityTest.php): si falla la actividad, el cambio se revierte.
  - [`history-panel.test.tsx`](../frontend/src/features/tickets/history/history-panel.test.tsx): actor, frase y fecha; traducción; solo con permiso; recarga tras cada cambio.
  - Recorrido: la administradora ve la creación, la prioridad y la asignación con el nombre de cada persona.
- **Revisión manual:** minuta E5-02.
- **Estado:** Verificado.

### RF-15 Adaptar la interfaz

**Criterio.** Login, listado, formulario y detalle funcionan en móvil y escritorio sin impedir acciones por desbordamientos o controles inaccesibles.

- **Interfaz:**
  - Bajo 768 px se usan [`mobile-menu.tsx`](../frontend/src/app/mobile-menu.tsx), [`tickets-cards.tsx`](../frontend/src/features/tickets/tickets-cards.tsx) y una hoja inferior de filtros ([`sheet.tsx`](../frontend/src/components/ui/sheet.tsx)), y el detalle pasa a una columna.
  - Los controles miden 44 px de alto en el celular.
- **Pruebas:**
  - [`responsive.test.tsx`](../frontend/src/features/tickets/responsive.test.tsx) y [`mobile-menu.test.tsx`](../frontend/src/app/mobile-menu.test.tsx): tarjetas, menú, hoja de filtros con etiquetas y orden del detalle.
  - Recorrido en un Pixel 7 ([`celular.spec.ts`](../frontend/e2e/celular.spec.ts)): inicio de sesión, listado sin desplazamiento lateral, menú, filtros, detalle en una columna y creación de un ticket.
- **Revisión manual:** minuta E5-03 (modo celular y escritorio).
- **Estado:** Verificado.

### RF-16 Elegir el idioma de la interfaz

**Criterio.** La aplicación se muestra en español por defecto. Cada usuario autenticado puede cambiar a inglés desde el menú de su cuenta; la preferencia se guarda en su cuenta y se aplica en cada inicio de sesión, incluidos los mensajes de validación y error del servidor.

- **API:** [`CurrentUserLocaleController`](../backend/app/Http/Controllers/Api/V1/CurrentUserLocaleController.php) y el middleware [`SetLocale`](../backend/app/Http/Middleware/SetLocale.php).
- **Interfaz:**
  - [`language-switcher.tsx`](../frontend/src/app/language-switcher.tsx) y [`use-change-locale.ts`](../frontend/src/features/auth/use-change-locale.ts).
  - Traducciones en [`i18n/locales`](../frontend/src/i18n/locales/).
- **Pruebas:**
  - [`LocaleTest.php`](../backend/tests/Feature/LocaleTest.php): español sin sesión, validación en el idioma de la cuenta, preferencia guardada.
  - Los archivos de `Tickets/` comprueban sus mensajes 409, 422 y de transición en el idioma de la cuenta.
  - [`language-switcher.test.tsx`](../frontend/src/app/language-switcher.test.tsx): cambio inmediato y guardado, reversión si falla, idioma aplicado al iniciar sesión y regreso a español al salir.
  - Recorrido: el solicitante cambia a inglés, cierra sesión y vuelve a entrar en inglés.
- **Revisión manual:** minuta E4-08.
- **Estado:** Verificado.
- **Nota:** el criterio dice "desde el menú de su cuenta". Según el lienzo de diseño, el selector ES/EN está en la barra superior, junto a la cuenta; en el celular está dentro del menú ☰. La función es la pedida; cambia solo la ubicación.

## Requerimientos no funcionales

| ID | Requerimiento | Evidencia | Estado |
| --- | --- | --- | --- |
| RNF-01 | Seguridad de sesión y datos | Contraseñas con el cast `hashed` de [`User`](../backend/app/Models/User.php), comprobado en [`DemoSeederTest.php`](../backend/tests/Feature/DemoSeederTest.php). Envío del token CSRF probado en [`http.test.ts`](../frontend/src/services/http.test.ts). Acceso por recurso: ver RF-02. Cookie `HttpOnly` y 419 sin token CSRF, comprobados a mano por el proxy (minuta E2-02). | Parcial: el 419 no tiene prueba automática en la API, y las cookies `Secure` con HTTPS se definen en E6-02 |
| RNF-02 | Mantenibilidad | Responsabilidades por capa en [Arquitectura](architecture.md#responsabilidades): Form Requests, Policies, Actions y Resources en la API, y `features/` en la interfaz. Larastan nivel 5, Pint, TypeScript estricto, oxlint y Prettier en cada ejecución de la [CI](../.github/workflows/ci.yml). | Verificado |
| RNF-03 | Reproducibilidad | Instalación desde un clon limpio comprobada en E1-06 (minuta). El recorrido integral levanta desde cero su propio entorno con `compose.e2e.yaml`. | Parcial: la verificación desde cero con la interfaz completa queda para E5-06 |
| RNF-04 | Calidad automatizada | 201 pruebas de la API con cobertura de 99,8 % (mínimo 80 % en la CI, DEC-012), 200 de la interfaz y el recorrido integral con Playwright ([Pruebas](testing.md)). | Verificado |
| RNF-05 | Consistencia | Cambio y actividad en la misma transacción ([`ActivityAtomicityTest.php`](../backend/tests/Feature/Tickets/ActivityAtomicityTest.php)). Versión desactualizada: 409 sin cambios en los tres endpoints de escritura, y cambio simultáneo detectado en [`AssignTicketTest.php`](../backend/tests/Feature/Tickets/AssignTicketTest.php). Aviso y recarga en la interfaz ([`ticket-controls.test.tsx`](../frontend/src/features/tickets/controls/ticket-controls.test.tsx)). | Verificado |
| RNF-06 | Accesibilidad básica | axe-core en jsdom ([`accessibility.test.tsx`](../frontend/src/app/accessibility.test.tsx)) y en Chromium con contraste ([`accesibilidad.spec.ts`](../frontend/e2e/accesibilidad.spec.ts)). Foco visible, salto al contenido, foco al cambiar de pantalla y títulos de pestaña. Contraste mínimo de texto 5,58:1 y borde de campos 3,39:1 (minuta E5-04). Estados con texto, no solo color. | Verificado |
| RNF-07 | Consultas acotadas | Paginación obligatoria: 20 por defecto y 100 como máximo; fuera de rango responde 422 ([`ListTicketsTest.php`](../backend/tests/Feature/Tickets/ListTicketsTest.php), [`TicketCommentsTest.php`](../backend/tests/Feature/Tickets/TicketCommentsTest.php), [`TicketActivitiesTest.php`](../backend/tests/Feature/Tickets/TicketActivitiesTest.php)). Sin consultas por fila. El orden es fijo, por fecha e ID: la API no acepta ordenar por otros campos. | Verificado |
| RNF-08 | Privacidad | Datos sintéticos con dominio `demo.test`. Archivos `.env` fuera de Git, con ejemplos sin secretos. La contraseña de demostración sale del `.env` local, y la del recorrido se genera en cada ejecución. Las respuestas no incluyen correos ajenos ([`ListTicketsTest.php`](../backend/tests/Feature/Tickets/ListTicketsTest.php), [`ListAssigneesTest.php`](../backend/tests/Feature/Tickets/ListAssigneesTest.php)). | Verificado |
| RNF-09 | Observabilidad básica | Laravel registra los errores técnicos en `storage/logs`; por defecto, el registro de una excepción no incluye los datos enviados en la solicitud. Los mensajes al cliente no incluyen detalles internos (RF-12). | Parcial: no hay prueba del registro, y el nivel de registro y `APP_DEBUG=false` en producción se definen en E6-02 |

## Pendientes que salen de esta matriz

- **RF-13:** impedir que `DemoSeeder` se ejecute en producción y probarlo.
- **RNF-01:** prueba automática del 419 sin token CSRF. Las cookies `Secure` se definen en E6-02.
- **RNF-03:** instalación desde cero con la interfaz completa (E5-06).
- **RNF-09:** configuración de registro y depuración para producción (E6-02).
- **RF-16:** decidir si el criterio de [Requerimientos](requirements.md) debe nombrar la barra superior en lugar del "menú de su cuenta".
