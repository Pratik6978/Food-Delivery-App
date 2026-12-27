#!/bin/sh
set -eu

: "${PORT:=10000}"
: "${ACCOUNT_SERVICE_URL:?ACCOUNT_SERVICE_URL is required}"
: "${ORDER_SERVICE_URL:?ORDER_SERVICE_URL is required}"
: "${PAYMENT_SERVICE_URL:?PAYMENT_SERVICE_URL is required}"
: "${RESTAURANT_SERVICE_URL:?RESTAURANT_SERVICE_URL is required}"

envsubst '${PORT} ${ACCOUNT_SERVICE_URL} ${ORDER_SERVICE_URL} ${PAYMENT_SERVICE_URL} ${RESTAURANT_SERVICE_URL}' \
    < /etc/nginx/nginx.conf.template \
    > /etc/nginx/conf.d/default.conf

exec nginx -g 'daemon off;'
