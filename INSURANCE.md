# Insurance: how it works in real life, and how this system handles it

## The players
- **Patient** holds an insurance card (policy no, member ID, plan, validity).
- **Insurer / TPA** (third-party administrator) decides what is covered and pays the clinic.
- **Clinic** treats the patient, collects the patient's share, then claims the rest from the insurer.

## The real flow, step by step
1. **Card and eligibility (front desk).** Copy the card, check on the payer portal that the policy is active, not expired and the member is covered at this clinic (network). *Here:* Patient Policies + the eligibility check at check-in.
2. **Co-pay at the desk.** The plan decides what the patient pays: a percentage (e.g. 20%), a fixed amount on consultation (e.g. QAR 50), a deductible (patient pays the first X), a per-visit cap, and services that are not covered at all (the patient pays 100%). *Here:* Plans + **Benefit rules by category**; the split is shown at check-in and on every bill.
3. **Pre-authorisation (pre-approval).** Expensive or special services (MRI, CT, surgery, some drugs, dental work) need the insurer's approval before the service. The clinic sends the request with diagnosis and estimate; the insurer approves fully, partly (approved amount) or rejects, with a reference and an expiry date. Without approval the claim is usually refused. *Here:* services marked "needs pre-auth" raise a request automatically; the claim check blocks lines that have no valid approval.
4. **Treatment and coding.** The doctor records the diagnosis (ICD-10) and the clinic bills services with codes. A claim without a diagnosis or code is rejected. *Here:* the claim check demands a diagnosis and service codes.
5. **Claim creation and scrubbing.** After the visit the clinic builds a claim from the invoice (only the insurer's share) and checks it for mistakes before sending. *Here:* Claims Workbench: create from invoice, **Scrub** (policy valid on the visit date, annual limit, eligibility, diagnosis, codes, pre-auth, duplicates, **filing deadline**).
6. **Submission.** Claims are sent in batches (daily / weekly / monthly) by portal, file upload or e-claim. Each payer has a **filing deadline** (often 30-90 days from the visit); late claims can be refused. *Here:* Submit creates a batch per payer; the payer has a "filing deadline (days)" setting.
7. **Adjudication.** The insurer pays in full, pays part (short-pay for a non-covered item, limit or price difference), or rejects with a reason code (eligibility, authorisation, coding, documentation, duplicate...). *Here:* record the decision; rejected claims go to the Rejection Worklist.
8. **Remittance.** The insurer pays the clinic in one bank transfer for many claims and sends a remittance advice listing what was paid and what was cut. *Here:* Remittance Advice: enter the lines, check they add up, **Post to claims**.
9. **Rejections and appeals.** The clinic corrects the cause (add the missing approval, fix the code, send the document) and resubmits or appeals within the payer's time limit. Unrecoverable amounts are written off. *Here:* Rejection Worklist, appeal, write-offs.
10. **Follow-up.** Money is "overdue" when the payer's credit days (e.g. 60) have passed. Finance chases the biggest overdue payers and watches the rejection rate. *Here:* **Insurance Overview** and the claims ageing report.

## Where the money goes (example, plan 20% co-pay, deductible 0)
Bill QAR 500 for a covered lab test: patient pays 100 at the desk, insurer owes 400. The clinic claims 400. If the insurer short-pays 40, the clinic either appeals or writes the 40 off.

## Working without a payer connection (optional)
No link to the payer's system is needed. Each payer (Insurance Companies / TPAs) has an **Eligibility check** setting:
- **Built-in check**: the system checks policy status and dates (blocks a not-eligible visit except Emergency).
- **Manual confirmation**: the visit starts normally, eligibility shows "Not checked", and staff confirm on the payer portal or by phone, then record *Eligible / Not eligible* with the payer's reference (Start Visit screen or Cashier Desk). Every confirmation is kept in Eligibility Checks and the audit log. Claims are held back by the claim check until eligibility is confirmed.
- **Not required**: no check at all.
Claim format *Manual* means you submit the claim batch on the payer portal yourself.

## Manual co-pay
The plan rules calculate the co-pay, but the payer's card or portal sometimes shows a different amount. Users with the permission *Enter / change the patient co-pay manually* can:
- type the co-pay at **Start Visit** (optional field; the estimate and the first invoice use it), or
- use **Set co-pay** on the invoice in the Cashier Desk (a reason is required), and **Use plan rules** to go back.
The patient pays exactly that amount (never more than the bill) and the rest goes to the insurer's share and the claim. The amount stays when more charges are added. It cannot be changed once a claim exists, and not below what the patient already paid (refund first). Every change is audited. The patient then pays the co-pay in the normal way (cash, card) at the desk.

## What this system does and does not do
Does: policy + plan + category rules, split at billing, pre-auth tracking, claim check, batches, decisions, remittance posting, rejection worklist, ageing, filing deadlines, annual-limit watch, one overview page for the insurance clerk.

Does not (yet): talk to payer portals or e-claim systems directly (eligibility is built-in or confirmed by hand; submission produces a batch you upload or enter on the payer's portal), adjudicate line by line (a claim is accepted, partly paid or rejected as a whole), or track a deductible across several visits in a year (it applies per visit). Check each payer's own rules and the current Qatar regulations before go-live; they differ by payer and change.
