#!/bin/sh
set -eu

if [ -n "${DATABASE_URL:-}" ]; then
    export SPRING_DATASOURCE_URL="jdbc:${DATABASE_URL}"
    export SPRING_DATASOURCE_USERNAME="${DATABASE_USER:?DATABASE_USER is required}"
    export SPRING_DATASOURCE_PASSWORD="${DATABASE_PASSWORD:?DATABASE_PASSWORD is required}"
fi

exec java -jar /app/app.jar
