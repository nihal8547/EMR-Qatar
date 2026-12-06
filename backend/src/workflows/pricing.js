'use strict';
/** Price configuration: one place for treatment / test / dental / pharmacy / package prices, bulk changes, payer prices */
const express = require('express');
const db = require('../db');
const { wrap, bad, notFound, conflict, need, audit, round2, today, getVisit, addCharge, priceFor } = require('../lib');

const router = express.Router();
const view = need('pricing.view');
const edit = need('pricing.edit');
const MAX_PRICE = 1000000;

const TABLES = {
  service: { t: '"billing"."services"', res: 'services' },
  drug: { t: '"pharmacy"."drugs"', res: 'drugs' },
  package: { t: '"billing"."packages"', res: 'packages' },
};
const UNION = `
  SELECT 'service' AS kind, id, code, name, category, price, covered, needs_preauth, active, updated_at, NULL::text AS extra FROM "billing"."services" WHERE is_deleted=false AND code <> 'PHARM'
  UNION ALL
  SELECT 'drug', id, code, generic_name || COALESCE(' ' || strength, '') || COALESCE(' (' || brand_name || ')', ''), 'Pharmacy', price, NULL, NULL, active, updated_at, schedule FROM "pharmacy"."drugs" WHERE is_deleted=false
  UNION ALL
  SELECT 'package', id, NULL, name, 'Package', price, NULL, NULL, active, updated_at, NULL FROM "billing"."packages" WHERE is_deleted=false`;

function filters(q) {
  const w = []; const p = [];
  if (['service', 'drug', 'package'].includes(q.kind)) { p.push(q.kind); w.push(`kind = $${p.length}`); }
  if (q.category) { p.push(String(q.category)); w.push(`category = $${p.length}`); }
  if (q.q) { p.push(`%${String(q.q).slice(0, 60)}%`); w.push(`(name ILIKE $${p.length} OR code ILIKE $${p.length})`); }
  if (q.active === 'true') w.push('active = true');
  return { where: w.length ? `WHERE ${w.join(' AND ')}` : '', p };
}
const validPrice = (v) => {
  const n = Number(v);
  if (v === '' || v === null || v === undefined || !Number.isFinite(n)) throw bad('Enter a valid price');
  if (n < 0) throw bad('Price cannot be negative');
  if (n > MAX_PRICE) throw bad(`Price cannot exceed ${MAX_PRICE.toLocaleString()}`);
  return round2(n);
};

router.get('/pricing/items', view, wrap(async (req, res) => {
  const { where, p } = filters(req.query);
  const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), req.query.all ? 5000 : 200);
  const page = Math.max(Number(req.query.page) || 1, 1);
  const total = (await db.query(`SELECT count(*)::int n FROM (${UNION}) u ${where}`, p)).rows[0].n;
  const rows = (await db.query(
    `SELECT * FROM (${UNION}) u ${where} ORDER BY category, name LIMIT ${limit} OFFSET ${(page - 1) * limit}`, p)).rows;
  const cats = (await db.query(`SELECT category, count(*)::int n, round(avg(price),2) AS avg, min(price) AS min, max(price) AS max FROM (${UNION}) u GROUP BY category ORDER BY category`)).rows;
  res.json({ rows, total, page, limit, categories: cats });
}));

router.put('/pricing/items/:kind/:id', edit, wrap(async (req, res) => {
  const tb = TABLES[req.params.kind]; const id = Number(req.params.id);
  if (!tb || !Number.isSafeInteger(id) || id < 1) throw notFound('Item not found');
  const b = req.body || {};
  await db.tx(async (client) => {
    const old = (await client.query(`SELECT * FROM ${tb.t} WHERE id=$1 AND is_deleted=false FOR UPDATE`, [id])).rows[0];
    if (!old) throw notFound('Item not found');
    const sets = []; const vals = []; const changes = {};
    const add = (col, v) => { vals.push(v); sets.push(`"${col}" = $${vals.length}`); changes[col] = { from: old[col], to: v }; };
    if (b.price !== undefined) { const np = validPrice(b.price); if (np !== Number(old.price)) add('price', np); }
    if (b.active !== undefined && typeof b.active === 'boolean' && b.active !== old.active) add('active', b.active);
    if (req.params.kind === 'service') {
      for (const c of ['covered', 'needs_preauth']) if (b[c] !== undefined && typeof b[c] === 'boolean' && b[c] !== old[c]) add(c, b[c]);
    }
    if (!sets.length) return;
    vals.push(req.user.id, id);
    await client.query(`UPDATE ${tb.t} SET ${sets.join(', ')}, updated_at=now(), updated_by=$${vals.length - 1} WHERE id=$${vals.length}`, vals);
    await audit(client, req.user, changes.price ? 'PRICE_CHANGE' : 'PRICE_SETTING', tb.res, id, changes, req.ip);
  });
  const row = (await db.query(`SELECT * FROM (${UNION}) u WHERE kind=$1 AND id=$2`, [req.params.kind, id])).rows[0];
  res.json(row);
}));

