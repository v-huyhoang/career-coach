# syntax=docker/dockerfile:1.7

FROM node:22-bookworm-slim AS frontend
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY src ./src
COPY resources ./resources
COPY vite.config.js tsconfig.json ./
RUN npm run build

FROM composer:2 AS php_dependencies
WORKDIR /app
COPY composer.json composer.lock ./
RUN composer install \
    --no-dev \
    --no-interaction \
    --no-scripts \
    --prefer-dist \
    --optimize-autoloader

FROM php:8.4-apache-bookworm AS base
ENV APACHE_DOCUMENT_ROOT=/var/www/html/public
WORKDIR /var/www/html

RUN apt-get update \
    && apt-get install -y --no-install-recommends libicu-dev libpq-dev libzip-dev \
    && docker-php-ext-install -j$(nproc) bcmath intl opcache pdo_pgsql zip \
    && a2enmod rewrite headers \
    && sed -ri 's!/var/www/html!${APACHE_DOCUMENT_ROOT}!g' /etc/apache2/sites-available/*.conf \
    && sed -ri 's!/var/www/!${APACHE_DOCUMENT_ROOT}!g' /etc/apache2/apache2.conf /etc/apache2/conf-available/*.conf \
    && rm -rf /var/lib/apt/lists/*

COPY . .
COPY --from=php_dependencies /app/vendor ./vendor
COPY --from=frontend /app/public/build ./public/build
COPY docker/cloud-run-entrypoint.sh /usr/local/bin/cloud-run-entrypoint

RUN chmod +x /usr/local/bin/cloud-run-entrypoint \
    && mkdir -p storage/framework/cache/data storage/framework/sessions storage/framework/views storage/logs bootstrap/cache \
    && chown -R www-data:www-data storage bootstrap/cache

FROM base AS development
ENV APP_ENV=local APP_DEBUG=true
CMD ["php", "artisan", "serve", "--host=0.0.0.0", "--port=8000"]

FROM base AS production
ENV APP_ENV=production APP_DEBUG=false PORT=8080
EXPOSE 8080
ENTRYPOINT ["cloud-run-entrypoint"]
CMD ["apache2-foreground"]
