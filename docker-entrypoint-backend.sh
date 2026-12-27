#!/bin/sh
set -eu

if [ -n "${DATABASE_URL:-}" ]; then
    case "$DATABASE_URL" in
        postgresql://*|postgres://*)
            database_location="${DATABASE_URL#*://}"
            ;;
        *)
            printf '%s\n' "DATABASE_URL must use postgresql:// or postgres://" >&2
            exit 1
            ;;
    esac

    case "$database_location" in
        *@*)
            database_location="${database_location#*@}"
            ;;
        *)
            printf '%s\n' "DATABASE_URL must include database credentials" >&2
            exit 1
            ;;
    esac

    export SPRING_DATASOURCE_URL="jdbc:postgresql://${database_location}"
    export SPRING_DATASOURCE_USERNAME="${DATABASE_USER:?DATABASE_USER is required}"
    export SPRING_DATASOURCE_PASSWORD="${DATABASE_PASSWORD:?DATABASE_PASSWORD is required}"
fi

exec java -jar /app/app.jar
