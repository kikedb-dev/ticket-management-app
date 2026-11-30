#!/bin/sh
# Crea la base exclusiva para pruebas y da permisos al usuario de la aplicación.
# MySQL ejecuta este script solo la primera vez, cuando el volumen de datos está vacío.
set -e

mysql --user=root --password="$MYSQL_ROOT_PASSWORD" <<SQL
CREATE DATABASE IF NOT EXISTS \`${MYSQL_TEST_DATABASE}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
GRANT ALL PRIVILEGES ON \`${MYSQL_TEST_DATABASE}\`.* TO '${MYSQL_USER}'@'%';
FLUSH PRIVILEGES;
SQL
