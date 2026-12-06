# Qatar HMS: operations runbook

## Daily / weekly
| What | How |
|---|---|
| Is it up? | `curl https://hms.yourcentre.qa/api/ready` returns `{"ok":true}`. Point UptimeRobot / any monitor at it (it also fails if the database is behind the code). |
| Logs | `docker compose -p qatar-hms logs -f app`. One JSON line per API call (`id` = request id, also shown to users on errors as `request_id`; no query strings or patient data). Logs rotate (5 x 20 MB). |
| Backups ran? | `ls -lh /var/backups/hms` (a new file every night) and `/var/log/hms-backup.log`. The script verifies each file and fails loudly if it is empty or unreadable. |
| Audit log | Reports → Audit Log; "Verify chain" proves nothing was edited or deleted. |

## Backup and restore
1. One-time: `openssl rand -base64 32 > /etc/hms-backup.pass && chmod 600 /etc/hms-backup.pass`. **Keep a copy of this passphrase somewhere else** (password manager); without it the backups cannot be opened.
2. Cron: `0 2 * * * /opt/qatar-hms/deploy/backup.sh >> /var/log/hms-backup.log 2>&1`. Set `OFFSITE_CMD='rclone copy "$OUT" remote:hms-backups/'` so a copy leaves the server (a backup on the same disk is not a backup).
3. **Monthly drill (5 minutes):** `deploy/restore.sh /var/backups/hms/<latest>.sql.gz.enc` restores into a throw-away database, prints row counts, deletes it. Live data is not touched.
4. Disaster: `deploy/restore.sh FILE --live` (types-the-name confirmation, takes a safety backup first, restarts the app).

## Updating to a new version
1. `deploy/backup.sh` (always first).
2. `git pull && docker compose -f docker-compose.yml -f deploy/docker-compose.prod.yml up -d --build`.
3. The container runs `node src/upgrade.js` at start: it **adds** new tables / columns / indexes / permissions and gives new permissions to the default roles. It never drops or changes existing data and never re-adds a permission you removed from a role. Check `docker compose logs app | grep Upgrade`. Manual: `docker compose exec app node src/upgrade.js`.
4. `docker compose exec app node scripts/prod-check.js` should print only PASS.
5. Rollback: restore the backup from step 1 and start the previous image (`git checkout <old tag>`; new columns are additive, so the old version still works with the upgraded database).

## Secrets and rotation
* `.env` only on the server (never in git). `JWT_SECRET` change = everyone is logged out (fine). `DATA_ENCRYPTION_KEY` change = the stored Evolution API key must be re-entered in Settings. `N8N_WEBHOOK_SECRET` must match the n8n Header Auth credential.
* Offboarding: Users → set Active off (sessions end immediately). Lost phone: an admin resets the user's two-factor.

## When something is wrong
| Symptom | Check |
|---|---|
| Users see "Something went wrong" | Ask for the `request_id` shown, `docker compose logs app | grep <id>` |
| `/api/ready` is 503 | `missing_tables > 0`: run the upgrade (step 3 above). Otherwise the database is down: `docker compose ps db`, `logs db`. |
| Cash drawer / bill problems | Billing → Day Close and Audit Log; refunds always carry a reference. |
| Disk filling | `docker system df`; logs are capped; old backups are deleted after `KEEP_DAYS`. |
| Locked-out admin | Another Super Admin resets the password; with none left: `docker compose exec app node src/seed.js` is NOT for this: contact the developer, do not reseed (it would refuse and never overwrites data). |