/** Bulk change of the filtered items. preview=true returns the planned changes only. */
router.post('/pricing/bulk', edit, wrap(async (req, res) => {
  const b = req.body || {};
  const mode = b.mode; const value = Number(b.value);
  if (!['percent', 'amount', 'set'].includes(mode)) throw bad('Choose a change type');
  if (!Number.isFinite(value)) throw bad('Enter a value');
  if (mode === 'percent' && (value < -90 || value > 500)) throw bad('Percentage must be between -90 and 500');
  if (mode === 'set' && (value < 0 || value > MAX_PRICE)) throw bad('Invalid price');
  const step = [0, 0.5, 1, 5, 10].includes(Number(b.rounding)) ? Number(b.rounding) : 0;
  const { where, p } = filters(b.filter || {});
  const sel = (await db.query(`SELECT kind, id, name, category, price FROM (${UNION}) u ${where} ORDER BY category, name LIMIT 2001`, p)).rows;
  if (sel.length > 2000) throw bad('More than 2000 items match; narrow the filter first');
  const ids = Array.isArray(b.ids) && b.ids.length ? new Set(b.ids.map((x) => `${x.kind}:${x.id}`)) : null;
  const plan = [];
  for (const r of sel) {
    if (ids && !ids.has(`${r.kind}:${r.id}`)) continue;
    const old = Number(r.price);
    let np = mode === 'percent' ? old * (1 + value / 100) : mode === 'amount' ? old + value : value;
    if (step) np = Math.round(np / step) * step;
    np = Math.min(Math.max(round2(np), 0), MAX_PRICE);
    if (np !== old) plan.push({ kind: r.kind, id: r.id, name: r.name, category: r.category, old, new: np });
  }
  if (b.preview) return res.json({ preview: true, count: plan.length, changes: plan.slice(0, 500) });
  if (!plan.length) return res.json({ updated: 0 });
  await db.tx(async (client) => {
    for (const c of plan) {
      const tb = TABLES[c.kind];
      await client.query(`UPDATE ${tb.t} SET price=$1, updated_at=now(), updated_by=$2 WHERE id=$3`, [c.new, req.user.id, c.id]);
      await audit(client, req.user, 'PRICE_CHANGE', tb.res, c.id, { price: { from: c.old, to: c.new }, bulk: `${mode} ${value}` }, req.ip);
    }
  });
  res.json({ updated: plan.length });
}));

router.get('/pricing/history/:kind/:id', view, wrap(async (req, res) => {
  const tb = TABLES[req.params.kind]; const id = Number(req.params.id);
  if (!tb || !Number.isSafeInteger(id) || id < 1) throw notFound('Item not found');
  const { rows } = await db.query(
    `SELECT created_at, username, action, details FROM "admin"."audit_log" WHERE resource=$1 AND record_id=$2 AND action IN ('PRICE_CHANGE','PRICE_SETTING') ORDER BY id DESC LIMIT 50`, [tb.res, String(id)]);
  res.json(rows.map((r) => { let d = r.details; if (typeof d === 'string') { try { d = JSON.parse(d); } catch { d = null; } } return { at: r.created_at, by: r.username, action: r.action, price: d && d.price ? d.price : null, bulk: d && d.bulk || null }; }));
}));

/* ---- payer / corporate price lists ---- */
router.get('/pricing/lists', view, wrap(async (req, res) => {
  const { rows } = await db.query(
    `SELECT l.id, l.name, l.discount_pct, l.active, py.name AS payer, c.name AS corporate,
            (SELECT count(*)::int FROM "billing"."price_list_items" i WHERE i.price_list_id=l.id AND i.is_deleted=false) AS special_count
       FROM "billing"."price_lists" l LEFT JOIN "insurance"."payers" py ON py.id=l.payer_id LEFT JOIN "insurance"."corporate_accounts" c ON c.id=l.corporate_id
      WHERE l.is_deleted=false ORDER BY l.name`);
  res.json(rows);
}));

