# Requerimientos del MVP

Estado: línea base revisada y aprobada por el responsable del proyecto el 2026-12-01 (E0-02). Qué implementa y qué comprueba cada requisito está en la [Matriz de evidencia](evidence.md) (revisada el 2026-12-03). Cualquier cambio posterior debe reflejarse también en el modelo de datos y en los criterios de aceptación antes de programar.

## Objetivo y alcance

Centralizar solicitudes internas de soporte e incidencias, permitir su atención por un responsable y conservar su seguimiento desde la creación hasta la resolución.

El MVP cubre autenticación, permisos, tickets, comentarios, búsqueda, filtros, un historial operativo básico y una interfaz en español o inglés según la preferencia de cada usuario. No incluye registro público, recuperación de contraseña por correo, eliminación de tickets, edición o eliminación de comentarios, dashboard, notificaciones, adjuntos, categorías, auditoría avanzada, métricas de atención, administración avanzada de usuarios ni exportaciones.

## Actores y permisos

Cada cuenta tiene exactamente un rol. Un agente o administrador también puede crear solicitudes propias. Los permisos se suman según su relación con el ticket, pero las operaciones de atención del agente requieren que sea el responsable asignado.

| Operación | Usuario | Agente | Administrador |
| --- | --- | --- | --- |
| Crear tickets | Sí | Sí | Sí |
| Consultar tickets propios | Sí | Sí | Sí |
| Consultar tickets asignados | No aplicable | Sí | Sí |
| Consultar todos los tickets | No | No | Sí |
| Comentar en tickets no resueltos | Propios | Propios o asignados | Todos |
| Asignar o reasignar | No | No | Sí |
| Cambiar prioridad | No | No | Sí |
| Avanzar estado | No | Asignados | Todos |
| Devolver a abierto un ticket en progreso | No | No | Sí |
| Reabrir tickets resueltos | No | No | Sí |
| Consultar historial básico | No | No | Sí |
| Elegir su idioma de trabajo | Sí | Sí | Sí |

No hay permisos de administración de usuarios expuestos por el MVP. Los controles deben aplicarse en el backend, incluido el filtrado de listados.

## Requerimientos funcionales y aceptación

| ID | Requerimiento | Criterio de aceptación |
| --- | --- | --- |
| RF-01 | Iniciar y cerrar sesión | Una cuenta válida accede; credenciales inválidas no crean sesión; el cierre invalida la sesión. Una solicitud sin sesión a un recurso protegido devuelve 401. |
| RF-02 | Autorizar por rol y recurso | Un solicitante no puede listar ni abrir tickets ajenos; un agente solo ve propios y asignados; el administrador ve todos. Las escrituras respetan la matriz. |
| RF-03 | Crear tickets | Un usuario autenticado envía título y descripción válidos; el servidor fija autor, estado abierto, prioridad media y responsable nulo. |
| RF-04 | Listar tickets | El resultado es paginado, tiene orden determinista e incluye únicamente recursos visibles para la cuenta. |
| RF-05 | Consultar detalle | Se muestran título, descripción, estado, prioridad, responsable y comentarios autorizados. Un identificador ajeno no expone datos. |
| RF-06 | Gestionar estados | El responsable o administrador aplica transiciones permitidas; una transición inválida no cambia datos ni genera actividad de éxito. |
| RF-07 | Gestionar prioridades | Solo el administrador cambia entre baja, media y alta; se conserva el cambio en el historial. |
| RF-08 | Asignar responsables | Solo el administrador asigna a una cuenta agente o administradora existente; no se acepta un usuario solicitante como responsable. |
| RF-09 | Comentar | Una cuenta autorizada agrega texto a un ticket no resuelto; el autor proviene de la sesión y el comentario persiste. |
| RF-10 | Buscar y filtrar | Se puede buscar por ID exacto o coincidencia en título/descripción y combinar filtros de estado, prioridad y responsable. La visibilidad se aplica antes de paginar. |
| RF-11 | Validar entradas | El frontend muestra errores de formulario; el backend rechaza datos inválidos incluso si se omite el frontend y responde con errores por campo. |
| RF-12 | Manejar errores | La interfaz distingue falta de sesión, acceso denegado, recurso inexistente, validación y error inesperado sin mostrar detalles internos. |
| RF-13 | Ofrecer datos de demostración | Los seeders generan cuentas de los tres roles y tickets sintéticos con relaciones válidas, únicamente mediante ejecución explícita en entorno no productivo. |
| RF-14 | Mostrar historial básico | El administrador consulta creación y cambios de asignación, prioridad y estado, con actor, fecha y valores relevantes. |
| RF-15 | Adaptar la interfaz | Login, listado, formulario y detalle funcionan en móvil y escritorio sin impedir acciones por desbordamientos o controles inaccesibles. |
| RF-16 | Elegir el idioma de la interfaz | La aplicación se muestra en español por defecto. Cada usuario autenticado puede cambiar a inglés con el selector de idioma de la barra superior (en el celular, dentro del menú); la preferencia se guarda en su cuenta y se aplica en cada inicio de sesión, incluidos los mensajes de validación y error del servidor. |

## Requerimientos no funcionales

