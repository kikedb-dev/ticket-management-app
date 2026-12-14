# Instrucciones de ingeniería

## Alcance y estado

- Este repositorio contiene una aplicación independiente de gestión de tickets. Consultar `README.md` y `docs/` antes de modificarlo.
- La etapa actual es documental. No presentar decisiones o propuestas como código implementado o verificado.
- Implementar únicamente el alcance autorizado. Proponer y obtener aprobación para cada tarea antes de crear código o instalar dependencias.
- Antes de implementar, indicar requerimientos afectados, criterios de aceptación, enfoque técnico y archivos previstos.
- No añadir funcionalidades posteriores al MVP sin aprobación explícita.

## Organización y convenciones

- Mantener el backend en `backend/`, el frontend en `frontend/` y la infraestructura en `docker/` y archivos de orquestación de la raíz.
- Crear `scripts/` y `.github/workflows/` solo cuando exista una necesidad concreta.
- No crear carpetas vacías para reproducir un árbol objetivo.
- Usar identificadores de código en inglés y documentación pública en español. Mantener un estilo consistente con los formateadores que se adopten.
- Priorizar cambios pequeños y legibles. No agregar abstracciones, bibliotecas o servicios sin una necesidad documentada.

## Laravel

- Mantener controladores acotados: recibir la solicitud, delegar la operación y devolver la respuesta.
- Usar Form Requests para validación y Policies para autorización por recurso.
- Usar Eloquent y API Resources; no exponer atributos internos o sensibles de los modelos.
- Usar enums para roles, estados y prioridades y transacciones para modificaciones con historial asociado.
- Introducir Actions cuando una operación de negocio coordine varias reglas o escrituras. No crear capas vacías ni repositorios genéricos sobre Eloquent.
- No aceptar desde el cliente el autor autenticado ni campos fuera de la lista permitida.
- Mantener migraciones, factories y seeders coherentes con las reglas del dominio.
- Instalar Laravel Boost como dependencia de desarrollo en la etapa del backend y revisar sus archivos generados antes de incorporarlos.
- Las guías y skills que genera Boost en `backend/` complementan este archivo; ante un conflicto, prevalece este `AGENTS.md`. Las reglas propias del proyecto para Boost se mantienen en `backend/.ai/guidelines/`.

## React y TypeScript

- Organizar el código por funcionalidades en `src/features/`; compartir componentes y hooks cuando exista reutilización real.
- Usar componentes funcionales, hooks y tipos explícitos en límites de datos. Evitar `any` sin una justificación concreta.
- Centralizar el transporte HTTP y el tratamiento común de errores.
- Modelar estados de carga, vacío, error, sesión expirada y envío de formularios.
- Validar formularios para mejorar la interacción, manteniendo al backend como autoridad de validación.
- Los controles de rutas y botones no sustituyen autorización del servidor.
- Mantener HTML semántico, etiquetas de formularios, navegación por teclado y diseño responsive.
- Usar Context7 como apoyo documental cuando esté configurado; contrastar las APIs con las versiones instaladas.

## Seguridad

- Utilizar la autenticación de Laravel y Sanctum; no implementar algoritmos propios de contraseñas o tokens.
- Aplicar permisos tanto a consultas de listados como a operaciones sobre recursos individuales.
- Preservar CSRF y configurar CORS explícitamente cuando corresponda. No almacenar tokens de sesión en almacenamiento del navegador.
- No versionar credenciales, archivos `.env`, registros, volcados ni datos reales. Los ejemplos usarán marcadores sin secretos.
- Tratar las variables `VITE_` como públicas. Nunca colocar secretos en ellas.
- Mantener Boost y otras herramientas con acceso al entorno restringidos al desarrollo. No conectarlos a bases de producción.
- Revisar consultas, ordenación y campos modificables mediante listas permitidas; evitar SQL construido con entradas sin parametrizar.
- No devolver trazas, consultas SQL o detalles internos en respuestas públicas de error.

## Pruebas y revisión

- Añadir pruebas de reglas de negocio, autorización y validación al implementar funcionalidades críticas.
- Verificar aislamiento entre solicitantes y acceso de agentes antes de considerar terminados listados o endpoints.
- Ejecutar las comprobaciones disponibles y registrar resultados reales, limitaciones y fallos. No afirmar pruebas que no se ejecutaron.
- Usar una base de pruebas independiente. No ejecutar operaciones destructivas contra datos de desarrollo o producción.
- Revisar el diff por cambios ajenos al alcance, secretos y documentación desactualizada.

## Documentación pública

- Mantener trazabilidad entre requerimientos, criterios de aceptación, implementación y pruebas.
- Actualizar documentos afectados con cada cambio de comportamiento o configuración.
- Distinguir estado propuesto, implementado y verificado. No inventar clientes, usuarios reales, resultados ni métricas.
- Mantener fuera del repositorio notas personales, prompts privados e información confidencial.
- Registrar decisiones relevantes en `docs/decisions.md` sin burocracia innecesaria.
- Verificar versiones y compatibilidad mediante el entorno y fuentes oficiales antes de fijar dependencias.

## Git

- El trabajo se integra con commits directos en la rama `develop`. No se crean pull requests.
- Solo el responsable del proyecto realiza los commits. Los asistentes no ejecutan commits, pushes, merges ni crean pull requests, y no publican nada sin autorización explícita.
- Al terminar cada tarea, revisar los cambios con Git, dejarlos sin confirmar y entregar el título y el detalle del commit propuesto, en español y en formato Conventional Commits, acordes al contenido real.
- No inicializar Git ni configurar remotos como efecto secundario de otra tarea.
- No alterar fechas ni fabricar actividad. No descartar cambios existentes que no pertenezcan a la tarea.
