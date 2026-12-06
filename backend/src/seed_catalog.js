'use strict';
/**
 * Loads the default Qatar catalogue: drugs, lab tests, radiology, procedures, dental, vaccines, ICD-10 diagnoses.
 * Safe to run any time: existing rows (same code / same drug) are skipped, nothing is overwritten.
 *   npm run db:catalog        (also runs automatically after seed on first start; set CATALOG=false to skip)
 * Prices are indicative QAR defaults. Review them in Billing > Service Master and Pharmacy > Drug Master before go-live.
 */
const db = require('./db');
const DRUGS = require('./catalog/drugs');
const { LAB, RAD, OTHER } = require('./catalog/services');
const DX = require('./catalog/diagnoses');
const VACC = require('./catalog/vaccines');
const M = require('./catalog/masters');
const X = require('./catalog/extra');

const n = (v) => (v === '-' || v === '' || v === undefined ? null : Number(v));
const FORM_UNIT = { Tablet: 'tab', Capsule: 'cap', Syrup: 'bottle', Injection: 'vial', Cream: 'tube', Drops: 'bottle', Inhaler: 'inhaler', Other: 'unit' };
const SCHED = { C: 'Controlled', N: 'Narcotic' };

async function loadCatalog(c) {
  await loadDepartments(c);
  const out = { drugs: 0, lab_tests: 0, radiology: 0, services: 0, diagnoses: 0, vaccines: 0, masters: 0 };
  const dept = {};
  for (const r of (await c.query(`SELECT id, code FROM "admin"."departments" WHERE is_deleted=false`)).rows) dept[r.code] = r.id;
  const svcId = async (code) => (await c.query(`SELECT id FROM "billing"."services" WHERE code=$1 AND is_deleted=false`, [code])).rows[0]?.id;
  const addSvc = async (code, name, category, d, price, covered, preauth) => {
    const r = await c.query(
      `INSERT INTO "billing"."services"(code,name,category,department_id,price,covered,needs_preauth,taxable,active) VALUES ($1,$2,$3,$4,$5,$6,$7,false,true) ON CONFLICT DO NOTHING RETURNING id`,
      [code, name, category, dept[d] || null, price, covered, preauth]);
    if (r.rowCount) { out.services++; return r.rows[0].id; }
    return svcId(code);
  };

  // consultations, procedures, dental, vaccines, certificates
  for (const l of [...OTHER, ...X.OTHER]) {
    const [code, name, category, d, price, covered, preauth] = l.split('|');
    await addSvc(code, name, category, d, Number(price), covered === '1', preauth === '1');
  }

  // lab: billing service + test catalogue row
  for (const l of [...LAB, ...X.LAB]) {
    const [code, name, sample, unit, lo, hi, clo, chi, tat, price] = l.split('|');
    if ((await c.query(`SELECT 1 FROM "lab"."lab_tests" WHERE code=$1`, [code])).rowCount) continue;
    const sid = await addSvc(`LAB-${code}`, name, 'Lab', 'LAB', Number(price), true, false);
    const r = await c.query(
      `INSERT INTO "lab"."lab_tests"(code,name,service_id,sample_type,unit,ref_low,ref_high,critical_low,critical_high,tat_hours,outsourced,active) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,false,true) ON CONFLICT DO NOTHING`,
      [code, name, sid, sample, unit === '-' ? null : unit, n(lo), n(hi), n(clo), n(chi), n(tat)]);
    out.lab_tests += r.rowCount;
  }

  // radiology: modalities + billing services
  const MOD = { XR: ['X-Ray', 'Rad 1'], US: ['Ultrasound', 'Rad 2'], CT: ['CT Scan', 'Rad 3'], MRI: ['MRI', 'Rad 4'], MG: ['Mammography', 'Rad 5'], DX: ['Bone Densitometry (DEXA)', 'Rad 5'] };
  for (const [code, [name, room]] of Object.entries(MOD)) {
    if (!(await c.query(`SELECT 1 FROM "radiology"."imaging_modalities" WHERE code=$1`, [code])).rowCount) {
      await c.query(`INSERT INTO "radiology"."imaging_modalities"(name,code,room,active) VALUES ($1,$2,$3,true)`, [name, code, room]);
    }
  }
  for (const l of [...RAD, ...X.RAD]) {
    const [code, name, , price, pre] = l.split('|');
    const id = await addSvc(code, name, 'Radiology', 'RAD', Number(price), true, pre === '1');
    if (id) out.radiology++;
  }

  // drugs (skip when the same generic + strength + form already exists)
  const used = new Set((await c.query(`SELECT code FROM "pharmacy"."drugs"`)).rows.map((r) => r.code));
  for (const l of [...DRUGS, ...X.DRUGS]) {
    const [generic, brand, form, strength, price, rx, sch] = l.split('|');
    const dup = await c.query(`SELECT 1 FROM "pharmacy"."drugs" WHERE lower(generic_name)=lower($1) AND lower(coalesce(strength,''))=lower($2) AND form=$3 AND is_deleted=false`, [generic, strength, form]);
    if (dup.rowCount) continue;
    const base = (generic.replace(/[^A-Za-z]/g, '').slice(0, 5) + (strength.match(/\d+(\.\d+)?/) || [''])[0].replace('.', '') + form[0]).toUpperCase();
    let code = base, i = 1; while (used.has(code)) code = `${base}${++i}`; used.add(code);
    await c.query(
      `INSERT INTO "pharmacy"."drugs"(code,generic_name,brand_name,form,strength,unit,schedule,price,reorder_level,requires_prescription,active) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,true)`,
      [code, generic, brand, form, strength, FORM_UNIT[form] || 'unit', SCHED[sch] || 'Normal', Number(price), sch ? 20 : 20, rx === '1']);
    out.drugs++;
  }

  // diagnoses
  for (const l of [...DX, ...X.DX]) {
    const i = l.indexOf('|');
    const r = await c.query(`INSERT INTO "clinical"."diagnosis_codes"(code,description,code_system,active) VALUES ($1,$2,'ICD-10',true) ON CONFLICT DO NOTHING`, [l.slice(0, i), l.slice(i + 1)]);
    out.diagnoses += r.rowCount;
  }
  // vaccines + Qatar routine schedule (schedule rows only added when the vaccine has none yet)
  for (const l of VACC) {
    const [code, name, protects, route, site, doses] = l.split('|');
    let id = (await c.query(`SELECT id FROM "clinical"."vaccines" WHERE code=$1`, [code])).rows[0]?.id;
    if (!id) {
      id = (await c.query(`INSERT INTO "clinical"."vaccines"(code,name,protects_against,route,usual_site,active) VALUES ($1,$2,$3,$4,$5,true) RETURNING id`, [code, name, protects, route, site])).rows[0].id;
      out.vaccines++;
    }
    if ((await c.query(`SELECT 1 FROM "clinical"."vaccine_schedule" WHERE vaccine_id=$1`, [id])).rowCount) continue;
    for (const d of (doses || '').split(';').filter(Boolean)) {
      const [dose, age, win, routine, label] = d.split(':');
      await c.query(`INSERT INTO "clinical"."vaccine_schedule"(vaccine_id,dose_no,label,due_age_months,window_months,routine) VALUES ($1,$2,$3,$4,$5,$6)`, [id, Number(dose), label || null, Number(age), Number(win), routine === '1']);
    }
  }
  await loadMasters(c, out);
  return out;
}

