# Imagen de desarrollo del backend (DEC-004, DEC-009). No es una imagen de producción.
FROM php:8.5-fpm

# Bibliotecas del sistema que necesitan las extensiones de PHP.
RUN apt-get update \
    && apt-get install -y --no-install-recommends git unzip libicu-dev libzip-dev \
    && rm -rf /var/lib/apt/lists/*

# Extensiones: MySQL, bcmath (laravel-lang), intl (idiomas y formatos) y zip (Composer).
# OPcache viene incluido en PHP 8.5 y no se instala por separado.
RUN docker-php-ext-install pdo_mysql bcmath intl zip

# PCOV mide la cobertura de las pruebas (ver docs/testing.md). Solo para desarrollo.
RUN pecl install pcov && docker-php-ext-enable pcov

# Composer desde su imagen oficial.
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

COPY docker/php/conf.d/dev.ini /usr/local/etc/php/conf.d/zz-dev.ini

WORKDIR /var/www/html
