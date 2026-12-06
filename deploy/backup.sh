#!/usr/bin/env bash
# Nightly encrypted database backup.  crontab:  0 2 * * * /opt/qatar-hms/deploy/backup.sh >> /var/log/hms-backup.log 2>&1
# Needs: a passphrase file (BACKUP_PASS_FILE, default /etc/hms-backup.pass, chmod 600), docker compose project "qatar-hms".
# Optional: BACKUP_DIR, KEEP_DAYS (default 30), OFFSITE_CMD (e.g. 'rclone copy "$OUT" remote:hms-backups/') run after every backup, HEALTHCHECK_URL (pinged on success).
set -euo pipefail
DIR="${BACKUP_DIR:-/var/backups/hms}"; KEEP_DAYS="${KEEP_DAYS:-30}"
PASS_FILE="${BACKUP_PASS_FILE:-/etc/hms-backup.pass}"
[ -r "$PASS_FILE" ] || { echo "backup FAILED: passphrase file $PASS_FILE not found" >&2; exit 1; }
mkdir -p "$DIR"; umask 077
OUT="$DIR/hms-$(date +%F-%H%M).sql.gz.enc"
docker compose -p qatar-hms exec -T db pg_dump -U "${PGUSER:-hms}" --no-owner "${PGDATABASE:-qatar_hms}" | gzip -9 \
  | openssl enc -aes-256-cbc -pbkdf2 -salt -pass "file:$PASS_FILE" > "$OUT"
# verify: the file must decrypt, decompress and contain the schema; an empty or broken backup is worse than none
SIZE=$(stat -c %s "$OUT")
[ "$SIZE" -gt 20000 ] || { echo "backup FAILED: file is only $SIZE bytes" >&2; rm -f "$OUT"; exit 1; }
openssl enc -d -aes-256-cbc -pbkdf2 -pass "file:$PASS_FILE" -in "$OUT" | gunzip | grep -q 'CREATE TABLE "\?auth"\?\.\?"\?users\|CREATE TABLE auth.users' \
  || { echo "backup FAILED: verification found no auth.users table" >&2; rm -f "$OUT"; exit 1; }
find "$DIR" -name 'hms-*.enc' -mtime +"$KEEP_DAYS" -delete
if [ -n "${OFFSITE_CMD:-}" ]; then eval "$OFFSITE_CMD"; fi
[ -z "${HEALTHCHECK_URL:-}" ] || curl -fsS -m 10 "$HEALTHCHECK_URL" >/dev/null || true
echo "backup ok: $OUT ($(du -h "$OUT" | cut -f1))"
