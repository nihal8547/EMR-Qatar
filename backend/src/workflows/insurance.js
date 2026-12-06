'use strict';
/** Insurance overview: what to chase today (unclaimed bills, filing deadlines, payer dues, rejections, pre-auths, policies). */
const express = require('express');
const db = require('../db');
const { wrap, need, today, bad, conflict, notFound, forbidden, audit, round2, can } = require('../lib');
const billing = require('../billingCore');
const router = express.Router();

router.get('/insurance/overview', need('claims.work'), wrap(async (req, res) => {
  const t = today();
  const q = async (sql, p) => (await db.query(sql, p || [])).rows;

  const unclaimed = await q(
    `SELECT i.id, i.invoice_no, i.payer_share AS amount, p.mrn, p.full_name, py.name AS payer, v.visit_date,
            (v.visit_date + COALESCE(NULLIF(py.filing_days,0), 60))::date AS deadline,
            ((v.visit_date + COALESCE(NULLIF(py.filing_days,0), 60))::date - $1::date) AS days_left
       FROM "billing"."invoices" i JOIN "scheduling"."visits" v ON v.id=i.visit_id JOIN "mpi"."patients" p ON p.id=i.patient_id
       LEFT JOIN "insurance"."payers" py ON py.id=i.payer_id
      WHERE i.payer_type='Insurance' AND i.status <> 'Cancelled' AND i.is_deleted=false AND i.payer_share > 0
        AND NOT EXISTS (SELECT 1 FROM "insurance"."claims" c WHERE c.invoice_id=i.id AND c.status <> 'Rejected' AND c.is_deleted=false)
      ORDER BY days_left, i.id LIMIT 500`, [t]);
  const un = {
    count: unclaimed.length, amount: unclaimed.reduce((a, r) => a + Number(r.amount), 0),
    overdue: unclaimed.filter((r) => r.days_left < 0).length, due_soon: unclaimed.filter((r) => r.days_left >= 0 && r.days_left <= 7).length,
    rows: unclaimed.slice(0, 15),
  };

  const byStatus = await q(`SELECT status, count(*)::int n, COALESCE(sum(amount),0) amount, COALESCE(sum(paid_amount),0) paid FROM "insurance"."claims" WHERE is_deleted=false GROUP BY status ORDER BY status`);

  const payers = await q(
    `SELECT py.id, py.name, py.credit_days,
            COALESCE(sum(c.amount) FILTER (WHERE c.status <> 'Draft' AND c.status <> 'Scrub Failed' AND c.status <> 'Ready'),0) AS submitted,
            COALESCE(sum(c.paid_amount),0) AS paid,
            COALESCE(sum(c.amount - c.paid_amount) FILTER (WHERE c.status IN ('Submitted','Accepted','Partially Paid')),0) AS outstanding,
            COALESCE(sum(c.amount - c.paid_amount) FILTER (WHERE c.status IN ('Submitted','Accepted','Partially Paid') AND (CURRENT_DATE - COALESCE(c.submitted_at, c.created_at)::date) > COALESCE(py.credit_days,60)),0) AS overdue,
            count(*) FILTER (WHERE c.status IN ('Submitted','Accepted','Partially Paid','Paid','Rejected','Appealed'))::int AS decided_or_sent,
            count(*) FILTER (WHERE c.status IN ('Rejected','Appealed') OR EXISTS (SELECT 1 FROM "insurance"."rejections" r WHERE r.claim_id=c.id AND r.is_deleted=false))::int AS rejected
       FROM "insurance"."payers" py LEFT JOIN "insurance"."claims" c ON c.payer_id=py.id AND c.is_deleted=false
      WHERE py.is_deleted=false GROUP BY py.id, py.name, py.credit_days HAVING count(c.id) > 0 ORDER BY outstanding DESC`);
  for (const p of payers) p.rejection_rate = p.decided_or_sent ? Math.round((p.rejected / p.decided_or_sent) * 1000) / 10 : 0;

  const reasons = await q(
    `SELECT COALESCE(rc.code,'(none)') AS code, COALESCE(rc.description, r.reason, 'No code') AS description, rc.category, count(*)::int n
       FROM "insurance"."rejections" r LEFT JOIN "insurance"."rejection_codes" rc ON rc.id=r.code_id WHERE r.is_deleted=false
      GROUP BY rc.code, rc.description, r.reason, rc.category ORDER BY n DESC LIMIT 8`);
  const openRej = (await q(`SELECT count(*)::int n FROM "insurance"."rejections" WHERE is_deleted=false AND status='Open'`))[0].n;

  const preauth = await q(
    `SELECT pa.auth_no, p.full_name, s.name AS service, pa.amount, pa.requested_at, (now()::date - pa.requested_at::date) AS days_waiting
       FROM "insurance"."pre_auths" pa JOIN "mpi"."patients" p ON p.id=pa.patient_id JOIN "billing"."services" s ON s.id=pa.service_id
      WHERE pa.is_deleted=false AND pa.status='Requested' ORDER BY pa.requested_at LIMIT 200`);

  const expiring = await q(
    `SELECT pm.policy_no, pm.valid_to, p.mrn, p.full_name, py.name AS payer FROM "insurance"."policy_members" pm JOIN "mpi"."patients" p ON p.id=pm.patient_id
       LEFT JOIN "insurance"."payers" py ON py.id=pm.payer_id
      WHERE pm.is_deleted=false AND pm.status='Active' AND pm.valid_to BETWEEN $1::date AND ($1::date + 30) ORDER BY pm.valid_to LIMIT 200`, [t]);

  const limits = await q(
    `SELECT pm.policy_no, p.mrn, p.full_name, pl.annual_limit,
            COALESCE((SELECT sum(c.amount) FROM "insurance"."claims" c WHERE c.policy_id=pm.id AND c.is_deleted=false AND c.status <> 'Rejected' AND date_part('year', c.created_at)=date_part('year', now())),0) AS used
       FROM "insurance"."policy_members" pm JOIN "insurance"."plans" pl ON pl.id=pm.plan_id AND pl.annual_limit > 0 JOIN "mpi"."patients" p ON p.id=pm.patient_id
      WHERE pm.is_deleted=false AND pm.status='Active'`);
  const nearLimit = limits.map((l) => ({ ...l, pct: Math.round((Number(l.used) / Number(l.annual_limit)) * 100) })).filter((l) => l.pct >= 80).sort((a, b) => b.pct - a.pct).slice(0, 15);

  res.json({
    as_of: t, unclaimed: un, claims_by_status: byStatus, payers, rejection_reasons: reasons, open_rejections: openRej,
    preauth: { waiting: preauth.length, over_2_days: preauth.filter((x) => x.days_waiting >= 2).length, rows: preauth.slice(0, 15) },
    policies_expiring: { count: expiring.length, rows: expiring.slice(0, 15) },
    near_annual_limit: nearLimit,
  });
}));

