'use strict';
/** Insurance overview: what to chase today (unclaimed bills, filing deadlines, payer dues, rejections, pre-auths, policies). */
const express = require('express');
const db = require('../db');
const { wrap, need, today } = require('../lib');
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

module.exports = router;
