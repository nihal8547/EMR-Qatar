'use strict';
/** Additional default catalogue rows (loaded together with services.js / drugs.js / diagnoses.js; duplicates are skipped). Prices are indicative QAR starting points. */
const L = (s) => s.trim().split('\n').map((x) => x.trim()).filter((x) => x && !x.startsWith('#'));

/* Lab: code|name|sample|unit|ref low|ref high|critical low|critical high|TAT hours|price */
const LAB = L(`
PBF|Peripheral blood film|Blood|-|-|-|-|-|4|40
G6PD|G6PD (quantitative)|Blood|U/g Hb|4.6|13.5|-|-|24|90
DCT|Direct Coombs test|Blood|-|-|-|-|-|4|60
ICT|Indirect Coombs test|Blood|-|-|-|-|-|4|60
SICKLE|Sickling test|Blood|-|-|-|-|-|4|40
BT-CT|Bleeding time / clotting time|Blood|min|-|-|-|-|1|30
FIBRIN|Fibrinogen|Blood|g/L|2|4|1|-|4|70
HOMOCYS|Homocysteine|Blood|umol/L|5|15|-|-|24|150
LACT|Lactate|Blood|mmol/L|0.5|2.2|-|4|1|60
AMMON|Ammonia|Blood|umol/L|11|35|-|100|2|90
OSMO|Serum osmolality|Blood|mOsm/kg|275|295|-|-|4|70
ZINC|Zinc|Blood|umol/L|10|18|-|-|48|90
CPEP|C-peptide|Blood|ng/mL|0.8|3.1|-|-|24|140
APOB|Apolipoprotein B|Blood|g/L|0.5|1.3|-|-|24|110
LPA|Lipoprotein (a)|Blood|nmol/L|0|75|-|-|48|140
FRUCT|Fructosamine|Blood|umol/L|205|285|-|-|24|80
ACTH|ACTH|Blood|pg/mL|7|63|-|-|48|180
ALDO|Aldosterone|Blood|ng/dL|3|16|-|-|72|180
GH|Growth hormone|Blood|ng/mL|0|5|-|-|48|150
IGF1|IGF-1|Blood|ng/mL|-|-|-|-|72|200
DHEAS|DHEA-S|Blood|ug/dL|-|-|-|-|48|130
OHP17|17-OH progesterone|Blood|ng/mL|-|-|-|-|72|160
SHBG|SHBG|Blood|nmol/L|-|-|-|-|48|120
FTESTO|Free testosterone|Blood|pg/mL|-|-|-|-|48|130
AMH|Anti-Mullerian hormone (AMH)|Blood|ng/mL|-|-|-|-|48|220
PSA-F|Free PSA|Blood|ng/mL|-|-|-|-|24|90
CALCIT|Calcitonin|Blood|pg/mL|0|10|-|-|72|200
TPO|Anti-TPO antibodies|Blood|IU/mL|0|35|-|-|48|120
ATG|Anti-thyroglobulin antibodies|Blood|IU/mL|0|115|-|-|48|120
TG-HG|Thyroglobulin|Blood|ng/mL|-|-|-|-|72|140
DSDNA|Anti-dsDNA|Blood|IU/mL|0|30|-|-|72|140
ENA|ENA profile|Blood|-|-|-|-|-|96|300
C3|Complement C3|Blood|g/L|0.9|1.8|-|-|24|90
C4|Complement C4|Blood|g/L|0.1|0.4|-|-|24|90
IGE|Total IgE|Blood|IU/mL|0|100|-|-|24|100
IGG|Immunoglobulin G|Blood|g/L|7|16|-|-|24|90
IGA|Immunoglobulin A|Blood|g/L|0.7|4|-|-|24|90
IGM|Immunoglobulin M|Blood|g/L|0.4|2.3|-|-|24|90
TTG|Anti-tTG IgA (coeliac)|Blood|U/mL|0|10|-|-|48|150
ANCA|ANCA|Blood|-|-|-|-|-|96|200
HLAB27|HLA-B27|Blood|-|-|-|-|-|96|250
ASMA|Anti-smooth muscle antibody|Blood|-|-|-|-|-|96|140
AMA|Anti-mitochondrial antibody|Blood|-|-|-|-|-|96|140
HBCAB|Hepatitis B core antibody (total)|Blood|-|-|-|-|-|24|90
HBVDNA|Hepatitis B viral load (PCR)|Blood|IU/mL|-|-|-|-|120|450
HCVRNA|Hepatitis C viral load (PCR)|Blood|IU/mL|-|-|-|-|120|450
HSVG|HSV 1/2 IgG|Blood|-|-|-|-|-|48|120
EBV|EBV VCA IgM / IgG|Blood|-|-|-|-|-|48|150
CHLAM|Chlamydia PCR|Swab|-|-|-|-|-|48|180
SPUTUMCS|Sputum culture and sensitivity|Sputum|-|-|-|-|-|72|90
AFB|AFB smear (sputum)|Sputum|-|-|-|-|-|24|50
AFBCS|AFB culture (TB)|Sputum|-|-|-|-|-|1008|200
KOH|Fungal smear (KOH)|Skin|-|-|-|-|-|4|40
CSFR|CSF analysis|CSF|-|-|-|-|-|4|150
UPROT24|24-hour urine protein|Urine|g/24h|0|0.15|-|-|24|60
UCREA|Urine creatinine|Urine|mmol/L|-|-|-|-|4|30
UELEC|Urine electrolytes|Urine|-|-|-|-|-|4|70
UDRUG|Urine drug screen (10 panel)|Urine|-|-|-|-|-|4|150
DIG|Digoxin level|Blood|ng/mL|0.5|2|-|2.5|4|90
PHENY|Phenytoin level|Blood|mg/L|10|20|-|30|4|90
VALP|Valproate level|Blood|mg/L|50|100|-|150|4|90
CBZ|Carbamazepine level|Blood|mg/L|4|12|-|15|4|90
LITH|Lithium level|Blood|mmol/L|0.6|1.2|-|1.5|4|90
VANCO|Vancomycin level|Blood|mg/L|10|20|-|-|4|110
THEO|Theophylline level|Blood|mg/L|10|20|-|25|4|90
ETOH|Blood alcohol|Blood|mg/dL|-|-|-|-|2|80
LEAD|Blood lead|Blood|ug/dL|0|10|-|-|72|140
VITB1|Vitamin B1 (thiamine)|Blood|-|-|-|-|-|96|180
VITA|Vitamin A|Blood|-|-|-|-|-|96|180
TSH-RAB|TSH receptor antibody|Blood|IU/L|0|1.75|-|-|72|180
CEA-2|CA 15-3 / CA 27.29 (breast marker)|Blood|-|-|-|-|-|48|150
HPYSTOOL|H. pylori stool antigen|Stool|-|-|-|-|-|24|80
CALPRO|Faecal calprotectin|Stool|ug/g|0|50|-|-|72|180
`);

