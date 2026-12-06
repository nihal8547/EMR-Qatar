'use strict';
/**
 * Safe, additive upgrade of an existing database to the code version that is running:
 *   - creates missing tables / columns / foreign keys / indexes (never drops or changes anything)
 *   - registers new permissions and gives them to the default roles that are meant to have them
 *     (permissions you removed from a role by hand are NOT given back: only brand-new permissions are granted)
 *   - loads the default catalogue only when this upgrade created new tables (e.g. vaccines)
 * Idempotent: running it twice changes nothing. Runs automatically at container start (init.js); manual: npm run db:upgrade
 * Always take a backup first (deploy/backup.sh).
 */
const db = require('./db');
const reg = require('./registry');
const { buildUpgradeStatements } = require('./ddl');

async function upgrade({ log = console.log } = {}) {
  await db.assertDedicatedDb();
  const c = await db.pool.connect();
  const report = { tables: [], permissions: [], grants: 0, catalog: null };
  try {
    await c.query('BEGIN');
    await c.query('SELECT pg_advisory_xact_lock(7771002)'); // two app containers starting together: one upgrades, the other waits
    await c.query('CREATE EXTENSION IF NOT EXISTS pg_trgm');
    const have = new Set((await c.query(`SELECT table_schema||'.'||table_name AS t FROM information_schema.tables`)).rows.map((r) => r.t));
    const { stmts, newTables } = buildUpgradeStatements(have);
    for (const s of stmts) await c.query(s);
    report.tables = newTables;

    const known = new Set((await c.query(`SELECT code FROM "auth"."permissions"`)).rows.map((r) => r.code));
    const fresh = [];
    for (const [code, description] of reg.allPermissions()) {
      if (known.has(code)) continue;
      await c.query(`INSERT INTO "auth"."permissions"(code, description) VALUES ($1,$2) ON CONFLICT (code) DO NOTHING`, [code, description]);
      fresh.push(code);
    }
    report.permissions = fresh;
    if (fresh.length) {
      const { ROLES, expand, ALL } = require('./seed');
      const roles = (await c.query(`SELECT id, name FROM "auth"."roles" WHERE is_deleted=false`)).rows;
      const freshSet = new Set(fresh);
      for (const role of roles) {
        const def = ROLES.find((r) => r.name === role.name); if (!def) continue;
        const want = (role.name === 'Super Admin' ? ALL : expand(def.perms)).filter((p) => freshSet.has(p));
        if (!want.length) continue;
        const r = await c.query(`INSERT INTO "auth"."role_permissions"(role_id, perm_code) SELECT $1, unnest($2::text[]) ON CONFLICT DO NOTHING`, [role.id, want]);
        report.grants += r.rowCount;
      }
    }
    if (newTables.length && process.env.CATALOG !== 'false') {
      report.catalog = await require('./seed_catalog').loadCatalog(c);
    }
    await c.query('COMMIT');
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
  log(`Upgrade: ${report.tables.length} new table(s)${report.tables.length ? ' [' + report.tables.join(', ') + ']' : ''}, ${report.permissions.length} new permission(s), ${report.grants} role grant(s)${report.catalog ? ', catalogue: ' + JSON.stringify(report.catalog) : ''}.`);
  return report;
}

module.exports = { upgrade };
if (require.main === module) upgrade().then(() => db.pool.end()).catch((e) => { console.error('Upgrade failed:', e.message); process.exit(1); });
