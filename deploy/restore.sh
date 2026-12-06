#!/usr/bin/env bash
# Restore an encrypted backup made by backup.sh.
#   ./deploy/restore.sh /var/backups/hms/hms-2026-12-01-0200.sql.gz.enc            -> restores into a throw-away database "hms_restore_test" and prints row counts (monthly drill, touches nothing live)
#   ./deploy/restore.sh FILE --live                                                  -> REPLACES the live database (asks you to type the database name; stops the app first)
set -euo pipefail
FILE="${1:?usage: restore.sh BACKUP_FILE [--live]}"; MODE="${2:-test}"
PASS_FILE="${BACKUP_PASS_FILE:-/etc/hms-backup.pass}"; DB="${PGDATABASE:-qatar_hms}"; U="${PGUSER:-hms}"
dc() { docker compose -p qatar-hms "$@"; }
dump() { openssl enc -d -aes-256-cbc -pbkdf2 -pass "file:$PASS_FILE" -in "$FILE" | gunzip; }
if [ "$MODE" = "--live" ]; then
  read -r -p "This DELETES the current '$DB' data and loads $FILE. Type the database name to continue: " ans
  [ "$ans" = "$DB" ] || { echo "cancelled"; exit 1; }
  echo "Taking a safety backup of the current state first..."; "$(dirname "$0")/backup.sh"
  dc stop app
  dc exec -T db psql -U "$U" -d postgres -v ON_ERROR_STOP=1 -c "DROP DATABASE IF EXISTS \"$DB\" WITH (FORCE)" -c "CREATE DATABASE \"$DB\" OWNER \"$U\""
  dump | dc exec -T db psql -U "$U" -d "$DB" -v ON_ERROR_STOP=1 -q >/dev/null
  dc start app; echo "restored into $DB; app restarted (it runs the schema upgrade on start)."
else
  T=hms_restore_test
  dc exec -T db psql -U "$U" -d postgres -q -c "DROP DATABASE IF EXISTS $T WITH (FORCE)" -c "CREATE DATABASE $T OWNER \"$U\""
  dump | dc exec -T db psql -U "$U" -d "$T" -v ON_ERROR_STOP=1 -q >/dev/null
  echo "Restore test OK. Row counts in the restored copy:"
  dc exec -T db psql -U "$U" -d "$T" -At -c "SELECT 'patients', count(*) FROM mpi.patients UNION ALL SELECT 'visits', count(*) FROM scheduling.visits UNION ALL SELECT 'invoices', count(*) FROM billing.invoices UNION ALL SELECT 'audit_log', count(*) FROM admin.audit_log" 2>&1 || true
  dc exec -T db psql -U "$U" -d postgres -q -c "DROP DATABASE $T WITH (FORCE)"
fi
