'use strict';
const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const compression = require('compression');
const db = require('./db');
const reg = require('./registry');
const hooks = require('./hooks');
const auth = require('./auth');
const crud = require('./crud');
const { wrap, HttpError, can } = require('./lib');

hooks.validate(reg);

const app = express();
app.disable('x-powered-by');
// Behind a reverse proxy (nginx, Caddy, a load balancer) set TRUST_PROXY=1 so the real client IP is logged. Never trust forwarded headers when the app is exposed directly.
app.set('trust proxy', process.env.TRUST_PROXY ? (Number.isNaN(Number(process.env.TRUST_PROXY)) ? process.env.TRUST_PROXY : Number(process.env.TRUST_PROXY)) : false);
app.use(compression({ threshold: 1024 }));
// request id (returned in X-Request-Id and written to the log, so a user's error can be found) + one JSON access-log line per API call.
// No query string, body or patient data is logged. ACCESS_LOG=false switches it off; health checks are never logged.
const ACCESS_LOG = (process.env.ACCESS_LOG || (process.env.NODE_ENV === 'production' ? 'true' : 'false')) === 'true';
app.use((req, res, next) => {
  req.id = (req.get('x-request-id') || '').replace(/[^\w.-]/g, '').slice(0, 40) || require('crypto').randomUUID().slice(0, 12);
  res.set('X-Request-Id', req.id);
  const t0 = Date.now();
  res.on('finish', () => {
    if (!req.path.startsWith('/api') || req.path === '/api/health' || req.path === '/api/ready') return;
    const ms = Date.now() - t0;
    if (ACCESS_LOG) console.log(JSON.stringify({ t: new Date().toISOString(), id: req.id, m: req.method, p: req.originalUrl.split('?')[0], s: res.statusCode, ms, u: req.user ? req.user.id : undefined, ip: req.ip }));
    else if (ms > 1500 || res.statusCode >= 500) console.warn(`[api] ${req.id} ${req.method} ${req.originalUrl.split('?')[0]} -> ${res.statusCode} in ${ms} ms`);
  });
  next();
});
app.use((req, res, next) => {
  res.set({ 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer', 'Cache-Control': req.path.startsWith('/api') ? 'no-store' : 'no-cache',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()', 'Cross-Origin-Opener-Policy': 'same-origin',
    'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'" });
  if (req.secure) res.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  next();
});
// Same-origin by default (the app and API are served together). Set CORS_ORIGIN=https://a.example,https://b.example to allow others.
app.use(cors({ origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : false }));
app.use(express.json({ limit: '2mb' }));
// global per-IP rate limit (on by default in production; RATE_LIMIT_PER_MIN=0 disables). Login has its own per-user throttle.
const RPM = Number(process.env.RATE_LIMIT_PER_MIN || (process.env.NODE_ENV === 'production' ? 600 : 0));
if (RPM) app.use('/api', require('./security').rateLimit({ max: RPM }));
app.use('/api/auth/login', require('./security').rateLimit({ max: Number(process.env.LOGIN_RATE_PER_MIN || 30), windowMs: 60000 }));
app.use('/api/public', require('./security').rateLimit({ max: 60 }));

app.get('/api/health', wrap(async (req, res) => {
  await db.query('SELECT 1');
  res.json({ ok: true });
}));
// readiness: database answers AND every table of this version exists (false while an upgrade is still pending / the DB is behind the code)
let readyCache = { t: 0, v: null };
app.get('/api/ready', wrap(async (req, res) => {
  if (Date.now() - readyCache.t > 15000) {
    const want = reg.order.map((k) => `${reg.resources[k].schema}.${reg.resources[k].table}`);
    const have = new Set((await db.query(`SELECT table_schema||'.'||table_name AS t FROM information_schema.tables WHERE table_schema NOT IN ('pg_catalog','information_schema')`)).rows.map((r) => r.t));
    const missing = want.filter((t) => !have.has(t));
    readyCache = { t: Date.now(), v: { ok: !missing.length, missing_tables: missing.length } };
  }
  res.status(readyCache.v.ok ? 200 : 503).json(readyCache.v);
}));

app.use('/api/auth', auth.router);
// Signed, expiring PDF links used by the WhatsApp (n8n) integration. No login: the signature is the credential.
app.get('/api/public/f/:token', wrap(async (req, res) => {
  const t = require('./notify').verifyFile(String(req.params.token).replace(/\.pdf$/, ''));
  if (!t) return res.status(403).json({ error: 'This link is invalid or has expired' });
  const pdfs = require('./pdfs');
  const buf = t.kind === 'inv' ? await pdfs.invoicePdf(t.id) : t.kind === 'lab' ? await pdfs.labPdf(t.id) : t.kind === 'img' ? await pdfs.imagingPdf(t.id) : null;
  if (!buf) return res.status(404).json({ error: 'Document not available' });
  res.set({ 'Content-Type': 'application/pdf', 'Content-Disposition': `inline; filename="${t.kind}-${t.id}.pdf"`, 'Cache-Control': 'private, max-age=300' }).send(buf);
}));

// everything below needs a logged-in user
app.use('/api', auth.authenticate);

/** Resource metadata for the UI, limited to what this user may view. */
app.get('/api/meta', (req, res) => {
  const out = {};
  for (const key of reg.order) {
    if (!can(req, `${key}.view`)) continue;
    const r = reg.publicResource(reg.resources[key]);
    const mine = (p) => can(req, p);
    r.can = {
      create: !r.noCreate && mine(`${key}.create`),
      edit: !r.noEdit && mine(`${key}.edit`),
      delete: !r.noDelete && mine(`${key}.delete`),
    };
    r.actions = r.actions.filter((a) => mine(a.perm));
    out[key] = r;
  }
  res.json(out);
});

app.use('/api', require('./workflows/portal'));
app.use('/api', require('./workflows/dental'));
app.use('/api', require('./workflows/paediatrics'));
app.use('/api', require('./workflows/pricing'));
app.use('/api', require('./workflows/insurance'));
app.use('/api', require('./workflows/admin'));
app.use('/api', require('./workflows/reports'));
app.use('/api', require('./workflows/clinical'));
app.use('/api', require('./workflows/diagnostics'));
app.use('/api', require('./workflows/pharmacy'));
app.use('/api', require('./workflows/billing'));
app.use('/api', require('./workflows/walkin'));
app.use('/api', require('./workflows/visitmanage'));
app.use('/api', require('./workflows/notify'));
app.use('/api', require('./workflows/whatsapp'));
app.use('/api', crud.router); // generic CRUD last: it blocks portal users

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

// Serve the built Nuxt app (nuxt generate) so one process runs everything.
const STATIC_DIR = process.env.STATIC_DIR || path.join(__dirname, '..', '..', 'frontend', '.output', 'public');
if (fs.existsSync(path.join(STATIC_DIR, 'index.html'))) {
  app.use('/_nuxt', express.static(path.join(STATIC_DIR, '_nuxt'), { index: false, maxAge: '365d', immutable: true }));   // hashed build files never change
  app.use(express.static(STATIC_DIR, { index: false, maxAge: '1h', setHeaders: (res, f) => { if (/(sw\.js|precache\.json|manifest\.webmanifest)$/.test(f)) res.setHeader('Cache-Control', 'no-cache'); } }));
  app.get(/^\/(?!api\/).*/, (req, res) => res.sendFile(path.join(STATIC_DIR, '200.html')));
}

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message, ...(err.extra ? { extra: err.extra } : {}) });
  if (err && err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON' });
  if (err && err.type === 'entity.too.large') return res.status(413).json({ error: 'Request is too large' });
  if (err && (err.code === '57014')) return res.status(503).json({ error: 'The request took too long. Please narrow the search and try again.' });
  if (err && (['ECONNREFUSED', 'ECONNRESET', 'ETIMEDOUT', '57P01', '53300', '08006', '08001'].includes(err.code) || /timeout exceeded when trying to connect|Connection terminated/i.test(err.message || ''))) {
    console.error('[db] unavailable:', err.message);
    return res.status(503).json({ error: 'The database is busy or unavailable. Please try again in a moment.' });
  }
  if (err && ['22P02','22003','22007','22008','22001','23502','23503','23505','23514'].includes(err.code)) return res.status(400).json({ error: 'Invalid value in request' });
  console.error(`[error] ${req.id || '-'} ${req.method} ${req.originalUrl.split('?')[0]}`, err);
  return res.status(500).json({ error: 'Something went wrong on the server', request_id: req.id });
});

const PORT = Number(process.env.PORT || 4000);
if (require.main === module) {
  db.assertDedicatedDb().catch((e) => { console.error(e.message); process.exit(1); });
  setInterval(() => db.query(`DELETE FROM "auth"."sessions" WHERE expires_at < now() - interval '7 days' OR (revoked AND last_seen < now() - interval '7 days')`).catch(() => {}), 6 * 3600 * 1000).unref();
  const server = app.listen(PORT, () => console.log(`Qatar HMS API listening on http://localhost:${PORT}`));
  server.keepAliveTimeout = 65000; server.headersTimeout = 66000; server.requestTimeout = 60000;
  process.on('unhandledRejection', (e) => console.error('[process] unhandledRejection:', e));
  process.on('uncaughtException', (e) => { console.error('[process] uncaughtException (exiting, the container restarts):', e); process.exit(1); });
  const stop = (sig) => { console.log(`${sig}: shutting down`); server.close(() => db.pool.end().finally(() => process.exit(0))); setTimeout(() => process.exit(0), 10000).unref(); };
  process.on('SIGTERM', () => stop('SIGTERM')); process.on('SIGINT', () => stop('SIGINT'));
}
module.exports = app;