/** Staff confirm eligibility with the payer themselves (portal / phone). No connection to the payer is needed. */
router.post('/visits/:id/eligibility', wrap(async (req, res) => {
  if (!['visits.start', 'visits.manage', 'billing.cashier', 'claims.work'].some((p) => can(req, p))) throw forbidden('You cannot record eligibility');
  const id = Number(req.params.id); const b = req.body || {};
  if (!Number.isSafeInteger(id)) throw notFound('Visit not found');
  if (!['Eligible', 'Not eligible'].includes(b.status)) throw bad('Choose Eligible or Not eligible');
  const ref = String(b.reference || '').trim().slice(0, 80); const note = String(b.note || '').trim().slice(0, 300);
  if (!ref && !note) throw bad('Enter the payer reference (approval / call reference) or a note');
  const out = await db.tx(async (client) => {
    const v = (await client.query(`SELECT id, payer_type, policy_id, status FROM "scheduling"."visits" WHERE id=$1 AND is_deleted=false FOR UPDATE`, [id])).rows[0];
    if (!v) throw notFound('Visit not found');
    if (v.payer_type !== 'Insurance') throw conflict('This visit is not an insurance visit');
    if (v.status === 'Cancelled') throw conflict('This visit is cancelled');
    await client.query(`UPDATE "scheduling"."visits" SET eligibility_status=$2, updated_at=now(), updated_by=$3 WHERE id=$1`, [id, b.status, req.user.id]);
    await client.query(
      `INSERT INTO "insurance"."eligibility_checks"("visit_id","policy_id","status","response","checked_by","checked_at","created_by","updated_by") VALUES ($1,$2,$3,$4,$5,now(),$5,$5)`,
      [id, v.policy_id, b.status, `Confirmed manually${ref ? ` (ref ${ref})` : ''}${note ? `: ${note}` : ''}`, req.user.id]);
    await audit(client, req.user, 'ELIGIBILITY_MANUAL', 'visits', id, { status: b.status, reference: ref, note }, req.ip);
    return { eligibility: b.status };
  });
  res.json(out);
}));

