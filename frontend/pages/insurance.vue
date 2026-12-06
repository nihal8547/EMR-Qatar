<script setup lang="ts">
definePageMeta({ perm: 'claims.work' })
const { api } = useApi(); const { err } = useUi()
const d = ref<any>(null)
async function load() { try { d.value = await api('/insurance/overview') } catch (e) { err(e) } }
onMounted(load)
const money = (v: any) => Number(v || 0).toLocaleString('en-QA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const day = (v: any) => String(v || '').slice(0, 10)
const sevOf = (n: number) => (n < 0 ? 'red' : n <= 7 ? 'amber' : 'grey')
</script>

<template>
  <div>
    <h1>Insurance Overview</h1>
    <p class="muted small" style="margin-top:-6px">What needs chasing today: bills not yet claimed, filing deadlines, money payers owe, rejections, waiting approvals and policies.</p>
    <div v-if="!d" class="muted">Loading…</div>
    <template v-else>
      <div class="cards">
        <div class="card"><div class="muted small">Not yet claimed</div><div style="font-size:22px;font-weight:600">{{ d.unclaimed.count }}</div><div class="muted small">QAR {{ money(d.unclaimed.amount) }}</div></div>
        <div class="card"><div class="muted small">Past filing deadline</div><div style="font-size:22px;font-weight:600;color:#b00020">{{ d.unclaimed.overdue }}</div><div class="muted small">{{ d.unclaimed.due_soon }} more due within 7 days</div></div>
        <div class="card"><div class="muted small">Open rejections</div><div style="font-size:22px;font-weight:600">{{ d.open_rejections }}</div></div>
        <div class="card"><div class="muted small">Approvals waiting</div><div style="font-size:22px;font-weight:600">{{ d.preauth.waiting }}</div><div class="muted small">{{ d.preauth.over_2_days }} waiting 2+ days</div></div>
        <div class="card"><div class="muted small">Policies ending in 30 days</div><div style="font-size:22px;font-weight:600">{{ d.policies_expiring.count }}</div></div>
      </div>

      <div class="card flush"><div class="bar" style="padding:10px 12px"><h2 style="margin:0">Bills not yet claimed</h2><div class="sp"></div><NuxtLink to="/claims-workbench" class="btn sm">Open Claims Workbench</NuxtLink></div>
        <table class="t"><thead><tr><th>Invoice</th><th>Patient</th><th>Payer</th><th>Visit</th><th class="right">Insurer share</th><th>Filing deadline</th></tr></thead><tbody>
          <tr v-for="r in d.unclaimed.rows" :key="r.id"><td>{{ r.invoice_no }}</td><td>{{ r.full_name }} <span class="muted small">{{ r.mrn }}</span></td><td>{{ r.payer }}</td><td>{{ day(r.visit_date) }}</td><td class="right">{{ money(r.amount) }}</td>
            <td><span class="badge" :class="sevOf(r.days_left)">{{ day(r.deadline) }} · {{ r.days_left < 0 ? Math.abs(r.days_left) + ' d late' : r.days_left + ' d left' }}</span></td></tr>
          <tr v-if="!d.unclaimed.rows.length"><td colspan="6" class="muted">Everything is claimed. 👍</td></tr></tbody></table></div>

      <div class="card flush"><div class="bar" style="padding:10px 12px"><h2 style="margin:0">Payers: money owed and rejections</h2></div>
        <table class="t"><thead><tr><th>Payer</th><th class="right">Sent</th><th class="right">Paid</th><th class="right">Outstanding</th><th class="right">Overdue (past credit days)</th><th class="right">Rejection rate</th></tr></thead><tbody>
          <tr v-for="p in d.payers" :key="p.id"><td>{{ p.name }} <span class="muted small">{{ p.credit_days }} d credit</span></td><td class="right">{{ money(p.submitted) }}</td><td class="right">{{ money(p.paid) }}</td><td class="right">{{ money(p.outstanding) }}</td>
            <td class="right"><b :style="Number(p.overdue) > 0 ? 'color:#b00020' : ''">{{ money(p.overdue) }}</b></td><td class="right">{{ p.rejection_rate }}%</td></tr>
          <tr v-if="!d.payers.length"><td colspan="6" class="muted">No claims yet.</td></tr></tbody></table></div>

      <div class="cards" style="align-items:flex-start">
        <div class="card" style="flex:1;min-width:300px"><h2 style="margin-top:0">Top rejection reasons</h2>
          <div v-for="r in d.rejection_reasons" :key="r.code + r.description" class="bar" style="margin:4px 0"><span><b>{{ r.code }}</b> {{ r.description }}</span><div class="sp"></div><span class="badge grey">{{ r.n }}</span></div>
          <div v-if="!d.rejection_reasons.length" class="muted">No rejections recorded.</div></div>
        <div class="card" style="flex:1;min-width:300px"><h2 style="margin-top:0">Approvals waiting from insurer</h2>
          <div v-for="r in d.preauth.rows" :key="r.auth_no" class="bar" style="margin:4px 0"><span>{{ r.service }} — {{ r.full_name }}</span><div class="sp"></div><span class="badge" :class="r.days_waiting >= 2 ? 'amber' : 'grey'">{{ r.days_waiting }} d</span></div>
          <div v-if="!d.preauth.rows.length" class="muted">Nothing waiting.</div></div>
      </div>

      <div class="cards" style="align-items:flex-start">
        <div class="card" style="flex:1;min-width:300px"><h2 style="margin-top:0">Policies ending soon</h2>
          <div v-for="r in d.policies_expiring.rows" :key="r.policy_no" class="bar" style="margin:4px 0"><span>{{ r.full_name }} <span class="muted small">{{ r.policy_no }} · {{ r.payer }}</span></span><div class="sp"></div><span class="badge amber">{{ day(r.valid_to) }}</span></div>
          <div v-if="!d.policies_expiring.rows.length" class="muted">None.</div></div>
        <div class="card" style="flex:1;min-width:300px"><h2 style="margin-top:0">Close to annual limit (80%+)</h2>
          <div v-for="r in d.near_annual_limit" :key="r.policy_no" class="bar" style="margin:4px 0"><span>{{ r.full_name }} <span class="muted small">{{ r.policy_no }}</span></span><div class="sp"></div><span class="badge" :class="r.pct >= 100 ? 'red' : 'amber'">{{ r.pct }}%</span></div>
          <div v-if="!d.near_annual_limit.length" class="muted">None.</div></div>
      </div>
      <p><button class="sm" @click="load">↻ Refresh</button></p>
    </template>
  </div>
</template>
