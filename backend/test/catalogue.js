// Default Qatar catalogue + generic-name drug interaction check. Run on a fresh db:reset:demo.
const B='http://localhost:4000/api';const call=async(t,m,p,b)=>{const r=await fetch(B+p,{method:m,headers:{'content-type':'application/json',authorization:'Bearer '+t},body:b?JSON.stringify(b):undefined});let d;try{d=await r.json()}catch{d=null}return{s:r.status,d}};
const out=[];const ck=(n,c,x)=>out.push((c?'PASS ':'FAIL ')+n+(c?'':' '+String(JSON.stringify(x)).slice(0,250)));
(async()=>{const L=async u=>(await (await fetch(B+'/auth/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({username:u,password:'Demo@12345'})})).json()).token;
const adm=await L('admin'),rec=await L('reception'),doc=await L('drravi');
const cnt=async k=>(await call(adm,'GET',`/r/${k}?limit=1`)).d.total;
for(const [k,min] of [['drugs',400],['lab_tests',180],['diagnosis_codes',400],['services',400],['drug_interactions',150],['nationalities',130],['specialities',50],['payers',15],['plans',10],['rejection_codes',20],['ledger_accounts',40],['lab_panels',15],['packages',8],['templates',12],['departments',20]])ck(`${k} >= ${min}`,(await cnt(k))>=min,await cnt(k));
const find=async(g,s)=>(await call(adm,'GET',`/r/drugs?limit=200&q=${encodeURIComponent(g)}`)).d.rows.filter(r=>r.generic_name.toLowerCase()===g.toLowerCase());
const sil=(await find('Sildenafil'))[0],iso=(await find('Isosorbide mononitrate'))[0],war=(await find('Warfarin'))[0],asp=(await find('Aspirin'))[0];
ck('drugs found',sil&&iso&&war&&asp,[!!sil,!!iso,!!war,!!asp]);
const pats=(await call(adm,'GET','/r/patients?limit=40')).d.rows;const ravi=(await call(adm,'GET','/r/users?q=drravi')).d.rows[0];
let vid=null;for(const p of pats){const v=await call(rec,'POST','/visits/start',{patient_id:p.id,doctor_id:ravi.id,visit_type:'OPD',payer_type:'Cash'});if(v.s===200||v.s===201){vid=v.d.id;break}}
ck('visit started',!!vid);
const rx=(items,extra={})=>call(doc,'POST',`/consult/${vid}/prescriptions`,{items:items.map(d=>({drug_id:d.id,qty:1,dose:'1',frequency:'OD',duration_days:1})),...extra});
const a=await rx([sil,iso],{ack_warnings:true});ck('sildenafil + nitrate blocked even with acknowledgement (409)',a.s===409&&JSON.stringify(a.d).includes('Contraindicated'),a);
const b=await rx([war,asp]);ck('warfarin + aspirin needs acknowledgement',b.s===409&&JSON.stringify(b.d).includes('Major'),b);
const c=await rx([war,asp],{ack_warnings:true});ck('warfarin + aspirin saved after acknowledgement',c.s===201,c);
console.log(out.join('\n'));process.exit(out.some(x=>x.startsWith('FAIL'))?1:0)})();
