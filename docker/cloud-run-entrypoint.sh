#!/bin/sh
set -eu

runtime_port="${PORT:-8080}"
rm -f public/hot
sed -ri "s/^Listen [0-9]+/Listen ${runtime_port}/" /etc/apache2/ports.conf
sed -ri "s/<VirtualHost \*:[0-9]+>/<VirtualHost *:${runtime_port}>/" /etc/apache2/sites-available/*.conf

php artisan package:discover --ansi
php artisan config:cache
php artisan route:cache
php artisan view:cache

exec "$@"