/* Radiology: code|name|modality|price|needs pre-auth (1/0) */
const RAD = L(`
RAD-FOREARM|X-ray forearm|XR|80|0
RAD-HUMERUS|X-ray humerus|XR|80|0
RAD-LEG|X-ray leg (tibia / fibula)|XR|80|0
RAD-FINGER|X-ray finger / toe|XR|60|0
RAD-HEEL|X-ray heel / calcaneum|XR|70|0
RAD-PATELLA|X-ray patella|XR|70|0
RAD-STERNUM|X-ray sternum|XR|80|0
RAD-SACRUM|X-ray sacrum / coccyx|XR|80|0
RAD-SIJ|X-ray sacro-iliac joints|XR|90|0
RAD-SCOLIO|X-ray scoliosis (whole spine)|XR|150|0
RAD-MAND|X-ray mandible|XR|80|0
RAD-NASAL|X-ray nasal bones|XR|60|0
RAD-NECK-S|X-ray neck soft tissue|XR|70|0
RAD-KUB-X|X-ray KUB|XR|90|0
RAD-USG-NECK|Ultrasound neck / salivary glands|US|180|0
RAD-USG-TEST|Ultrasound scrotum / testes|US|200|0
RAD-USG-CHEST|Ultrasound chest (pleura)|US|180|0
RAD-USG-CAROT|Carotid Doppler|US|300|0
RAD-USG-LVEN|Venous Doppler lower limbs|US|300|0
RAD-USG-LART|Arterial Doppler lower limbs|US|320|0
RAD-USG-FOLL|Follicular study (per scan)|US|150|0
RAD-USG-OB3|Obstetric ultrasound (growth / BPP)|US|200|0
RAD-USG-NT|Nuchal translucency scan|US|300|0
RAD-USG-ANOM|Anomaly scan (detailed 18-22 weeks)|US|350|0
RAD-USG-HIP|Ultrasound infant hips|US|180|0
RAD-USG-CRAN|Cranial ultrasound (infant)|US|200|0
RAD-USG-ABD-DOP|Ultrasound abdomen with Doppler|US|350|0
RAD-CT-NECK|CT neck|CT|800|1
RAD-CT-PELV|CT pelvis|CT|800|1
RAD-CT-ABDPELV|CT abdomen and pelvis|CT|1200|1
RAD-CT-HRCT|CT chest HRCT|CT|900|1
RAD-CT-ORBIT|CT orbits|CT|750|1
RAD-CT-CALC|CT coronary calcium score|CT|600|0
RAD-CT-CORO|CT coronary angiography|CT|1800|1
RAD-CT-KNEE|CT knee / ankle / wrist (per joint)|CT|800|1
RAD-MRI-ANKLE|MRI ankle / foot|MRI|1300|1
RAD-MRI-HIP|MRI hip|MRI|1400|1
RAD-MRI-WRIST|MRI wrist / hand|MRI|1300|1
RAD-MRI-ELBOW|MRI elbow|MRI|1300|1
RAD-MRI-PELV|MRI pelvis|MRI|1500|1
RAD-MRI-MRCP|MRI MRCP|MRI|1500|1
RAD-MRI-TSPINE|MRI thoracic spine|MRI|1400|1
RAD-MRI-ORBIT|MRI orbits / pituitary|MRI|1500|1
RAD-MRI-MRA|MRI angiography (brain / neck)|MRI|1600|1
RAD-MRI-BRE|MRI breast|MRI|1800|1
RAD-MG-DIAG|Diagnostic mammography|MG|300|0
`);

