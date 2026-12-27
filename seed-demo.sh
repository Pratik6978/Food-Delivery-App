#!/bin/sh
set -eu

: "${DATABASE_URL:?DATABASE_URL is required}"

existing_restaurants="$(psql "$DATABASE_URL" --no-psqlrc --tuples-only --no-align \
    --command 'SELECT COUNT(*) FROM restaurants')"

if [ "$existing_restaurants" = "0" ]; then
    psql "$DATABASE_URL" --no-psqlrc --set ON_ERROR_STOP=1 \
        --single-transaction --file /app/seed-restaurants.sql
fi
