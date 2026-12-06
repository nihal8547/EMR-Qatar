// Insurance: benefit rules / deductible in the patient-insurer split, rule validation, overview. Run on db:reset:demo with the server up.
const { computeSplit } = require('../src/billingCore');
const B='http://localhost:4000/api';const call=async(t,m,p,b)=>{const r=await fetch(B+p,{method:m,headers:{'content-type':'application/json',authorization:'Bearer '+t},body:b?JSON.stringify(b):undefined});let d=null;try{d=await r.json()}catch{}return{s:r.status,d}};
const out=[];const ck=(n,c,x)=>out.push((c?'PASS ':'FAIL ')+n+(c?'':' '+String(JSON.stringify(x)).slice(0,300)));
const eq=(a,b)=>Math.abs(a-b)<0.01;
// ---- pure split maths ----
const ch=(amount,category,covered=true)=>({amount,category,covered});
const plan={copay_pct:20,copay_max:0,deductible:0,rules:[]};
let r=computeSplit({charges:[ch(100,'Lab')],payer_type:'Insurance',plan});ck('default 20% co-pay',eq(r.patient_share,20)&&eq(r.payer_share,80),r);
r=computeSplit({charges:[ch(100,'Lab')],payer_type:'Insurance',plan:{...plan,deductible:30}});ck('deductible 30 then 20% of 70 = 44',eq(r.patient_share,44),r);
r=computeSplit({charges:[ch(20,'Lab')],payer_type:'Insurance',plan:{...plan,deductible:30}});ck('deductible larger than bill: patient pays all',eq(r.patient_share,20)&&eq(r.payer_share,0),r);
r=computeSplit({charges:[ch(100,'Dental')],payer_type:'Insurance',plan:{...plan,rules:[{category:'Dental',covered:false}]}});ck('dental excluded by rule: patient pays 100',eq(r.patient_share,100),r);
r=computeSplit({charges:[ch(100,'Dental',false)],payer_type:'Insurance',plan:{...plan,rules:[{category:'Dental',covered:true,copay_pct:50}]}});ck('rule can cover a category, own 50%',eq(r.patient_share,50),r);
r=computeSplit({charges:[ch(200,'Consultation')],payer_type:'Insurance',plan:{...plan,rules:[{category:'Consultation',covered:true,copay_pct:0,copay_fixed:50}]}});ck('fixed co-pay 50 on consultation',eq(r.patient_share,50)&&eq(r.payer_share,150),r);
r=computeSplit({charges:[ch(30,'Consultation')],payer_type:'Insurance',plan:{...plan,rules:[{category:'Consultation',covered:true,copay_pct:0,copay_fixed:50}]}});ck('fixed co-pay never above the line',eq(r.patient_share,30),r);
r=computeSplit({charges:[ch(100,'Consultation'),ch(100,'Lab')],payer_type:'Insurance',plan:{...plan,rules:[{category:'Lab',covered:true,copay_pct:0,copay_fixed:0}]}});ck('mixed: consult 20% + lab 0% = 20',eq(r.patient_share,20),r);
r=computeSplit({charges:[ch(100,'Lab'),ch(100,'Radiology')],payer_type:'Insurance',plan:{...plan,copay_pct:50,copay_max:30}});ck('co-pay cap 30',eq(r.patient_share,30),r);
r=computeSplit({charges:[ch(100,'Lab')],payer_type:'Insurance',plan:{...plan,rules:[{category:'Lab',covered:true,copay_pct:0,copay_fixed:0}]},discountPct:10});ck('zero co-pay rule with 0 is honoured (not default)',eq(r.patient_share,0),r);
r=computeSplit({charges:[ch(100,'Lab')],payer_type:'Cash',plan});ck('cash patient pays all',eq(r.patient_share,100));
r=computeSplit({charges:[ch(100,'Lab'),ch(50,'Dental',false)],payer_type:'Corporate',plan:null});ck('corporate: only uncovered paid by patient',eq(r.patient_share,50),r);
// ---- API ----
(async()=>{const L=async u=>(await (await fetch(B+'/auth/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({username:u,password:'Demo@12345'})})).json()).token;
const adm=await L('admin'),claims=await L('claims'),lab=await L('lab');
const plans=(await call(adm,'GET','/r/plans?limit=50')).d.rows;const pl=plans[0];
ck('plans exist',!!pl);
const x1=await call(adm,'POST','/r/plan_rules',{plan_id:pl.id,category:'Dental',covered:false});ck('rule created',x1.s===201,x1);
ck('duplicate category rule rejected',(await call(adm,'POST','/r/plan_rules',{plan_id:pl.id,category:'Dental',covered:true})).s===409);
ck('co-pay % over 100 rejected',(await call(adm,'POST','/r/plan_rules',{plan_id:pl.id,category:'Lab',covered:true,copay_pct:150})).s===400);
ck('not-covered with fixed co-pay rejected',(await call(adm,'POST','/r/plan_rules',{plan_id:pl.id,category:'Other',covered:false,copay_fixed:20})).s===400);
const upd=await call(adm,'PUT','/r/plans/'+pl.id,{...pl,deductible:25});ck('plan deductible saved',upd.s===200&&Number(upd.d.deductible)===25,upd);
// estimate through the real visit price preview uses the rules
const pm=(await call(adm,'GET','/r/policy_members?limit=100')).d.rows.find(p=>Number(p.plan_id)===pl.id);
if(pm){const users=(await call(adm,'GET','/r/users?limit=200')).d.rows;const doc=users.find(u=>u.username==='drravi');
  const e=await call(adm,'GET',`/visits/price-preview?doctor_id=${doc.id}&visit_type=OPD&payer_type=Insurance&policy_id=${pm.id}`);
  ck('insurance estimate returns deductible',e.s===200&&e.d.plan&&Number(e.d.plan.deductible)===25,e);
  ck('estimate patient share includes deductible (>=25 or full price)',e.s===200&&Number(e.d.patient_share)>=Math.min(25,Number(e.d.net))-0.01,e.d);}
else ck('(no policy on first plan; estimate skipped)',true);
const ov=await call(claims,'GET','/insurance/overview');ck('overview works',ov.s===200&&ov.d.unclaimed&&Array.isArray(ov.d.payers)&&ov.d.preauth,ov);
ck('overview needs claims.work',(await call(lab,'GET','/insurance/overview')).s===403);
const py=(await call(adm,'GET','/r/payers?limit=5')).d.rows[0];const pu=await call(adm,'PUT','/r/payers/'+py.id,{...py,filing_days:30});ck('payer filing days saved',pu.s===200&&Number(pu.d.filing_days)===30,pu);
console.log(out.join('\n'));process.exit(out.some(x=>x.startsWith('FAIL'))?1:0)})();