router.get('/pricing/lists/:id', view, wrap(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) throw notFound('Price list not found');
  const list = (await db.query(`SELECT id, name, discount_pct FROM "billing"."price_lists" WHERE id=$1 AND is_deleted=false`, [id])).rows[0];
  if (!list) throw notFound('Price list not found');
  const q = req.query.q ? `%${String(req.query.q).slice(0, 60)}%` : null;
  const { rows } = await db.query(
    `SELECT s.id, s.code, s.name, s.category, s.price AS cash_price, i.price AS special_price, i.id AS item_id,
            round(COALESCE(i.price, s.price * (1 - $2::numeric / 100)), 2) AS effective_price
       FROM "billing"."services" s LEFT JOIN "billing"."price_list_items" i ON i.service_id=s.id AND i.price_list_id=$1 AND i.is_deleted=false
      WHERE s.is_deleted=false AND s.active AND s.code <> 'PHARM' AND ($3::text IS NULL OR s.name ILIKE $3 OR s.code ILIKE $3)
      ORDER BY s.category, s.name LIMIT 500`, [id, Number(list.discount_pct || 0), q]);
  res.json({ list, rows });
}));

/** Set (price number) or clear (price null) the special price of one service in a price list. */
router.put('/pricing/lists/:id/service/:serviceId', edit, wrap(async (req, res) => {
  const id = Number(req.params.id); const sid = Number(req.params.serviceId);
  if (!Number.isSafeInteger(id) || !Number.isSafeInteger(sid)) throw notFound('Not found');
  await db.tx(async (client) => {
    const l = (await client.query(`SELECT id FROM "billing"."price_lists" WHERE id=$1 AND is_deleted=false`, [id])).rows[0];
    const s = (await client.query(`SELECT id FROM "billing"."services" WHERE id=$1 AND is_deleted=false`, [sid])).rows[0];
    if (!l || !s) throw notFound('Price list or service not found');
    const ex = (await client.query(`SELECT id, price FROM "billing"."price_list_items" WHERE price_list_id=$1 AND service_id=$2 AND is_deleted=false`, [id, sid])).rows[0];
    if (req.body.price === null || req.body.price === '') {
      if (ex) await client.query(`UPDATE "billing"."price_list_items" SET is_deleted=true, updated_at=now(), updated_by=$2 WHERE id=$1`, [ex.id, req.user.id]);
    } else {
      const np = validPrice(req.body.price);
      if (ex) await client.query(`UPDATE "billing"."price_list_items" SET price=$2, updated_at=now(), updated_by=$3 WHERE id=$1`, [ex.id, np, req.user.id]);
      else await client.query(`INSERT INTO "billing"."price_list_items"(price_list_id, service_id, price, created_by, updated_by) VALUES ($1,$2,$3,$4,$4)`, [id, sid, np, req.user.id]);
    }
    await audit(client, req.user, 'PRICE_LIST_CHANGE', 'price_lists', id, { service_id: sid, from: ex ? ex.price : null, to: req.body.price }, req.ip);
  });
  res.json({ ok: true });
}));

/* ---- sell a package on a visit: the package price is spread over its services ---- */
router.get('/packages/available', need('billing.cashier'), wrap(async (req, res) => {
  const d = today();
  const { rows } = await db.query(
    `SELECT p.id, p.name, p.price, p.category, p.valid_to,
            (SELECT COALESCE(sum(s.price * i.qty),0) FROM "billing"."package_items" i JOIN "billing"."services" s ON s.id=i.service_id WHERE i.package_id=p.id AND i.is_deleted=false) AS list_total,
            (SELECT count(*)::int FROM "billing"."package_items" i WHERE i.package_id=p.id AND i.is_deleted=false) AS items
       FROM "billing"."packages" p
      WHERE p.is_deleted=false AND p.active AND (p.valid_from IS NULL OR p.valid_from <= $1::date) AND (p.valid_to IS NULL OR p.valid_to >= $1::date)
        AND EXISTS (SELECT 1 FROM "billing"."package_items" i WHERE i.package_id=p.id AND i.is_deleted=false)
      ORDER BY p.name`, [d]);
  res.json(rows);
}));

