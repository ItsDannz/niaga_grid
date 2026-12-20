#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

CLI="${OPENCODE_BIN:-}"
if [[ -z "$CLI" ]]; then
  if command -v opencode >/dev/null 2>&1; then
    CLI="$(command -v opencode)"
  else
    CLI="$(ls -d "$HOME/.config/ai.opencode.desktop/cli/"*/opencode-cli | sort -V | tail -1)"
  fi
fi

TARGET="${TARGET_EPOCH:-$(date -d 'today 22:40' +%s)}"
NOW="$(date +%s)"
if (( NOW < TARGET )); then
  WAIT=$((TARGET - NOW))
  echo "Menunggu reset: $((WAIT/60)) menit (sampai $(date -d "@$TARGET" '+%H:%M %Z'))"
  sleep "$WAIT"
fi

echo "== frontend =="
"$CLI" run --auto --agent frontend --model opencode-go/deepseek-v4.1-flash#high \
"Baca docs/specs/architecture-essentials.md, docs/specs/design.md, bagian relevan docs/specs/skills.md, dan prompts/m1.md. Selesaikan frontend M1: halaman /, /login, /register, /customer, /seller, komponen UI, auth context + protected route, dan API client. Jangan menambah fitur M2. Jalankan build. Tulis .workflow/execution-frontend.md."

for round in 1 2; do
  echo "== validator (putaran $round) =="
  "$CLI" run --auto --agent validator --model opencode-go/gemini-4-argon#medium \
  "Validasi M1. Baca .workflow/execution-frontend.md dan .workflow/execution-backend.md. Tulis .workflow/review.md."
  if grep -q '^STATUS: PASS' .workflow/review.md; then
    echo "validator PASS"
    break
  fi

  FE=0; BE=0
  grep -q '\[BLOCKING\]\[frontend\]' .workflow/review.md && FE=1
  grep -q '\[BLOCKING\]\[backend\]' .workflow/review.md && BE=1

  if (( FE )); then
    echo "== perbaikan frontend =="
    "$CLI" run --auto --agent frontend --model opencode-go/deepseek-v4.1-flash#high \
    "Baca .workflow/review.md. Perbaiki hanya temuan [BLOCKING][frontend]. Perbarui .workflow/execution-frontend.md."
  fi
  if (( BE )); then
    echo "== perbaikan backend =="
    "$CLI" run --auto --agent backend --model opencode-go/deepseek-v4.1-flash#high \
    "Baca .workflow/review.md. Perbaiki hanya temuan [BLOCKING][backend]. Perbarui .workflow/execution-backend.md."
  fi
  if (( !FE && !BE )); then
    echo "Tidak ada tag BLOCKING; berhenti agar tidak mengulang tanpa arah." >&2
    break
  fi
done

if grep -q '^STATUS: PASS' .workflow/review.md; then
  echo "== qa =="
  "$CLI" run --auto --agent qa --model opencode-go/gemini-4-argon#medium \
  "Audit kualitas M1. Tulis .workflow/qa.md."
else
  echo "M1 belum PASS. Lihat .workflow/review.md" >&2
  exit 1
fi

echo "M1 selesai."
