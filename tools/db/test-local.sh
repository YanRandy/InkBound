#!/usr/bin/env bash
# Teste les migrations, le seed et les tests pgTAP sur un PostgreSQL 15+ jetable, SANS Docker.
# Avec Docker, préférer : supabase db reset && supabase test db
#
# Usage : tools/db/test-local.sh [chemin/vers/pgtap.sql]
#   PG_BIN=/usr/lib/postgresql/16/bin par défaut.
#   pgtap.sql : construit depuis https://github.com/theory/pgtap (sql/pgtap.sql.in, __VERSION__ → 1.3).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
PG_BIN="${PG_BIN:-/usr/lib/postgresql/16/bin}"
PGTAP="${1:-/tmp/pgtap.sql}"
DATA="$(mktemp -d)"
PORT="${PGPORT_TEST:-54329}"
RUN=()
# initdb refuse root : on passe par l'utilisateur postgres si besoin.
if [ "$(id -u)" = 0 ]; then
  chown postgres "$DATA"
  RUN=(su postgres -c)
  q() { printf '%q ' "$@"; }
else
  q() { "$@"; }
fi
run() { if [ ${#RUN[@]} -gt 0 ]; then "${RUN[@]}" "$(q "$@")"; else "$@"; fi; }

cleanup() { run "$PG_BIN/pg_ctl" -D "$DATA" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$DATA"; }
trap cleanup EXIT

run "$PG_BIN/initdb" -D "$DATA" -U postgres -A trust >/dev/null
run "$PG_BIN/pg_ctl" -D "$DATA" -o "-p $PORT -k /tmp -c listen_addresses=''" -w start >/dev/null

PSQL=(psql -h /tmp -p "$PORT" -U postgres -d postgres -v ON_ERROR_STOP=1 -q)
"${PSQL[@]}" -c 'create extension if not exists pgcrypto schema public;' >/dev/null
"${PSQL[@]}" -f "$ROOT/tools/db/supabase-stub.sql" >/dev/null
# pgcrypto attendu dans le schéma « extensions » (comme sur Supabase).
"${PSQL[@]}" -c 'drop extension pgcrypto; create extension pgcrypto schema extensions;' >/dev/null

for f in "$ROOT"/supabase/migrations/*.sql; do
  echo "migration  $(basename "$f")"
  "${PSQL[@]}" -f "$f" >/dev/null
done
echo "seed       supabase/seed.sql"
"${PSQL[@]}" -f "$ROOT/supabase/seed.sql" >/dev/null

"${PSQL[@]}" -f "$PGTAP" >/dev/null 2>&1
FAIL=0
for t in "$ROOT"/supabase/tests/*.sql; do
  echo "test       $(basename "$t")"
  OUT="$("${PSQL[@]}" -X -A -t -f "$t" 2>&1)" || FAIL=1
  echo "$OUT" | grep -E "^(not ok|# )|ERROR|psql:" || true
  echo "$OUT" | grep -qE '^not ok|ERROR' && FAIL=1
  echo "           $(echo "$OUT" | grep -c '^ok') ok, $(echo "$OUT" | grep -c '^not ok') en échec"
done
exit $FAIL