router.post('/visits/:id/package', need('billing.cashier'), wrap(async (req, res) => {
  const vid = Number(req.params.id); const pid = Number((req.body || {}).package_id);
  if (!Number.isSafeInteger(vid) || !Number.isSafeInteger(pid)) throw bad('Choose a package');
  const out = await db.tx(async (client) => {
    const visit = await getVisit(client, vid);
    if (!visit) throw notFound('Visit not found');
    if (['Completed', 'Cancelled'].includes(visit.status)) throw conflict(`This visit is ${visit.status}`);
    const pkg = (await client.query(`SELECT * FROM "billing"."packages" WHERE id=$1 AND is_deleted=false`, [pid])).rows[0];
    if (!pkg) throw notFound('Package not found');
    const d = today();
    if (!pkg.active) throw conflict('This package is switched off');
    if ((pkg.valid_from && String(pkg.valid_from).slice(0, 10) > d) || (pkg.valid_to && String(pkg.valid_to).slice(0, 10) < d)) throw conflict('This package is not valid today');
    const items = (await client.query(
      `SELECT i.service_id, i.qty, s.name FROM "billing"."package_items" i JOIN "billing"."services" s ON s.id=i.service_id WHERE i.package_id=$1 AND i.is_deleted=false ORDER BY i.id`, [pid])).rows;
    if (!items.length) throw conflict('This package has no services');
    const lines = [];
    for (const it of items) {
      const qty = Math.max(1, Number(it.qty) || 1);
      const list = round2((await priceFor(client, it.service_id, { ...visit, payer_type: 'Cash' })).price * qty);
      lines.push({ ...it, qty, list });
    }
    const listTotal = round2(lines.reduce((a, l) => a + l.list, 0));
    const total = round2(Number(pkg.price));
    let left = total;
    lines.forEach((l, i) => {
      l.amount = i === lines.length - 1 ? left : round2(listTotal > 0 ? total * l.list / listTotal : total / lines.length);
      left = round2(left - l.amount);
    });
    const made = [];
    for (const l of lines) {
      made.push(await addCharge(client, { visit, service_id: l.service_id, qty: 1, unit_price: l.amount, source: 'Manual',
        description: `${l.name}${l.qty > 1 ? ` x${l.qty}` : ''} (Package: ${pkg.name})`, user: req.user }));
    }
    await audit(client, req.user, 'PACKAGE_SOLD', 'visits', vid, { package_id: pid, package: pkg.name, price: total, lines: made.length }, req.ip);
    return { package: pkg.name, price: total, list_total: listTotal, saving: round2(Math.max(0, listTotal - total)), charges: made.length };
  });
  res.status(201).json(out);
}));