| ID | Requerimiento | Verificación prevista |
| --- | --- | --- |
| RNF-01 | Seguridad de sesión y datos | Hash de contraseñas mediante Laravel, CSRF activo, cookies adecuadas y pruebas de acceso por recurso. |
| RNF-02 | Mantenibilidad | Separación frontend/backend, validaciones y Policies identificables y cambios acotados. |
| RNF-03 | Reproducibilidad | Instalación desde un clon limpio con Docker Compose y documentación comprobada. |
| RNF-04 | Calidad automatizada | Pruebas de autenticación, permisos, reglas, persistencia y un recorrido integral. |
| RNF-05 | Consistencia | Cambios de ticket e historial atómicos. Una modificación basada en una versión desactualizada del ticket se rechaza con 409 y no cambia datos (DEC-011). |
| RNF-06 | Accesibilidad básica | Formularios con etiquetas, foco visible, navegación por teclado y mensajes comprensibles sin depender solo del color. |
| RNF-07 | Consultas acotadas | Paginación obligatoria, tamaño máximo por página y ordenación mediante campos permitidos. No se fija una promesa de rendimiento sin mediciones. |
| RNF-08 | Privacidad | Datos sintéticos, secretos fuera de Git y ausencia de información personal ajena al producto. |
| RNF-09 | Observabilidad básica | Errores técnicos registrados en servidor, sin credenciales ni contenido sensible en logs. |

## Reglas de negocio

- **RN-01:** cada ticket tiene un solicitante inmutable obtenido de la sesión.
- **RN-02:** la creación fija estado `open`, prioridad `medium` y responsable nulo. El formulario inicial no permite elegir autor, prioridad o estado.
- **RN-03:** solo el administrador asigna o reasigna; la cuenta destino debe ser agente o administradora.
- **RN-04:** las transiciones normales son `open → in_progress → resolved`. No se resuelve directamente un ticket abierto. Entrar a `in_progress` o `resolved` requiere responsable. Solo el administrador puede devolver un ticket de `in_progress` a `open`, por ejemplo ante una asignación errónea; se conserva el responsable y luego puede quitarse según RN-06.
- **RN-05:** solo el administrador reabre mediante `resolved → open`. Se conserva el responsable y se limpia `resolved_at`.
- **RN-06:** no se modifica la asignación de un ticket resuelto sin reabrirlo. Se puede quitar el responsable de un ticket abierto; no de uno en progreso.
- **RN-07:** resolver establece `resolved_at`; volver a abierto lo deja nulo. La fecha no se recibe del cliente.
- **RN-08:** los comentarios son texto plano, sin HTML interpretado; no se agregan a tickets resueltos ni se editan o eliminan.
- **RN-09:** título: entre 5 y 150 caracteres; descripción: entre 10 y 10 000; comentario: entre 1 y 5 000. No se acepta contenido compuesto solo por espacios. Los límites serán iguales en frontend y backend.
- **RN-10:** los eventos del historial los genera el servidor. Las modificaciones de asignación, estado o prioridad y su actividad se guardan en una misma transacción; un envío sin cambio efectivo no genera un evento de modificación.
- **RN-11:** el MVP no elimina tickets, comentarios, actividades ni cuentas desde la aplicación. No incluye edición de título o descripción después de crear el ticket.
- **RN-12:** el agente pierde acceso por asignación al ser reasignado el ticket, salvo que sea su solicitante. El permiso se comprueba en cada solicitud.
- **RN-13:** las fechas se almacenan en UTC y se muestran en la zona horaria `America/Santiago`, indicada en la interfaz. La API entrega fechas en formato ISO 8601 con su desfase. No hay un plazo de resolución automático.
- **RN-14:** listados y comentarios se paginan. Propuesta inicial: 20 registros por página y máximo 100; orden de tickets por creación descendente e ID descendente como desempate.
- **RN-15:** los idiomas admitidos son `es` (predeterminado) y `en`. Una cuenta nueva usa `es`. Antes de iniciar sesión la interfaz se muestra en español; después prevalece la preferencia guardada en la cuenta. El contenido escrito por los usuarios (títulos, descripciones y comentarios) no se traduce.

Los valores técnicos serán `user`, `agent`, `admin`; `open`, `in_progress`, `resolved`; y `low`, `medium`, `high`. Las etiquetas visibles se muestran en el idioma elegido.

## Historias de usuario

| ID | Historia | Aceptación vinculada |
| --- | --- | --- |
| HU-01 | Como usuario, quiero iniciar sesión para acceder a mis solicitudes. | RF-01, RF-02 |
| HU-02 | Como solicitante, quiero describir una incidencia para registrar un ticket. | RF-03, RF-11; RN-01, RN-02, RN-09 |
| HU-03 | Como solicitante, quiero encontrar y revisar mis tickets para conocer su avance. | RF-04, RF-05, RF-10 |
| HU-04 | Como participante autorizado, quiero comentar para aportar información durante la atención. | RF-09; RN-08 |
| HU-05 | Como administrador, quiero priorizar y asignar tickets para organizar su atención. | RF-07, RF-08; RN-03, RN-06 |
| HU-06 | Como agente, quiero atender mis tickets asignados y resolverlos. | RF-06; RN-04, RN-07, RN-12 |
| HU-07 | Como administrador, quiero revisar cambios y reabrir una solicitud cuando requiera nueva atención. | RF-14; RN-05, RN-10 |
| HU-08 | Como usuario, quiero trabajar en español o en inglés para usar la aplicación en el idioma que prefiero. | RF-16; RN-15 |

## Restricciones y supuestos

- Una organización y una base de datos; no hay multiempresa ni equipos con permisos independientes.
- No hay registro público. Las cuentas de demostración se aprovisionan con seeders. El alta de cuentas reales y la recuperación de acceso requieren una decisión antes de uso real.
- El calendario de cuatro semanas es orientativo y se ajusta por complejidad real.
- No se incorporan Redis, colas, Kubernetes o microservicios al MVP.
- No hay SLA, volumen de producción ni disponibilidad prometida.
- Las versiones están definidas en DEC-009; su compatibilidad se verificó desde un clon limpio en E1-06 y E5-06a.
- El criterio sobre recurso ajeno será devolver 404 para evitar revelar su existencia; una operación prohibida sobre un recurso visible devuelve 403. El contrato detallado está en [API](api.md).