/** Enter the patient's co-pay by hand (e.g. the amount shown on the payer portal). amount = null goes back to the plan rules. */
router.post('/billing/invoices/:id/copay', need('billing.copay_edit'), wrap(async (req, res) => {
  const id = Number(req.params.id); const b = req.body || {};
  if (!Number.isSafeInteger(id)) throw notFound('Invoice not found');
  const reset = b.amount === null || b.amount === '';
  const reason = String(b.reason || '').trim().slice(0, 200);
  if (!reset && !reason) throw bad('Enter the reason (for example: co-pay as shown on the payer portal)');
  let amount = null;
  if (!reset) { amount = Number(b.amount); if (!Number.isFinite(amount) || amount < 0 || amount > 1000000) throw bad('Enter a valid co-pay amount'); amount = round2(amount); }
  const out = await db.tx(async (client) => {
    const inv = (await client.query(`SELECT * FROM "billing"."invoices" WHERE id=$1 AND is_deleted=false FOR UPDATE`, [id])).rows[0];
    if (!inv) throw notFound('Invoice not found');
    if (inv.payer_type !== 'Insurance') throw conflict('Only insurance invoices have a co-pay');
    if (inv.status === 'Cancelled') throw conflict('This invoice is cancelled');
    if ((await client.query(`SELECT 1 FROM "insurance"."claims" WHERE invoice_id=$1 AND status <> 'Rejected' AND is_deleted=false LIMIT 1`, [id])).rows.length) throw conflict('A claim already exists for this invoice. Change the co-pay before the claim is made, or reject the claim first.');
    const old = { patient_share: Number(inv.patient_share), manual: inv.copay_manual };
    const pct = Number(inv.gross) > 0 ? (Number(inv.discount) / Number(inv.gross)) * 100 : 0;
    if (reset) {
      await client.query(`UPDATE "billing"."invoices" SET copay_manual=false, copay_note=NULL WHERE id=$1`, [id]);
      await billing.reprice(client, id, { discountPct: pct });
    } else {
      const patient = Math.min(amount, Number(inv.net));
      if (Number(inv.paid) - patient > 0.005) throw conflict(`The patient has already paid ${Number(inv.paid).toFixed(2)}, which is more than this co-pay. Refund the difference first.`);
      await client.query(`UPDATE "billing"."invoices" SET patient_share=$2, payer_share=$3, copay_manual=true, copay_note=$4, updated_at=now(), updated_by=$5 WHERE id=$1`,
        [id, patient, round2(Number(inv.net) - patient), reason, req.user.id]);
      await billing.refreshInvoice(client, id);
    }
    const after = (await client.query(`SELECT patient_share, payer_share, paid, balance, status, copay_manual FROM "billing"."invoices" WHERE id=$1`, [id])).rows[0];
    await audit(client, req.user, 'COPAY_MANUAL', 'invoices', id, { from: old, to: reset ? 'plan rules' : amount, reason }, req.ip);
    return after;
  });
  res.json(out);
}));

module.exports = router;