/* Other services: code|name|category|dept code|price|covered(1/0)|pre-auth(1/0) */
const OTHER = L(`
CONS-NEURO|Consultation - Neurology|Consultation|NEU|250|1|0
CONS-URO|Consultation - Urology|Consultation|URO|250|1|0
CONS-GI|Consultation - Gastroenterology|Consultation|GAS|250|1|0
CONS-ENDO|Consultation - Endocrinology / Diabetes|Consultation|END|250|1|0
CONS-PULM|Consultation - Pulmonology|Consultation|PUL|250|1|0
CONS-NEPH|Consultation - Nephrology|Consultation|NEP|250|1|0
CONS-SURG|Consultation - General Surgery|Consultation|SUR|220|1|0
CONS-ER|Emergency / urgent care consultation|Consultation|ER|150|1|0
CONS-DIET|Consultation - Dietitian|Consultation|NUT|120|0|0
CONS-PHYSIO|Physiotherapy assessment|Consultation|PHY|150|1|0
CONS-PSYCH-T|Psychology / counselling session|Consultation|PSY|250|0|0
CONS-ANC|Antenatal follow-up visit|Consultation|OBS|120|1|0
CONS-NEWBORN|Newborn / baby check (6 weeks)|Consultation|PED|100|1|0
CONS-NIGHT|After-hours consultation surcharge|Consultation|GM|50|0|0
PROC-VENEP|Blood sample collection (venepuncture)|Procedure|NUR|10|0|0
PROC-HOMESAMP|Home blood sample collection|Procedure|NUR|60|0|0
PROC-HEELPRICK|Newborn heel-prick screening|Procedure|NUR|80|1|0
PROC-MANTOUX|Mantoux (tuberculin skin test)|Procedure|NUR|40|1|0
PROC-PEAKFLOW|Peak flow measurement|Procedure|NUR|20|1|0
PROC-HT-WT|Height, weight and BMI check|Procedure|NUR|10|0|0
PROC-ECG-STRESS|Exercise stress test (treadmill ECG)|Procedure|CAR|450|1|0
PROC-HOLTER|Holter monitoring (24 h)|Procedure|CAR|500|1|1
PROC-ABPM|Ambulatory BP monitoring (24 h)|Procedure|CAR|350|1|0
PROC-EEG|EEG|Procedure|NEU|450|1|1
PROC-NCS|Nerve conduction study / EMG|Procedure|NEU|600|1|1
PROC-TYMP|Tympanometry|Procedure|ENT|80|1|0
PROC-NASENDO|Nasal endoscopy|Procedure|ENT|250|1|0
PROC-EPISTAX|Epistaxis management (cautery / packing)|Procedure|ENT|200|1|0
PROC-CORN|Corn / callus paring|Procedure|GM|80|1|0
PROC-LIPOMA|Excision of lipoma / cyst (minor)|Procedure|SUR|600|1|0
PROC-SKINTAG|Skin tag / mole removal (per lesion)|Procedure|DER|150|0|0
PROC-CRYO|Cryotherapy (per session)|Procedure|DER|120|1|0
PROC-KELOID|Intralesional injection (keloid / alopecia)|Procedure|DER|200|0|0
PROC-JOINT-INJ|Joint / soft tissue steroid injection|Procedure|ORT|250|1|0
PROC-JOINT-ASP|Joint aspiration|Procedure|ORT|300|1|0
PROC-NERVEBLK|Local nerve block|Procedure|ER|250|1|0
PROC-STAPLE|Wound stapling|Procedure|ER|150|1|0
PROC-BURN|Burn dressing|Procedure|ER|120|1|0
PROC-WOUNDIRR|Wound irrigation and debridement|Procedure|ER|180|1|0
PROC-FB-SKIN|Foreign body removal (skin / soft tissue)|Procedure|ER|200|1|0
PROC-EYEIRR|Eye irrigation|Procedure|OPH|80|1|0
PROC-EYEFB|Corneal foreign body removal|Procedure|OPH|200|1|0
PROC-TONOM|Tonometry (eye pressure)|Procedure|OPH|80|1|0
PROC-FUNDUS|Fundoscopy / retinal exam|Procedure|OPH|100|1|0
PROC-NGTUBE|Nasogastric tube insertion|Procedure|ER|150|1|0
PROC-LAVAGE|Gastric lavage|Procedure|ER|250|1|0
PROC-CTG|CTG (non-stress test)|Procedure|OBS|120|1|0
PROC-PELV|Pelvic examination|Procedure|OBG|80|1|0
PROC-IUCD-REM|IUCD removal|Procedure|OBG|150|1|0
PROC-IMPL-REM|Contraceptive implant removal|Procedure|OBG|200|1|0
PROC-NEWB-HEAR|Newborn hearing screening|Procedure|PED|100|1|0
PROC-PHYSIO|Physiotherapy session|Procedure|PHY|120|1|0
PROC-PHYSIO-ELEC|Physiotherapy with electrotherapy / ultrasound|Procedure|PHY|160|1|0
PROC-DIABEDU|Diabetes education / insulin teaching|Procedure|END|80|0|0
PROC-NEB-ADV|Nebulisation with medicine (child / adult)|Procedure|NUR|40|1|0
PROC-IM|Intramuscular injection (administration)|Procedure|NUR|15|1|0
PROC-IV-ABX|IV antibiotic administration|Procedure|NUR|60|1|0
DENT-CONS-EMG|Dental emergency consultation|Dental|DEN|150|1|0
DENT-DEEP|Deep cleaning / scaling and root planing (per quadrant)|Dental|DEN|250|1|0
DENT-PULPEC|Pulpectomy|Dental|DEN|250|1|0
DENT-CROWN-PED|Stainless steel crown (child)|Dental|DEN|200|1|0
DENT-POST|Post and core|Dental|DEN|350|0|0
DENT-GUM|Gingivectomy / gum surgery (per quadrant)|Dental|DEN|600|1|0
DENT-APICO|Apicectomy|Dental|DEN|900|1|0
DENT-BONEGR|Bone graft / sinus lift (per site)|Dental|DEN|1800|0|1
DENT-ABUT|Implant abutment and crown|Dental|DEN|2500|0|0
DENT-RETAIN|Orthodontic retainer|Dental|DEN|500|0|0
DENT-BRACE-ADJ|Orthodontic adjustment visit|Dental|DEN|150|0|0
DENT-TMJ|TMJ splint / assessment|Dental|DEN|500|1|0
DENT-CHAIR-WH|In-chair whitening session|Dental|DEN|900|0|0
DENT-BONDING|Composite bonding / cosmetic filling|Dental|DEN|300|0|0
DENT-REPAIR|Denture repair / reline|Dental|DEN|200|0|0
DENT-ANAES|Local anaesthesia (additional)|Dental|DEN|30|1|0
DENT-OPG-CBCT|Dental CBCT scan|Dental|DEN|450|0|0
OTHER-VISAMED|Visa / residency medical examination fee|Other|GM|100|0|0
OTHER-DRIVE|Driving licence medical fitness|Other|GM|120|0|0
OTHER-SCHOOL|School / nursery medical form|Other|GM|60|0|0
OTHER-SPORT|Sports medical fitness|Other|GM|150|0|0
OTHER-TRANSL|Medical report translation|Other|FO|80|0|0
OTHER-VACCCERT|Vaccination certificate (international)|Other|GM|30|0|0
`);

