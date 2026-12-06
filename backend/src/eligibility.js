'use strict';
/**
 * Eligibility at check-in. The connection to the payer is optional, each payer chooses how it works:
 *  - Built-in check (default): policy status and dates are checked by the system.
 *  - Manual confirmation: staff confirm on the payer portal / by phone and record it; the visit is never blocked.
 *  - Not required: no check (e.g. the payer guarantees by card).
 */
const { today } = require('./lib');

async function decide(client, policy, visitType) {
  const payer = (await client.query(`SELECT eligibility_mode FROM "insurance"."payers" WHERE id=$1`, [policy.payer_id])).rows[0];
  const mode = (payer && payer.eligibility_mode) || 'Built-in check';
  const t = today();
  let dateMsg = null;
  if (policy.status !== 'Active') dateMsg = `Policy status is ${policy.status}`;
  else if (policy.valid_from && policy.valid_from > t) dateMsg = `Policy starts on ${policy.valid_from}`;
  else if (policy.valid_to < t) dateMsg = `Policy expired on ${policy.valid_to}`;
  if (mode === 'Not required') return { mode, status: 'Not required', record: null, block: null, warn: null };
  if (mode === 'Manual confirmation') {
    return { mode, status: 'Not checked', record: { status: 'Pending', response: 'Waiting for manual confirmation (payer portal or phone)' }, block: null,
      warn: dateMsg ? `The policy dates in the system say: ${dateMsg}. Confirm with the payer, then record the confirmation.` : 'Eligibility must be confirmed with the payer (portal or phone). Record the confirmation on the visit.' };
  }
  const status = dateMsg ? 'Not eligible' : 'Eligible';
  return { mode, status, record: { status, response: dateMsg || 'Policy active and within validity dates (built-in check)' },
    block: status === 'Not eligible' && visitType !== 'Emergency' ? `Not eligible: ${dateMsg}.` : null,
    warn: status === 'Not eligible' ? `Emergency visit proceeds although insurance is not valid (${dateMsg}). Billing will treat the payer share carefully.` : null };
}
module.exports = { decide };
