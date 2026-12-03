# Reglas del proyecto (prevalecen sobre las guías generadas por Boost)

- Las reglas de `AGENTS.md` en la raíz del repositorio prevalecen ante cualquier conflicto con estas guías.
- PHP, Composer y Artisan se ejecutan dentro del contenedor, desde la raíz del repositorio: `docker compose exec backend php artisan ...`, `docker compose exec backend composer ...` y `docker compose exec backend vendor/bin/pint ...`. No usar el PHP instalado en el equipo.
- Las pruebas usan la base `tickets_test`, fijada en `phpunit.xml`. No eliminar `tests/Feature/TestDatabaseTest.php` ni ejecutar operaciones destructivas contra la base `tickets`.
- La documentación de `docs/` se actualiza con cada cambio de comportamiento o configuración, como exige `AGENTS.md`.
- La interfaz es una SPA independiente en `frontend/`. Laravel no compila assets ni usa el manifiesto de Vite.
- El destino de despliegue no está decidido (etapa E6). No proponer Laravel Cloud ni otro proveedor sin aprobación.
- Proponer cada tarea y obtener aprobación antes de crear código o instalar dependencias. Los commits los realiza el responsable del proyecto.