/* ---- price alerts: things that need a manager's attention ---- */
const days = (n) => { const d = new Date(); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
router.get('/pricing/alerts', view, wrap(async (req, res) => {
  const t = today(); const soon = days(14); const soon30 = days(30);
  const out = [];
  const add = (severity, type, title, detail, link, count) => out.push({ severity, type, title, detail: detail || '', link: link || null, count: count ?? null });
  const list = (rows, f) => rows.slice(0, 8).map(f).join(', ') + (rows.length > 8 ? ` +${rows.length - 8} more` : '');
  const q = async (sql, p) => (await db.query(sql, p || [])).rows;

  const zero = await q(`SELECT name FROM "billing"."services" WHERE is_deleted=false AND active AND price <= 0 AND code <> 'PHARM' ORDER BY name`);
  if (zero.length) add('high', 'zero_price', `${zero.length} active service(s) have no price`, list(zero, (r) => r.name), '/pricing', zero.length);
  const zeroDrug = await q(`SELECT generic_name AS name FROM "pharmacy"."drugs" WHERE is_deleted=false AND active AND price <= 0 ORDER BY generic_name`);
  if (zeroDrug.length) add('high', 'zero_price', `${zeroDrug.length} active drug(s) have no selling price`, list(zeroDrug, (r) => r.name), '/pricing', zeroDrug.length);

  const belowCost = await q(
    `SELECT d.generic_name AS name, d.price, max(b.cost_price) AS cost FROM "pharmacy"."drugs" d JOIN "inventory"."stock_batches" b ON b.drug_id=d.id AND b.is_deleted=false AND b.qty_on_hand > 0
      WHERE d.is_deleted=false AND d.active AND b.cost_price > d.price GROUP BY d.id, d.generic_name, d.price ORDER BY d.generic_name`);
  if (belowCost.length) add('high', 'below_cost', `${belowCost.length} drug(s) are priced below the cost of stock in hand`, list(belowCost, (r) => `${r.name} (sell ${Number(r.price).toFixed(2)} < cost ${Number(r.cost).toFixed(2)})`), '/pricing', belowCost.length);

  const above = await q(
    `SELECT l.name AS list, s.name FROM "billing"."price_list_items" i JOIN "billing"."price_lists" l ON l.id=i.price_list_id AND l.is_deleted=false AND l.active
       JOIN "billing"."services" s ON s.id=i.service_id WHERE i.is_deleted=false AND s.is_deleted=false AND i.price > s.price ORDER BY l.name, s.name`);
  if (above.length) add('medium', 'list_above_cash', `${above.length} payer / corporate price(s) are higher than the cash price`, list(above, (r) => `${r.name} in ${r.list}`), '/pricing', above.length);

  for (const l of await q(`SELECT name, valid_to FROM "billing"."price_lists" WHERE is_deleted=false AND active AND valid_to IS NOT NULL AND valid_to < $1::date ORDER BY valid_to`, [t]))
    add('high', 'price_list_expired', `Price list "${l.name}" expired on ${String(l.valid_to).slice(0, 10)}`, 'Bills now use the normal cash prices for this payer. Renew the dates or switch the list off.', '/r/price_lists');
  for (const l of await q(`SELECT name, valid_to FROM "billing"."price_lists" WHERE is_deleted=false AND active AND valid_to BETWEEN $1::date AND $2::date ORDER BY valid_to`, [t, soon]))
    add('medium', 'price_list_expiring', `Price list "${l.name}" ends on ${String(l.valid_to).slice(0, 10)}`, '', '/r/price_lists');

  for (const o of await q(`SELECT name, valid_to FROM "billing"."offers" WHERE is_deleted=false AND active AND valid_to < $1::date ORDER BY valid_to`, [t]))
    add('info', 'offer_expired', `Offer "${o.name}" ended on ${String(o.valid_to).slice(0, 10)} but is still switched on`, 'It no longer applies. Switch it off to keep the list tidy.', '/r/offers');
  for (const o of await q(`SELECT name, valid_to FROM "billing"."offers" WHERE is_deleted=false AND active AND valid_to BETWEEN $1::date AND $2::date ORDER BY valid_to`, [t, days(7)]))
    add('medium', 'offer_expiring', `Offer "${o.name}" ends on ${String(o.valid_to).slice(0, 10)}`, '', '/r/offers');
  const deep = await q(`SELECT name, value FROM "billing"."offers" WHERE is_deleted=false AND active AND offer_type='Percent' AND value >= 50 ORDER BY name`);
  if (deep.length) add('medium', 'offer_deep', `${deep.length} active offer(s) give 50% or more off`, list(deep, (r) => `${r.name} (${Number(r.value)}%)`), '/r/offers', deep.length);

  const pk = await q(
    `SELECT p.id, p.name, p.price, p.valid_to, (SELECT count(*)::int FROM "billing"."package_items" i WHERE i.package_id=p.id AND i.is_deleted=false) AS items,
            (SELECT COALESCE(sum(s.price * i.qty),0) FROM "billing"."package_items" i JOIN "billing"."services" s ON s.id=i.service_id WHERE i.package_id=p.id AND i.is_deleted=false) AS list_total
       FROM "billing"."packages" p WHERE p.is_deleted=false AND p.active`);
  const noItems = pk.filter((p) => !p.items);
  if (noItems.length) add('high', 'package_empty', `${noItems.length} active package(s) have no services`, list(noItems, (r) => r.name), '/r/packages', noItems.length);
  const noSaving = pk.filter((p) => p.items && Number(p.list_total) > 0 && Number(p.price) >= Number(p.list_total));
  if (noSaving.length) add('medium', 'package_no_saving', `${noSaving.length} package(s) cost the same or more than buying the services separately`, list(noSaving, (r) => `${r.name} (${Number(r.price).toFixed(2)} vs ${Number(r.list_total).toFixed(2)})`), '/r/packages', noSaving.length);
  const cheap = pk.filter((p) => p.items && Number(p.list_total) > 0 && Number(p.price) < Number(p.list_total) * 0.4);
  if (cheap.length) add('medium', 'package_deep', `${cheap.length} package(s) are priced under 40% of their services`, list(cheap, (r) => `${r.name} (${Number(r.price).toFixed(2)} vs ${Number(r.list_total).toFixed(2)})`), '/r/packages', cheap.length);
  const pkExp = pk.filter((p) => p.valid_to && String(p.valid_to).slice(0, 10) < t);
  if (pkExp.length) add('info', 'package_expired', `${pkExp.length} package(s) are past their end date but still switched on`, list(pkExp, (r) => r.name), '/r/packages', pkExp.length);
  const pkSoon = pk.filter((p) => p.valid_to && String(p.valid_to).slice(0, 10) >= t && String(p.valid_to).slice(0, 10) <= soon);
  if (pkSoon.length) add('medium', 'package_expiring', `${pkSoon.length} package(s) end within 14 days`, list(pkSoon, (r) => `${r.name} (${String(r.valid_to).slice(0, 10)})`), '/r/packages', pkSoon.length);

  const corps = await q(
    `SELECT c.id, c.name, c.credit_limit, c.credit_alert_pct, c.contract_end,
            (SELECT COALESCE(sum(payer_share - payer_paid),0) FROM "billing"."invoices" WHERE corporate_id=c.id AND payer_type='Corporate' AND status <> 'Cancelled' AND is_deleted=false) AS outstanding
       FROM "insurance"."corporate_accounts" c WHERE c.is_deleted=false AND c.active`);
  for (const c of corps) {
    const limit = Number(c.credit_limit); const used = Number(c.outstanding);
    if (limit > 0) {
      const pct = Math.round((used / limit) * 100);
      if (pct >= 100) add('high', 'credit_exceeded', `${c.name}: credit limit reached (${pct}%)`, `Outstanding ${used.toFixed(2)} of ${limit.toFixed(2)}. New corporate bills need a manager override.`, '/r/corporate_accounts');
      else if (pct >= Number(c.credit_alert_pct || 80)) add('medium', 'credit_high', `${c.name}: ${pct}% of credit limit used`, `Outstanding ${used.toFixed(2)} of ${limit.toFixed(2)}.`, '/r/corporate_accounts');
    }
    const ce = c.contract_end ? String(c.contract_end).slice(0, 10) : null;
    if (ce && ce < t) add('high', 'contract_expired', `${c.name}: contract ended on ${ce}`, 'New corporate bills are blocked until the contract is renewed or a manager overrides.', '/r/corporate_accounts');
    else if (ce && ce <= soon30) add('medium', 'contract_expiring', `${c.name}: contract ends on ${ce}`, '', '/r/corporate_accounts');
  }

  const ch = await q(`SELECT created_at, username, resource, record_id, details FROM "admin"."audit_log" WHERE action='PRICE_CHANGE' AND created_at > now() - interval '7 days' ORDER BY id DESC LIMIT 500`);
  let big = 0; const bigList = [];
  for (const r of ch) {
    let d = r.details; if (typeof d === 'string') { try { d = JSON.parse(d); } catch { d = null; } }
    const f = d && d.price ? Number(d.price.from) : 0; const to = d && d.price ? Number(d.price.to) : 0;
    if (f > 0 && Math.abs(to - f) / f >= 0.25) { big++; if (bigList.length < 8) bigList.push(`${r.resource} #${r.record_id}: ${f.toFixed(2)} → ${to.toFixed(2)} (${r.username})`); }
  }
  if (big) add('medium', 'big_change', `${big} price change(s) of 25% or more in the last 7 days`, bigList.join(', ') + (big > 8 ? ` +${big - 8} more` : ''), null, big);
  add('info', 'recent_changes', `${ch.length} price change(s) in the last 7 days`, '', null, ch.length);

  const rank = { high: 0, medium: 1, info: 2 };
  out.sort((a, b) => rank[a.severity] - rank[b.severity]);
  res.json({ as_of: t, counts: { high: out.filter((a) => a.severity === 'high').length, medium: out.filter((a) => a.severity === 'medium').length, info: out.filter((a) => a.severity === 'info').length }, alerts: out });
}));

module.exports = router;
