// Pricing config: offers, price-list validity, package sale, corporate contract/credit, price alerts. Run on db:reset:demo.
const B='http://localhost:4000/api';const call=async(t,m,p,b)=>{const r=await fetch(B+p,{method:m,headers:{'content-type':'application/json',authorization:'Bearer '+t},body:b?JSON.stringify(b):undefined});let d=null;try{d=await r.json()}catch{}return{s:r.status,d}};
const out=[];const ck=(n,c,x)=>out.push((c?'PASS ':'FAIL ')+n+(c?'':' '+String(JSON.stringify(x)).slice(0,300)));
const day=n=>{const d=new Date();d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
(async()=>{const L=async u=>(await (await fetch(B+'/auth/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({username:u,password:'Demo@12345'})})).json()).token;
const adm=await L('admin'),rec=await L('reception'),cash=await L('cashier');
const users=(await call(adm,'GET','/r/users?limit=200')).d.rows;const doc=users.find(u=>u.username==='drravi');
const pats=(await call(adm,'GET','/r/patients?limit=30')).d.rows;
const svcs=(await call(adm,'GET','/r/services?limit=500&q=')).d.rows;
const lab=svcs.filter(s=>s.category==='Lab'&&Number(s.price)>0);const s1=lab[0],s2=lab[1];
const prev=async(sid)=>{const v=await call(rec,'POST','/visits/start',{patient_id:pats[0].id,doctor_id:doc.id,visit_type:'OPD',payer_type:'Cash'});return v};
// ---- offers ----
ck('receptionist cannot create offers',(await call(rec,'POST','/r/offers',{name:'x',scope:'All services',offer_type:'Percent',value:10})).s===403);
ck('offer needs value',(await call(adm,'POST','/r/offers',{name:'bad',scope:'All services',offer_type:'Percent',value:0})).s===400);
ck('percent over 100 rejected',(await call(adm,'POST','/r/offers',{name:'bad',scope:'All services',offer_type:'Percent',value:150})).s===400);
ck('category scope needs category',(await call(adm,'POST','/r/offers',{name:'bad',scope:'Category',offer_type:'Percent',value:10})).s===400);
ck('end before start rejected',(await call(adm,'POST','/r/offers',{name:'bad',scope:'All services',offer_type:'Percent',value:10,valid_from:day(5),valid_to:day(1)})).s===400);
const o1=await call(adm,'POST','/r/offers',{name:'Lab week 20%',scope:'Category',category:'Lab',offer_type:'Percent',value:20,payer_type:'Cash',valid_from:day(-1),valid_to:day(5)});ck('offer created',o1.s===201,o1);
const o2=await call(adm,'POST','/r/offers',{name:'Test flat 5 off',scope:'Service',service_id:s1.id,offer_type:'Amount',value:5,payer_type:'Cash'});ck('service offer created',o2.s===201,o2);
const o3=await call(adm,'POST','/r/offers',{name:'Future offer',scope:'Service',service_id:s2.id,offer_type:'Percent',value:90,payer_type:'Cash',valid_from:day(10)});
// charge price via manual charge
const v=await prev();ck('visit started',v.s===201||v.s===200,v);
const add=async(sid)=>{const r=await call(adm,'POST','/r/charges',{visit_id:v.d.id,service_id:sid,qty:1});return r};
const c1=await add(s1.id);const best=Math.max(Number(s1.price)*0.2,5);
ck('best offer applied (no stacking)',c1.s===201&&Math.abs(Number(c1.d.unit_price)-(Number(s1.price)-best))<0.01,{c1:c1.d,price:s1.price});
const c2=await add(s2.id);
ck('category offer applied, future offer ignored',c2.s===201&&Math.abs(Number(c2.d.unit_price)-Number(s2.price)*0.8)<0.01,{c2:c2.d,price:s2.price});
await call(adm,'PUT','/r/offers/'+o1.d.id,{...o1.d,active:false});
const c3=await add(s2.id);ck('switched-off offer not applied',Number(c3.d.unit_price)===Number(s2.price),c3.d);
// ---- price list validity ----
const payers=(await call(adm,'GET','/r/payers?limit=5')).d.rows;
const pl=await call(adm,'POST','/r/price_lists',{name:'Expired tariff',payer_id:payers[0].id,discount_pct:50,active:true,valid_from:day(-30),valid_to:day(-1)});ck('price list with dates',pl.s===201,pl);
// ---- packages ----
const pk=await call(adm,'POST','/r/packages',{name:'Test checkup',price:100,category:'Health checkup',active:true});ck('package created',pk.s===201,pk);
await call(adm,'POST','/r/package_items',{package_id:pk.d.id,service_id:s1.id,qty:1});
await call(adm,'POST','/r/package_items',{package_id:pk.d.id,service_id:s2.id,qty:2});
const av=(await call(cash,'GET','/packages/available')).d;ck('package listed for sale',Array.isArray(av)&&av.some(p=>p.id===pk.d.id),av);
const v2=await call(rec,'POST','/visits/start',{patient_id:pats[2].id,doctor_id:doc.id,visit_type:'OPD',payer_type:'Cash'});ck('visit 2',v2.s<300,v2);
const sale=await call(cash,'POST',`/visits/${v2.d.id}/package`,{package_id:pk.d.id});ck('package sold',sale.s===201&&sale.d.charges===2&&sale.d.price===100,sale);
const bill=(await call(cash,'GET','/billing/visit/'+v2.d.id)).d;const pc=bill.pending.filter(c=>/Package: Test checkup/.test(c.description));
ck('lines add up exactly to package price',pc.length===2&&Math.round(pc.reduce((a,c)=>a+Number(c.amount),0)*100)===10000,pc);
await call(adm,'PUT','/r/packages/'+pk.d.id,{...pk.d,valid_to:day(-1)});
ck('expired package not sellable',(await call(cash,'POST',`/visits/${v2.d.id}/package`,{package_id:pk.d.id})).s===409);
ck('expired package not listed',!(((await call(cash,'GET','/packages/available')).d)||[]).some?.call(((await call(cash,'GET','/packages/available')).d),p=>p.id===pk.d.id));
ck('unknown package 404',(await call(cash,'POST',`/visits/${v2.d.id}/package`,{package_id:999999})).s===404);
const empty=await call(adm,'POST','/r/packages',{name:'Empty pack',price:50,active:true});
ck('empty package refused',(await call(cash,'POST',`/visits/${v2.d.id}/package`,{package_id:empty.d.id})).s===409);
// ---- corporate ----
const co=await call(adm,'POST','/r/corporate_accounts',{name:'Alert Co',credit_limit:1000,credit_days:30,discount_pct:0,active:true,contract_no:'C-1',contract_start:day(-400),contract_end:day(-2),credit_alert_pct:70});ck('corporate with contract',co.s===201,co);
const vc=await call(rec,'POST','/visits/start',{patient_id:pats[1].id,doctor_id:doc.id,visit_type:'OPD',payer_type:'Corporate',corporate_id:co.d.id});
let blocked=null;if(vc.d&&vc.d.id){blocked=await call(rec,'POST',`/billing/visit/${vc.d.id}/invoice`,{});}
ck('expired contract blocks corporate invoice',blocked&&blocked.s===409&&/contract/i.test(JSON.stringify(blocked.d)),blocked);
// ---- alerts ----
const al=await call(adm,'GET','/pricing/alerts');ck('alerts endpoint',al.s===200&&Array.isArray(al.d.alerts),al);
const types=new Set((al.d.alerts||[]).map(a=>a.type));
ck('alert: expired price list',types.has('price_list_expired'),[...types]);
ck('alert: contract expired',types.has('contract_expired'),[...types]);
ck('alert: empty package',types.has('package_empty'),[...types]);
ck('alert: expired package still on',types.has('package_expired'),[...types]);
ck('alert: offer expiring soon',(await call(adm,'PUT','/r/offers/'+o1.d.id,{...o1.d,active:true})).s===200&&(await call(adm,'GET','/pricing/alerts')).d.alerts.some(a=>a.type==='offer_expiring'));
ck('alerts need pricing.view',(await call(await L('lab'),'GET','/pricing/alerts')).s===403);
console.log(out.join('\n'));process.exit(out.some(x=>x.startsWith('FAIL'))?1:0)})();
