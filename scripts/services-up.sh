#!/usr/bin/env bash
set -euo pipefail

POSTGRES_IMAGE="docker.io/library/postgres:16"
MAILPIT_IMAGE="docker.io/axllent/mailpit:v1.34"
POSTGRES_NAME="fp-postgres"
MAILPIT_NAME="fp-mailpit"
POSTGRES_PORT=5432
MAILPIT_SMTP_PORT=1025
MAILPIT_UI_PORT=8025
DEV_DB="ecommerce_dev"
TEST_DB="ecommerce_test"
DB_USER="postgres"
DB_PASSWORD="postgres"

log() { printf '\033[1;34m[services-up]\033[0m %s\n' "$1"; }

if ! command -v podman >/dev/null 2>&1; then
  echo "podman tidak ditemukan. Pasang Podman rootless terlebih dahulu." >&2
  exit 1
fi

if podman container exists "$POSTGRES_NAME" 2>/dev/null; then
  log "Container $POSTGRES_NAME sudah ada; memastikan berjalan..."
  podman start "$POSTGRES_NAME" >/dev/null 2>&1 || true
else
  log "Menjalankan PostgreSQL 16 (${POSTGRES_IMAGE}) di 127.0.0.1:${POSTGRES_PORT} ..."
  podman run -d --name "$POSTGRES_NAME" \
    -e POSTGRES_USER="$DB_USER" \
    -e POSTGRES_PASSWORD="$DB_PASSWORD" \
    -p "127.0.0.1:${POSTGRES_PORT}:5432" \
    "$POSTGRES_IMAGE"
fi

if podman container exists "$MAILPIT_NAME" 2>/dev/null; then
  log "Container $MAILPIT_NAME sudah ada; memastikan berjalan..."
  podman start "$MAILPIT_NAME" >/dev/null 2>&1 || true
else
  log "Menjalankan Mailpit (${MAILPIT_IMAGE}) di 127.0.0.1:${MAILPIT_SMTP_PORT} (SMTP) dan 127.0.0.1:${MAILPIT_UI_PORT} (UI) ..."
  podman run -d --name "$MAILPIT_NAME" \
    -p "127.0.0.1:${MAILPIT_SMTP_PORT}:1025" \
    -p "127.0.0.1:${MAILPIT_UI_PORT}:8025" \
    "$MAILPIT_IMAGE"
fi

log "Menunggu PostgreSQL siap..."
ready=false
for _ in $(seq 1 30); do
  if podman exec "$POSTGRES_NAME" pg_isready -U "$DB_USER" >/dev/null 2>&1; then
    ready=true
    break
  fi
  sleep 1
done

if [ "$ready" != "true" ]; then
  echo "PostgreSQL tidak siap dalam 30 detik." >&2
  podman logs "$POSTGRES_NAME" 2>&1 | tail -n 20 >&2
  exit 1
fi

for db in "$DEV_DB" "$TEST_DB"; do
  if podman exec "$POSTGRES_NAME" psql -U "$DB_USER" -tAc "SELECT 1 FROM pg_database WHERE datname = '$db'" | grep -q 1; then
    log "Database $db sudah ada."
  else
    log "Membuat database $db ..."
    podman exec "$POSTGRES_NAME" createdb -U "$DB_USER" "$db"
  fi
done

log "Siap:"
log "  PostgreSQL  : 127.0.0.1:${POSTGRES_PORT} (${DEV_DB}, ${TEST_DB})"
log "  Mailpit SMTP: 127.0.0.1:${MAILPIT_SMTP_PORT}"
log "  Mailpit UI  : http://127.0.0.1:${MAILPIT_UI_PORT}"
podman ps --filter "name=${POSTGRES_NAME}" --filter "name=${MAILPIT_NAME}" \
  --format 'table {{.Names}}\t{{.Status}}\t{{.Ports}}'
