'use strict';
/** Pre-flight check for a production deployment:  NODE_ENV=production node scripts/prod-check.js */
const checks = [];
const add = (name, ok, hint) => checks.push({ name, ok, hint });
const e = process.env;
add('NODE_ENV=production', e.NODE_ENV === 'production', 'set NODE_ENV=production');
add('JWT_SECRET >= 32 chars', (e.JWT_SECRET || '').length >= 32, 'openssl rand -base64 48');
add('DATA_ENCRYPTION_KEY set (separate from JWT_SECRET)', (e.DATA_ENCRYPTION_KEY || '').length >= 32, 'openssl rand -base64 48 (changing it later makes stored Evolution key unreadable)');
add('DB password is not the default', !!e.PGPASSWORD || /:\/\/[^:]+:[^@]+@/.test(e.DATABASE_URL || ''), 'use a strong DB password via DATABASE_URL or PG* env');
add('DB password not "hms"/"postgres"', !/(:hms@|:postgres@|PGPASSWORD=(hms|postgres)$)/.test(`${e.DATABASE_URL || ''}`) && !['hms', 'postgres', 'password'].includes(e.PGPASSWORD || ''), 'rotate the default DB password');
add('TRUST_PROXY set (behind Caddy/nginx)', !!e.TRUST_PROXY, 'TRUST_PROXY=1 so real client IPs reach the audit log + rate limiter');
add('PUBLIC_BASE_URL is https', /^https:\/\//.test(e.PUBLIC_BASE_URL || ''), 'PUBLIC_BASE_URL=https://hms.yourcentre.qa');
add('CORS_ORIGIN unset or https only', !e.CORS_ORIGIN || e.CORS_ORIGIN.split(',').every((o) => /^https:\/\//.test(o.trim())), 'use https origins only');
add('MFA_REQUIRED_ROLES set (admins)', !!e.MFA_REQUIRED_ROLES, 'e.g. MFA_REQUIRED_ROLES="Super Admin,Accountant"');
add('N8N_WEBHOOK_SECRET set if WhatsApp is used', !e.N8N_WEBHOOK_BASE || (e.N8N_WEBHOOK_SECRET || '').length >= 24, 'openssl rand -hex 24');
add('DEMO_PASSWORD not weak default', !e.DEMO_PASSWORD || (e.DEMO_PASSWORD !== 'Demo@12345' && e.DEMO_PASSWORD.length >= 12), 'leave unset to get a random one printed at seed time');
add('ACCESS_LOG not disabled', e.ACCESS_LOG !== 'false', 'leave ACCESS_LOG on (JSON request log with request ids)');
add('BACKUP_PASS_FILE present (nightly backup)', require('fs').existsSync(e.BACKUP_PASS_FILE || '/etc/hms-backup.pass') || e.SKIP_BACKUP_CHECK === '1', 'create /etc/hms-backup.pass (chmod 600) and schedule deploy/backup.sh; run this check on the server');
let bad = 0;
const check = (name, ok, hint) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : '  -> ' + hint}`); if (!ok) bad++; };
for (const c of checks) check(c.name, c.ok, c.hint);

(async () => {
  try {
    const db = require('../src/db'); const reg = require('../src/registry');
    await db.assertDedicatedDb();
    const have = new Set((await db.query(`SELECT table_schema||'.'||table_name t FROM information_schema.tables`)).rows.map((r) => r.t));
    const missing = reg.order.filter((k) => !have.has(`${reg.resources[k].schema}.${reg.resources[k].table}`));
    check('database reachable and up to date with this version', !missing.length, `${missing.length} table(s) missing: run  npm run db:upgrade  (it also runs at container start)`);
    const pw = (await db.query(`SELECT count(*)::int n FROM "auth"."users" WHERE must_change_password AND active AND is_deleted=false`)).rows[0].n;
    check('no active user still has a first-login password', pw === 0, `${pw} user(s) have not changed the initial password yet (they are forced to at first login; disable unused accounts)`);
    const adm = (await db.query(`SELECT count(*)::int n FROM "auth"."users" u JOIN "auth"."roles" r ON r.id=u.role_id WHERE r.name='Super Admin' AND u.active AND u.is_deleted=false AND u.mfa_enabled`)).rows[0].n;
    check('at least one Super Admin has two-factor on', adm > 0, 'enable two-factor on My account for the administrator');
    await db.pool.end();
  } catch (err) { check('database check', false, err.message); }
  console.log(bad ? `\n${bad} issue(s) to fix before go-live.` : '\nAll production checks passed.');
  process.exit(bad ? 1 : 0);
})();