/* Drugs: Generic|Brand|Form|Strength|Price QAR/unit|Rx (1/0)|Schedule (C/N/blank) */
const DRUGS = L(`
# Pain / musculoskeletal / topical
Diclofenac|Voltaren Emulgel|Cream|1% gel 50 g|18|0
Diclofenac|Voltaren Emulgel|Cream|1% gel 100 g|28|0
Ibuprofen|Brufen|Syrup|100 mg/5 ml 100 ml|12|0
Ibuprofen|Advil|Capsule|200 mg|0.7|0
Naproxen|Naprosyn|Tablet|250 mg|1|1
Etoricoxib|Arcoxia|Tablet|90 mg|3|1
Meloxicam|Mobic|Tablet|15 mg|1.5|1
Meloxicam|Mobic|Tablet|7.5 mg|1.2|1
Tizanidine|Sirdalud|Tablet|2 mg|1.5|1
Cyclobenzaprine|Flexeril|Tablet|10 mg|1.5|1
Baclofen|Lioresal|Tablet|10 mg|1|1
Tramadol|Tramal|Capsule|50 mg|1.8|1|C
Paracetamol|Panadol|Syrup|250 mg/5 ml 100 ml|11|0
Paracetamol|Panadol|Other|1 g effervescent|1.2|0
Paracetamol|Perfalgan|Injection|1 g/100 ml|9|1
Ketoprofen|Fastum|Cream|2.5% gel 50 g|22|0
Lidocaine|Lidocaine|Injection|2% 20 ml|6|1
Lidocaine|Xylocaine|Cream|5% 30 g|20|0
Dexketoprofen|Keral|Tablet|25 mg|1.5|1
# Antibiotics
Amoxicillin|Amoxil|Syrup|250 mg/5 ml 100 ml|13|1
Amoxicillin + clavulanic acid|Augmentin|Syrup|457 mg/5 ml 70 ml|26|1
Amoxicillin + clavulanic acid|Augmentin|Tablet|1 g|4.5|1
Azithromycin|Zithromax|Syrup|200 mg/5 ml 15 ml|22|1
Cefuroxime|Zinnat|Syrup|125 mg/5 ml 50 ml|24|1
Cefixime|Suprax|Syrup|100 mg/5 ml 50 ml|25|1
Cefalexin|Keflex|Syrup|250 mg/5 ml 100 ml|14|1
Clarithromycin|Klacid|Tablet|250 mg|3|1
Ciprofloxacin|Ciprobay|Tablet|250 mg|1.5|1
Moxifloxacin|Avelox|Tablet|400 mg|9|1
Nitrofurantoin|Macrobid|Capsule|100 mg|1.8|1
Metronidazole|Flagyl|Syrup|200 mg/5 ml 100 ml|10|1
Cefazolin|Kefzol|Injection|1 g vial|6|1
Ceftriaxone|Rocephin|Injection|500 mg vial|7|1
Ampicillin + sulbactam|Unasyn|Injection|1.5 g vial|14|1
Piperacillin + tazobactam|Tazocin|Injection|4.5 g vial|45|1
Meropenem|Meronem|Injection|1 g vial|40|1
Amikacin|Amikin|Injection|500 mg/2 ml|8|1
Doxycycline|Vibramycin|Capsule|100 mg|1.2|1
Cefadroxil|Duricef|Capsule|500 mg|2.5|1
Penicillin V|Ospen|Tablet|500 mg|1|1
Rifaximin|Normix|Tablet|200 mg|6|1
# Antiviral / antifungal / antiparasitic
Oseltamivir|Tamiflu|Capsule|75 mg|12|1
Valacyclovir|Valtrex|Tablet|500 mg|6|1
Acyclovir|Zovirax|Cream|5% 10 g|14|0
Terbinafine|Lamisil|Cream|1% 15 g|20|0
Fluconazole|Diflucan|Capsule|150 mg|8|1
Nitazoxanide|Alinia|Syrup|100 mg/5 ml 30 ml|28|1
Albendazole|Zentel|Syrup|200 mg/5 ml 10 ml|8|1
Praziquantel|Biltricide|Tablet|600 mg|8|1
Hydroxychloroquine|Plaquenil|Tablet|200 mg|2.5|1
# Gastro
Omeprazole|Losec|Capsule|20 mg|1.2|0
Esomeprazole|Nexium|Tablet|40 mg|3|1
Pantoprazole|Controloc|Tablet|40 mg|2.8|1
Domperidone|Motilium|Tablet|10 mg|1|0
Metoclopramide|Primperan|Tablet|10 mg|0.8|1
Ondansetron|Zofran|Tablet|4 mg|3|1
Ondansetron|Zofran|Other|4 mg oral film|3.5|1
Ondansetron|Zofran|Injection|4 mg/2 ml|7|1
Hyoscine butylbromide|Buscopan|Tablet|10 mg|1|0
Hyoscine butylbromide|Buscopan|Injection|20 mg/ml|5|1
Loperamide|Imodium|Capsule|2 mg|1.2|0
Lactulose|Duphalac|Syrup|3.35 g/5 ml 200 ml|22|0
Macrogol|Movicol|Other|sachet|3.5|0
Oral rehydration salts|ORS|Other|sachet|1.5|0
Simethicone|Infacol|Drops|40 mg/ml 50 ml|18|0
Sodium alginate + antacid|Gaviscon|Syrup|150 ml|20|0
Mebeverine|Duspatalin|Tablet|135 mg|1.2|1
Ursodeoxycholic acid|Ursofalk|Capsule|250 mg|4|1
Zinc sulfate|Zinc|Syrup|20 mg/5 ml 100 ml|12|0
Probiotic|Enterogermina|Other|vial 5 ml|4.5|0
Glycerin|Glycerin|Other|suppository adult|1.2|0
Glycerin|Glycerin|Other|suppository paediatric|1|0
Sucralfate|Ulcar|Tablet|1 g|2|1
# Respiratory / allergy / ENT
Salbutamol|Ventolin|Inhaler|100 mcg 200 doses|12|1
Salbutamol|Ventolin|Syrup|2 mg/5 ml 100 ml|9|1
Salbutamol|Ventolin|Other|2.5 mg nebule|2.5|1
Budesonide|Pulmicort|Other|0.5 mg/2 ml nebule|4|1
Ipratropium|Atrovent|Other|250 mcg/ml nebule|3|1
Budesonide + formoterol|Symbicort|Inhaler|160/4.5 mcg 120 doses|120|1
Fluticasone + salmeterol|Seretide|Inhaler|250/25 mcg 120 doses|130|1
Tiotropium|Spiriva|Inhaler|18 mcg capsules (30)|165|1
Montelukast|Singulair|Tablet|10 mg|4|1
Montelukast|Singulair|Tablet|4 mg chewable|3.5|1
Cetirizine|Zyrtec|Syrup|5 mg/5 ml 60 ml|12|0
Levocetirizine|Xyzal|Tablet|5 mg|2.5|0
Fexofenadine|Telfast|Tablet|120 mg|3|0
Fluticasone|Flixonase|Other|nasal spray 50 mcg 120 doses|35|0
Mometasone|Nasonex|Other|nasal spray 50 mcg 140 doses|48|1
Azelastine|Rhinolast|Other|nasal spray 10 ml|32|0
Sodium chloride|Sterimar|Other|nasal spray isotonic 100 ml|30|0
Xylometazoline|Otrivin|Drops|0.1% nasal 10 ml|10|0
Ambroxol|Mucosolvan|Syrup|15 mg/5 ml 100 ml|11|0
Acetylcysteine|Fluimucil|Other|600 mg effervescent|4|0
Dextromethorphan|Benylin|Syrup|100 ml|13|0
Ciprofloxacin|Ciloxan|Drops|0.3% ear 5 ml|20|1
Carbamide peroxide|Cerumol|Drops|ear drops 11 ml|14|0
# Cardiovascular / diabetes / lipids
Amlodipine|Norvasc|Tablet|5 mg|1.2|1
Amlodipine|Norvasc|Tablet|10 mg|1.8|1
Amlodipine + valsartan|Exforge|Tablet|5/160 mg|4|1
Amlodipine + valsartan|Exforge|Tablet|10/160 mg|4.5|1
Amlodipine + atorvastatin|Caduet|Tablet|5/10 mg|5|1
Bisoprolol|Concor|Tablet|5 mg|1.5|1
Bisoprolol|Concor|Tablet|2.5 mg|1.2|1
Losartan + hydrochlorothiazide|Cozaar Plus|Tablet|50/12.5 mg|3|1
Telmisartan|Micardis|Tablet|40 mg|3|1
Olmesartan|Olmetec|Tablet|20 mg|3.5|1
Sacubitril + valsartan|Entresto|Tablet|50 mg|18|1
Ivabradine|Procoralan|Tablet|5 mg|7|1
Ranolazine|Ranexa|Tablet|500 mg|6|1
Clopidogrel|Plavix|Tablet|75 mg|3.5|1
Aspirin|Aspirin Cardio|Tablet|81 mg|0.3|0
Rosuvastatin|Crestor|Tablet|10 mg|3|1
Rosuvastatin|Crestor|Tablet|20 mg|4.5|1
Atorvastatin|Lipitor|Tablet|20 mg|2.5|1
Atorvastatin|Lipitor|Tablet|40 mg|3.5|1
Metformin|Glucophage|Tablet|500 mg|0.4|1
Metformin|Glucophage|Tablet|1000 mg|0.8|1
Metformin|Glucophage XR|Tablet|750 mg|1|1
Gliclazide|Diamicron MR|Tablet|60 mg|2|1
Empagliflozin|Jardiance|Tablet|10 mg|9|1
Dapagliflozin|Forxiga|Tablet|10 mg|9|1
Empagliflozin + metformin|Synjardy|Tablet|5/1000 mg|10|1
Liraglutide|Victoza|Injection|6 mg/ml pen|150|1
Semaglutide|Ozempic|Injection|0.25 mg pen|330|1
Insulin glargine|Lantus|Injection|100 IU/ml pen|60|1
Insulin glargine|Toujeo|Injection|300 IU/ml pen|70|1
Insulin aspart|NovoRapid|Injection|100 IU/ml pen|50|1
Insulin lispro|Humalog|Injection|100 IU/ml pen|50|1
Insulin degludec|Tresiba|Injection|100 IU/ml pen|75|1
Glucagon|GlucaGen|Injection|1 mg kit|140|1
Furosemide|Lasix|Tablet|40 mg|0.5|1
Spironolactone|Aldactone|Tablet|25 mg|1.5|1
Torsemide|Torem|Tablet|10 mg|1.5|1
Apixaban|Eliquis|Tablet|5 mg|7|1
Apixaban|Eliquis|Tablet|2.5 mg|7|1
Rivaroxaban|Xarelto|Tablet|20 mg|8|1
Rivaroxaban|Xarelto|Tablet|10 mg|8|1
Warfarin|Marevan|Tablet|5 mg|0.8|1
Enoxaparin|Clexane|Injection|40 mg/0.4 ml|18|1
Enoxaparin|Clexane|Injection|60 mg/0.6 ml|24|1
Glyceryl trinitrate|Nitrolingual|Other|spray 400 mcg|40|1
Isosorbide mononitrate|Imdur|Tablet|60 mg|2|1
# Neuro / psych
Paracetamol + caffeine + codeine|Solpadeine|Tablet|500/30/8 mg|1.5|1|C
Sumatriptan|Imigran|Tablet|50 mg|8|1
Rizatriptan|Maxalt|Tablet|10 mg|9|1
Propranolol|Inderal|Tablet|10 mg|0.5|1
Topiramate|Topamax|Tablet|25 mg|1.5|1
Levetiracetam|Keppra|Tablet|500 mg|3|1
Lamotrigine|Lamictal|Tablet|100 mg|3.5|1
Sodium valproate|Depakine|Tablet|500 mg|2|1
Carbamazepine|Tegretol|Tablet|200 mg|1|1
Gabapentin|Neurontin|Capsule|300 mg|2|1
Pregabalin|Lyrica|Capsule|75 mg|3|1|C
Duloxetine|Cymbalta|Capsule|60 mg|5|1
Venlafaxine|Efexor XR|Capsule|75 mg|4|1
Bupropion|Wellbutrin XL|Tablet|150 mg|5|1
Sertraline|Zoloft|Tablet|50 mg|2.5|1
Escitalopram|Cipralex|Tablet|10 mg|3|1
Aripiprazole|Abilify|Tablet|10 mg|9|1
Risperidone|Risperdal|Tablet|2 mg|2|1
Melatonin|Circadin|Tablet|2 mg|7|1
Zolpidem|Stilnox|Tablet|10 mg|3|1|C
Clonazepam|Rivotril|Tablet|0.5 mg|1.2|1|C
Diazepam|Valium|Tablet|5 mg|0.6|1|C
Alprazolam|Xanax|Tablet|0.5 mg|1|1|C
Rasagiline|Azilect|Tablet|1 mg|9|1
Donepezil|Aricept|Tablet|10 mg|7|1
Memantine|Ebixa|Tablet|10 mg|6|1
# Endocrine / hormones / women's health / urology / bone
Levothyroxine|Euthyrox|Tablet|50 mcg|0.4|1
Levothyroxine|Euthyrox|Tablet|100 mcg|0.5|1
Carbimazole|Neo-Mercazole|Tablet|5 mg|1|1
Prednisolone|Deltacortril|Tablet|5 mg|0.3|1
Methylprednisolone|Medrol|Tablet|16 mg|3|1
Dexamethasone|Dexamethasone|Injection|4 mg/ml|3|1
Hydrocortisone|Solu-Cortef|Injection|100 mg vial|12|1
Alendronate|Fosamax|Tablet|70 mg|6|1
Calcium + vitamin D|Caltrate|Tablet|600 mg + 400 IU|1|0
Cholecalciferol|Vitamin D3|Capsule|50000 IU|3|1
Cholecalciferol|Vitamin D3|Drops|400 IU/drop 20 ml|18|0
Ferrous sulfate + folic acid|Ferrograd Folic|Tablet|325 mg + 0.35 mg|0.6|0
Iron polymaltose|Maltofer|Syrup|50 mg/5 ml 150 ml|25|0
Iron polymaltose|Maltofer|Drops|50 mg/ml 30 ml|25|0
Folic acid|Folic Acid|Tablet|5 mg|0.2|0
Folic acid|Folic Acid|Tablet|400 mcg|0.2|0
Vitamin B12|Neurobion|Injection|1000 mcg|4|1
Multivitamin|Centrum|Tablet|adult|1.5|0
Multivitamin|Pregnacare|Tablet|pregnancy|2|0
Omega-3|Omacor|Capsule|1000 mg|2.5|0
Norethisterone|Primolut N|Tablet|5 mg|1|1
Medroxyprogesterone|Provera|Tablet|10 mg|3|1
Medroxyprogesterone|Depo-Provera|Injection|150 mg/ml|45|1
Progesterone|Utrogestan|Capsule|200 mg|4|1
Levonorgestrel|Postinor|Tablet|1.5 mg|18|0
Drospirenone + ethinylestradiol|Yasmin|Tablet|3/0.03 mg|25|1
Misoprostol|Cytotec|Tablet|200 mcg|6|1
Tranexamic acid|Cyklokapron|Tablet|500 mg|2|1
Clomiphene|Clomid|Tablet|50 mg|3|1
Letrozole|Femara|Tablet|2.5 mg|6|1
Clotrimazole|Canesten|Other|500 mg vaginal pessary|12|0
Clotrimazole|Canesten|Cream|1% 20 g|12|0
Metronidazole|Flagyl|Other|500 mg vaginal ovule|3|1
Tamsulosin|Omnic|Capsule|0.4 mg|3.5|1
Finasteride|Proscar|Tablet|5 mg|4|1
Solifenacin|Vesicare|Tablet|5 mg|7|1
Tadalafil|Cialis|Tablet|5 mg|8|1
Sildenafil|Viagra|Tablet|50 mg|9|1
Potassium citrate|Urocit-K|Tablet|10 mEq|3|1
Allopurinol|Zyloric|Tablet|100 mg|0.5|1
Febuxostat|Adenuric|Tablet|80 mg|6|1
Colchicine|Colchicine|Tablet|0.5 mg|1|1
# Skin / eye / dental / paediatric
Betamethasone|Betnovate|Cream|0.1% 30 g|15|1
Mometasone|Elocon|Cream|0.1% 30 g|25|1
Hydrocortisone|Hydrocortisone|Cream|1% 15 g|10|0
Fusidic acid|Fucidin|Cream|2% 15 g|18|1
Mupirocin|Bactroban|Other|2% ointment 15 g|25|1
Silver sulfadiazine|Flamazine|Cream|1% 50 g|18|1
Clobetasol|Dermovate|Cream|0.05% 30 g|20|1
Tacrolimus|Protopic|Other|0.1% ointment 30 g|75|1
Adapalene|Differin|Cream|0.1% gel 30 g|45|1
Benzoyl peroxide|Panoxyl|Cream|5% gel 40 g|28|0
Isotretinoin|Roaccutane|Capsule|20 mg|8|1
Permethrin|Nix|Cream|5% 30 g|25|1
Ivermectin|Stromectol|Tablet|3 mg|5|1
Urea|Eucerin|Cream|10% 100 g|35|0
Emollient|Cetaphil|Cream|moisturising 250 g|45|0
Sunscreen|La Roche-Posay|Cream|SPF 50 50 ml|70|0
Artificial tears|Systane|Drops|10 ml|35|0
Olopatadine|Patanol|Drops|0.1% eye 5 ml|40|1
Moxifloxacin|Vigamox|Drops|0.5% eye 5 ml|35|1
Tobramycin + dexamethasone|Tobradex|Drops|eye 5 ml|32|1
Latanoprost|Xalatan|Drops|0.005% eye 2.5 ml|50|1
Chlorhexidine|Corsodyl|Other|0.2% mouthwash 300 ml|22|0
Benzydamine|Tantum Verde|Other|0.15% mouthwash 120 ml|18|0
Paracetamol|Panadol Baby|Drops|100 mg/ml 15 ml|10|0
Vitamin D3|D-Drops|Drops|400 IU/drop|18|0
`);

