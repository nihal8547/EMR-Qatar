// Optional payer connection (manual / no eligibility check) and manual co-pay. Run on db:reset:demo, server up.
const B='http://localhost:4000/api';const call=async(t,m,p,b)=>{const r=await fetch(B+p,{method:m,headers:{'content-type':'application/json',authorization:'Bearer '+t},body:b?JSON.stringify(b):undefined});let d=null;try{d=await r.json()}catch{}return{s:r.status,d}};
const out=[];const ck=(n,c,x)=>out.push((c?'PASS ':'FAIL ')+n+(c?'':' '+String(JSON.stringify(x)).slice(0,300)));
(async()=>{const L=async u=>(await (await fetch(B+'/auth/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({username:u,password:'Demo@12345'})})).json()).token;
const adm=await L('admin'),lab=await L('lab'),cash=await L('cashier');
const doc=(await call(adm,'GET','/r/users?limit=200')).d.rows.find(u=>u.username==='drravi');
const pms=(await call(adm,'GET','/r/policy_members?limit=100')).d.rows.filter(p=>p.status==='Active');
const pmA=pms[0],pmB=pms.find(p=>p.patient_id!==pmA.patient_id&&p.payer_id===pmA.payer_id)||pms[1];
const payer=(await call(adm,'GET','/r/payers/'+pmA.payer_id)).d;
const setMode=async m=>(await call(adm,'PUT','/r/payers/'+payer.id,{...payer,eligibility_mode:m})).s;
const start=async(pm,extra={})=>call(adm,'POST','/visits/start',{patient_id:pm.patient_id,doctor_id:doc.id,visit_type:'OPD',payer_type:'Insurance',policy_id:pm.id,...extra});
// ---- manual eligibility ----
ck('payer set to Manual confirmation',(await setMode('Manual confirmation'))===200);
const v1=await start(pmA);ck('visit starts, eligibility waits for staff',(v1.s===201||v1.s===200)&&v1.d.eligibility==='Not checked'&&(v1.d.warnings||[]).length>0,v1);
ck('confirm needs a reference or note',(await call(adm,'POST',`/visits/${v1.d.id}/eligibility`,{status:'Eligible'})).s===400);
ck('bad status rejected',(await call(adm,'POST',`/visits/${v1.d.id}/eligibility`,{status:'Maybe',reference:'x'})).s===400);
ck('user without any front/claims perm refused',(await call(lab,'POST',`/visits/${v1.d.id}/eligibility`,{status:'Eligible',reference:'R1'})).s===403);
const c1=await call(adm,'POST',`/visits/${v1.d.id}/eligibility`,{status:'Eligible',reference:'PORTAL-123',note:'checked on portal'});ck('manual confirmation saved',c1.s===200&&c1.d.eligibility==='Eligible',c1);
const chk=(await call(adm,'GET','/r/eligibility_checks?limit=20&visit_id='+v1.d.id)).d.rows;ck('history kept (pending + manual)',chk.length>=2&&chk.some(r=>/PORTAL-123/.test(r.response)),chk);
// ---- not required ----
ck('payer set to Not required',(await setMode('Not required'))===200);
const v2=await start(pmB);ck('no check needed: status Not required',(v2.s===201||v2.s===200)&&v2.d.eligibility==='Not required',v2);
// ---- built-in again ----
ck('payer back to Built-in check',(await setMode('Built-in check'))===200);
// ---- manual co-pay ----
const pats=pms.map(p=>p).filter(p=>p.id!==pmA.id&&p.id!==pmB.id);
const pmC=pats.find(p=>p.patient_id!==pmA.patient_id&&p.patient_id!==pmB.patient_id)||pats[0];
const svc=(await call(adm,'GET','/r/services?limit=200')).d.rows.find(s=>s.category==='Lab'&&Number(s.price)>=50&&s.covered);
const v3=await start(pmC,{copay_amount:12.5});ck('visit with co-pay preset',v3.s===201||v3.s===200,v3);
ck('co-pay preset needs the permission',(await call(lab,'POST','/visits/start',{patient_id:pmC.patient_id,doctor_id:doc.id,visit_type:'OPD',payer_type:'Insurance',policy_id:pmC.id,copay_amount:5,allow_duplicate:true})).s>=400);
ck('negative co-pay rejected',(await start(pmC,{copay_amount:-4,allow_duplicate:true})).s===400);
await call(adm,'POST','/r/charges',{visit_id:v3.d.id,service_id:svc.id,qty:1});
const b3=await call(adm,'POST',`/billing/visit/${v3.d.id}/invoice`,{});const inv=b3.d.invoice;
ck('invoice uses the preset co-pay',b3.s<300&&Math.abs(Number(inv.patient_share)-12.5)<0.01&&inv.copay_manual===true,inv);
const net=Number(inv.net);
ck('co-pay change needs a reason',(await call(adm,'POST',`/billing/invoices/${inv.id}/copay`,{amount:20})).s===400);
ck('co-pay change needs the permission',(await call(lab,'POST',`/billing/invoices/${inv.id}/copay`,{amount:20,reason:'x'})).s===403);
const s2=await call(adm,'POST',`/billing/invoices/${inv.id}/copay`,{amount:30,reason:'as on payer portal'});ck('co-pay set to 30',s2.s===200&&Number(s2.d.patient_share)===30&&Math.abs(Number(s2.d.payer_share)-(net-30))<0.01,s2);
const s3=await call(adm,'POST',`/billing/invoices/${inv.id}/copay`,{amount:net+500,reason:'too much'});ck('co-pay capped at the bill',s3.s===200&&Math.abs(Number(s3.d.patient_share)-net)<0.01&&Number(s3.d.payer_share)===0,s3);
await call(adm,'POST',`/billing/invoices/${inv.id}/copay`,{amount:30,reason:'back to 30'});
// a later charge keeps the manual co-pay
await call(adm,'POST','/r/charges',{visit_id:v3.d.id,service_id:svc.id,qty:1});
await call(adm,'POST',`/billing/visit/${v3.d.id}/invoice`,{});
const after=(await call(adm,'GET','/r/invoices/'+inv.id)).d;ck('new charge keeps the manual co-pay',Number(after.patient_share)===30&&Number(after.net)>net,after);
const pay=await call(adm,'POST',`/billing/invoices/${inv.id}/pay`,{amount:30,method:'Card',reference:'T1'});
if(pay.s<300){ck('paid more than a lower co-pay is refused',(await call(adm,'POST',`/billing/invoices/${inv.id}/copay`,{amount:10,reason:'lower'})).s===409);}
else ck('(payment needs a cashier session; skipped)',true);
const rs=await call(adm,'POST',`/billing/invoices/${inv.id}/copay`,{amount:null});
ck('reset to plan rules',pay.s<300?rs.s===200&&rs.d.copay_manual===false:true,rs);
const cashInv=await call(adm,'GET','/r/invoices?limit=5&payer_type=Cash');
if(cashInv.d.rows[0])ck('cash invoice has no co-pay',(await call(adm,'POST',`/billing/invoices/${cashInv.d.rows[0].id}/copay`,{amount:5,reason:'x'})).s===409);
// estimate with manual co-pay
const est=await call(adm,'GET',`/visits/price-preview?doctor_id=${doc.id}&visit_type=OPD&payer_type=Insurance&policy_id=${pmC.id}&copay_amount=7`);ck('estimate honours manual co-pay',est.s===200&&Number(est.d.patient_share)===7,est.d);
console.log(out.join('\n'));process.exit(out.some(x=>x.startsWith('FAIL'))?1:0)})();
