#!/usr/bin/env bash
set -euo pipefail

POSTGRES_NAME="fp-postgres"
MAILPIT_NAME="fp-mailpit"
REMOVE="${1:-}"

log() { printf '\033[1;34m[services-down]\033[0m %s\n' "$1"; }

if ! command -v podman >/dev/null 2>&1; then
  echo "podman tidak ditemukan." >&2
  exit 1
fi

if [ "$REMOVE" != "" ] && [ "$REMOVE" != "--remove" ]; then
  echo "Argumen tidak dikenal: $REMOVE (pakai --remove untuk menghapus container)." >&2
  exit 1
fi

for name in "$POSTGRES_NAME" "$MAILPIT_NAME"; do
  if podman container exists "$name" 2>/dev/null; then
    running="$(podman inspect -f '{{.State.Running}}' "$name" 2>/dev/null || echo false)"
    if [ "$running" = "true" ]; then
      log "Menghentikan container $name ..."
      podman stop "$name" >/dev/null
    else
      log "Container $name sudah berhenti."
    fi
    if [ "$REMOVE" = "--remove" ]; then
      log "Menghapus container $name ..."
      podman rm "$name" >/dev/null
    fi
  else
    log "Container $name tidak ada; lewati."
  fi
done

log "Selesai."