/* ICD-10 code|description. Primary-care / Qatar-relevant codes; existing codes are skipped. */
const DX = L(`
A01.0|Typhoid fever
A15.0|Tuberculosis of lung, confirmed
A16.2|Tuberculosis of lung, without bacteriological confirmation
A23.9|Brucellosis, unspecified
A04.7|Enterocolitis due to Clostridioides difficile
A08.4|Viral intestinal infection, unspecified
A41.9|Sepsis, unspecified
A60.0|Herpesviral infection of genitalia and urogenital tract
A90|Dengue fever
B00.1|Herpesviral vesicular dermatitis
B01.9|Varicella without complication
B02.9|Zoster without complication
B05.9|Measles without complication
B15.9|Hepatitis A without hepatic coma
B16.9|Acute hepatitis B without delta-agent and without hepatic coma
B18.1|Chronic viral hepatitis B without delta-agent
B18.2|Chronic viral hepatitis C
B20|HIV disease resulting in infectious and parasitic diseases
B26.9|Mumps without complication
B34.9|Viral infection, unspecified
B35.3|Tinea pedis
B35.4|Tinea corporis
B36.0|Pityriasis versicolor
B37.3|Candidiasis of vulva and vagina
B50.9|Plasmodium falciparum malaria, unspecified
B54|Unspecified malaria
B77.9|Ascariasis, unspecified
B80|Enterobiasis
B86|Scabies
D50.9|Iron deficiency anaemia, unspecified
D51.9|Vitamin B12 deficiency anaemia, unspecified
D55.0|Anaemia due to G6PD deficiency
D56.1|Beta thalassaemia
D56.3|Thalassaemia trait
D57.1|Sickle-cell disease without crisis
D64.9|Anaemia, unspecified
D69.6|Thrombocytopenia, unspecified
E03.9|Hypothyroidism, unspecified
E05.9|Thyrotoxicosis, unspecified
E10.9|Type 1 diabetes mellitus without complications
E11.2|Type 2 diabetes mellitus with renal complications
E11.3|Type 2 diabetes mellitus with ophthalmic complications
E11.4|Type 2 diabetes mellitus with neurological complications
E11.65|Type 2 diabetes mellitus with hyperglycaemia
E11.9|Type 2 diabetes mellitus without complications
E13.9|Other specified diabetes mellitus without complications
E16.2|Hypoglycaemia, unspecified
E55.9|Vitamin D deficiency, unspecified
E53.8|Deficiency of other specified B group vitamins
E66.9|Obesity, unspecified
E66.0|Obesity due to excess calories
E78.0|Pure hypercholesterolaemia
E78.2|Mixed hyperlipidaemia
E78.5|Hyperlipidaemia, unspecified
E79.0|Hyperuricaemia without signs of inflammatory arthritis
E83.5|Disorders of calcium metabolism
E86.0|Dehydration
F10.2|Alcohol dependence syndrome
F17.2|Nicotine dependence
F32.9|Depressive episode, unspecified
F33.9|Recurrent depressive disorder, unspecified
F41.0|Panic disorder
F41.1|Generalised anxiety disorder
F41.9|Anxiety disorder, unspecified
F43.2|Adjustment disorders
F51.0|Insomnia not due to a substance or known physiological condition
F90.9|Attention-deficit hyperactivity disorder, unspecified
G40.9|Epilepsy, unspecified
G43.9|Migraine, unspecified
G44.2|Tension-type headache
G47.3|Sleep apnoea
G56.0|Carpal tunnel syndrome
G62.9|Polyneuropathy, unspecified
H10.9|Conjunctivitis, unspecified
H00.0|Hordeolum and other deep inflammation of eyelid
H52.1|Myopia
H52.4|Presbyopia
H66.9|Otitis media, unspecified
H61.2|Impacted cerumen
H81.1|Benign paroxysmal vertigo
H91.9|Hearing loss, unspecified
I10|Essential (primary) hypertension
I11.9|Hypertensive heart disease without heart failure
I20.9|Angina pectoris, unspecified
I21.9|Acute myocardial infarction, unspecified
I25.1|Atherosclerotic heart disease
I48.9|Atrial fibrillation and flutter, unspecified
I50.9|Heart failure, unspecified
I63.9|Cerebral infarction, unspecified
I83.9|Varicose veins of lower extremities without ulcer or inflammation
I84.9|Haemorrhoids, unspecified
J00|Acute nasopharyngitis (common cold)
J01.9|Acute sinusitis, unspecified
J02.9|Acute pharyngitis, unspecified
J03.9|Acute tonsillitis, unspecified
J06.9|Acute upper respiratory infection, unspecified
J10.1|Influenza with other respiratory manifestations, seasonal influenza virus identified
J11.1|Influenza with other respiratory manifestations, virus not identified
J18.9|Pneumonia, unspecified
J20.9|Acute bronchitis, unspecified
J30.4|Allergic rhinitis, unspecified
J32.9|Chronic sinusitis, unspecified
J34.2|Deviated nasal septum
J35.0|Chronic tonsillitis
J44.9|Chronic obstructive pulmonary disease, unspecified
J45.9|Asthma, unspecified
K02.9|Dental caries, unspecified
K04.0|Pulpitis
K05.1|Chronic gingivitis
K08.1|Loss of teeth due to accident, extraction or local periodontal disease
K21.9|Gastro-oesophageal reflux disease without oesophagitis
K25.9|Gastric ulcer, unspecified
K29.7|Gastritis, unspecified
K30|Functional dyspepsia
K35.8|Acute appendicitis, other and unspecified
K40.9|Inguinal hernia without obstruction or gangrene
K52.9|Noninfective gastroenteritis and colitis, unspecified
K58.9|Irritable bowel syndrome without diarrhoea
K59.0|Constipation
K76.0|Fatty (change of) liver, not elsewhere classified
K80.2|Calculus of gallbladder without cholecystitis
L02.9|Cutaneous abscess, furuncle and carbuncle, unspecified
L03.9|Cellulitis, unspecified
L20.9|Atopic dermatitis, unspecified
L21.9|Seborrhoeic dermatitis, unspecified
L23.9|Allergic contact dermatitis, unspecified cause
L30.9|Dermatitis, unspecified
L40.9|Psoriasis, unspecified
L50.9|Urticaria, unspecified
L70.0|Acne vulgaris
L65.9|Nonscarring hair loss, unspecified
M10.9|Gout, unspecified
M15.9|Polyarthrosis, unspecified
M17.9|Gonarthrosis (osteoarthritis of knee), unspecified
M25.5|Pain in joint
M32.9|Systemic lupus erythematosus, unspecified
M47.8|Other spondylosis
M54.2|Cervicalgia (neck pain)
M54.5|Low back pain
M62.8|Other specified disorders of muscle
M65.3|Trigger finger
M72.2|Plantar fascial fibromatosis (plantar fasciitis)
M75.1|Rotator cuff syndrome
M79.1|Myalgia
M81.9|Osteoporosis, unspecified
N10|Acute pyelonephritis
N18.9|Chronic kidney disease, unspecified
N20.0|Calculus of kidney
N23|Unspecified renal colic
N30.0|Acute cystitis
N39.0|Urinary tract infection, site not specified
N40|Benign prostatic hyperplasia
N76.0|Acute vaginitis
N92.0|Excessive and frequent menstruation with regular cycle
N91.2|Amenorrhoea, unspecified
N94.6|Dysmenorrhoea, unspecified
N97.9|Female infertility, unspecified
O03.9|Spontaneous abortion, complete or unspecified without complication
O13|Gestational hypertension without significant proteinuria
O14.9|Pre-eclampsia, unspecified
O21.0|Mild hyperemesis gravidarum
O24.4|Diabetes mellitus arising in pregnancy (gestational diabetes)
O80|Single spontaneous delivery
Z34.9|Supervision of normal pregnancy, unspecified
P59.9|Neonatal jaundice, unspecified
R05|Cough
R06.0|Dyspnoea
R07.4|Chest pain, unspecified
R10.4|Other and unspecified abdominal pain
R11|Nausea and vomiting
R42|Dizziness and giddiness
R50.9|Fever, unspecified
R51|Headache
R53|Malaise and fatigue
R55|Syncope and collapse
R60.0|Localised oedema
R63.4|Abnormal weight loss
R73.0|Abnormal glucose tolerance test
R73.9|Hyperglycaemia, unspecified
S01.9|Open wound of head, part unspecified
S52.5|Fracture of lower end of radius
S62.6|Fracture of finger
S82.6|Fracture of lateral malleolus
S93.4|Sprain and strain of ankle
S83.5|Sprain of cruciate ligament of knee
T14.1|Open wound of unspecified body region
T78.4|Allergy, unspecified
T30.0|Burn of unspecified body region, unspecified degree
U07.1|COVID-19, virus identified
U07.2|COVID-19, virus not identified
Z00.0|General medical examination
Z00.1|Routine child health examination
Z01.0|Examination of eyes and vision
Z02.7|Issue of medical certificate
Z23|Need for immunisation against single bacterial disease
Z24.6|Need for immunisation against viral hepatitis
Z27.9|Need for immunisation against combinations of infectious diseases
Z30.0|General counselling and advice on contraception
Z30.9|Contraceptive management, unspecified
Z71.3|Dietary counselling and surveillance
Z76.0|Issue of repeat prescription
Z11.1|Special screening examination for respiratory tuberculosis
Z11.4|Special screening examination for human immunodeficiency virus
Z13.1|Special screening examination for diabetes mellitus
Z20.8|Contact with and exposure to other communicable diseases
`);

module.exports = { LAB, RAD, OTHER, DRUGS, DX };