async function loadDepartments(c) {
  for (const l of M.DEPARTMENTS) {
    const [code, name, type] = l.split('|');
    if (!(await c.query(`SELECT 1 FROM "admin"."departments" WHERE (code=$1 OR lower(name)=lower($2)) AND is_deleted=false`, [code, name])).rowCount) await c.query(`INSERT INTO "admin"."departments"(code,name,type,active) VALUES ($1,$2,$3,true)`, [code, name, type]);
  }
}

/** Reference masters: departments, specialities, nationalities, insurers + plans, rejection codes, chart of accounts, lab panels, packages, templates, drug interactions. Existing rows are never changed or duplicated. */
async function loadMasters(c, out) {
  const has = async (sql, args) => (await c.query(sql, args)).rowCount > 0;
  const add = async (sql, args) => { const r = await c.query(sql, args); out.masters += r.rowCount; return r; };
  for (const l of M.SPECIALITIES) {
    const [name, ar] = l.split('|');
    if (await has(`SELECT 1 FROM "admin"."specialities" WHERE lower(name)=lower($1) AND is_deleted=false`, [name])) await c.query(`UPDATE "admin"."specialities" SET name_ar=$2 WHERE lower(name)=lower($1) AND name_ar IS NULL`, [name, ar]);
    else await add(`INSERT INTO "admin"."specialities"(name,name_ar) VALUES ($1,$2)`, [name, ar]);
  }
  for (const l of M.NATIONALITIES) {
    const [name, iso, ar] = l.split('|');
    if (await has(`SELECT 1 FROM "admin"."nationalities" WHERE (lower(name)=lower($1) OR iso_code=$2) AND is_deleted=false`, [name, iso])) await c.query(`UPDATE "admin"."nationalities" SET name_ar=COALESCE(name_ar,$3), iso_code=COALESCE(iso_code,$2) WHERE (lower(name)=lower($1) OR iso_code=$2) AND is_deleted=false`, [name, iso, ar]);
    else await add(`INSERT INTO "admin"."nationalities"(name,iso_code,name_ar) VALUES ($1,$2,$3)`, [name, iso, ar]);
  }
  const payer = {};
  for (const l of M.PAYERS) {
    const [code, name, type, fmt] = l.split('|');
    let id = (await c.query(`SELECT id FROM "insurance"."payers" WHERE (code=$1 OR lower(name)=lower($2)) AND is_deleted=false`, [code, name])).rows[0]?.id;
    if (!id) { id = (await add(`INSERT INTO "insurance"."payers"(code,name,type,claim_format,credit_days,active) VALUES ($1,$2,$3,$4,60,true) RETURNING id`, [code, name, type, fmt])).rows[0].id; }
    payer[code] = id;
  }
  for (const l of M.PLANS) {
    const [pc, name, copay, cap, limit, net] = l.split('|');
    if (!payer[pc] || await has(`SELECT 1 FROM "insurance"."plans" WHERE payer_id=$1 AND lower(name)=lower($2) AND is_deleted=false`, [payer[pc], name])) continue;
    await add(`INSERT INTO "insurance"."plans"(payer_id,name,copay_pct,copay_max,annual_limit,network,active) VALUES ($1,$2,$3,$4,$5,$6,true)`, [payer[pc], name, Number(copay), Number(cap), Number(limit), net]);
  }
  for (const l of M.REJECTIONS) { const [code, description, category] = l.split('|'); if (!(await has(`SELECT 1 FROM "insurance"."rejection_codes" WHERE code=$1 AND is_deleted=false`, [code]))) await add(`INSERT INTO "insurance"."rejection_codes"(code,description,category) VALUES ($1,$2,$3)`, [code, description, category]); }
  for (const l of M.LEDGER) { const [code, name, type] = l.split('|'); if (!(await has(`SELECT 1 FROM "finance"."ledger_accounts" WHERE code=$1 AND is_deleted=false`, [code]))) await add(`INSERT INTO "finance"."ledger_accounts"(code,name,type,active) VALUES ($1,$2,$3,true)`, [code, name, type]); }
  for (const l of M.LAB_PANELS) {
    const [name, desc, codes] = l.split('|');
    if (await has(`SELECT 1 FROM "lab"."lab_panels" WHERE lower(name)=lower($1) AND is_deleted=false`, [name])) continue;
    const pid = (await add(`INSERT INTO "lab"."lab_panels"(name,description,active) VALUES ($1,$2,true) RETURNING id`, [name, desc])).rows[0].id;
    for (const t of codes.split(' ')) { const tid = (await c.query(`SELECT id FROM "lab"."lab_tests" WHERE code=$1 AND is_deleted=false`, [t])).rows[0]?.id; if (tid) await c.query(`INSERT INTO "lab"."lab_panel_tests"(panel_id,test_id) VALUES ($1,$2)`, [pid, tid]); }
  }
  for (const l of M.PACKAGES) {
    const [name, price, desc, items] = l.split('|');
    if (await has(`SELECT 1 FROM "billing"."packages" WHERE lower(name)=lower($1) AND is_deleted=false`, [name])) continue;
    const pid = (await add(`INSERT INTO "billing"."packages"(name,price,description,active) VALUES ($1,$2,$3,true) RETURNING id`, [name, Number(price), desc])).rows[0].id;
    for (const code of items.split('+')) { const sid = (await c.query(`SELECT id FROM "billing"."services" WHERE code=$1 AND is_deleted=false`, [code])).rows[0]?.id; if (sid) await c.query(`INSERT INTO "billing"."package_items"(package_id,service_id,qty) VALUES ($1,$2,1)`, [pid, sid]); }
  }
  for (const l of M.TEMPLATES) {
    const [name, type, language, subject, body] = l.split('|');
    if (!(await has(`SELECT 1 FROM "admin"."templates" WHERE lower(name)=lower($1) AND is_deleted=false`, [name]))) await add(`INSERT INTO "admin"."templates"(name,type,language,subject,body,active) VALUES ($1,$2,$3,$4,$5,true)`, [name, type, language, subject, body]);
  }
  // drug interactions are stored once per pair using one representative drug of each generic; the prescribing check matches on the generic name
  const rep = {};
  for (const r of (await c.query(`SELECT lower(generic_name) g, min(id) id FROM "pharmacy"."drugs" WHERE is_deleted=false GROUP BY 1`)).rows) rep[r.g] = r.id;
  const SEV = { 1: 'Minor', 2: 'Moderate', 3: 'Major', 4: 'Contraindicated' };
  for (const l of M.INTERACTIONS) {
    const [a, b, sev, note] = l.split('|');
    if (!rep[a] || !rep[b]) continue;
    if (await has(`SELECT 1 FROM "pharmacy"."drug_interactions" di JOIN "pharmacy"."drugs" x ON x.id=di.drug_a_id JOIN "pharmacy"."drugs" y ON y.id=di.drug_b_id
      WHERE di.is_deleted=false AND ((lower(x.generic_name)=$1 AND lower(y.generic_name)=$2) OR (lower(x.generic_name)=$2 AND lower(y.generic_name)=$1))`, [a, b])) continue;
    await add(`INSERT INTO "pharmacy"."drug_interactions"(drug_a_id,drug_b_id,severity,note) VALUES ($1,$2,$3,$4)`, [rep[a], rep[b], SEV[sev], note]);
  }
}

module.exports = { loadCatalog };

if (require.main === module) {
  (async () => {
    await db.assertDedicatedDb();
    const c = await db.pool.connect();
    try {
      await c.query('BEGIN');
      const r = await loadCatalog(c);
      await c.query('COMMIT');
      console.log(`Catalogue loaded: ${r.drugs} drugs, ${r.lab_tests} lab tests, ${r.radiology} imaging services, ${r.services} new billing services, ${r.diagnoses} diagnosis codes, ${r.masters} reference rows, ${r.vaccines} vaccines.`);
    } catch (e) { await c.query('ROLLBACK'); throw e; } finally { c.release(); await db.pool.end(); }
  })().catch((e) => { console.error(e.message); process.exit(1); });
}
