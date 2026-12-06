'use strict';
/**
 * Default reference data for a Qatar medical centre. Everything is editable in the app; loading never overwrites or duplicates existing rows.
 * Prices / insurer details are indicative starting points: confirm against your contracts before go-live.
 */
const L = (s) => s.trim().split('\n').map((x) => x.trim()).filter((x) => x && !x.startsWith('#'));

/* code|name|type */
const DEPARTMENTS = L(`
ER|Emergency / Urgent Care|Clinical
CAR|Cardiology|Clinical
ENT|ENT (Ear, Nose & Throat)|Clinical
ORT|Orthopaedics & Sports Medicine|Clinical
DER|Dermatology & Cosmetology|Clinical
OPH|Ophthalmology|Clinical
URO|Urology|Clinical
GAS|Gastroenterology|Clinical
NEU|Neurology|Clinical
PSY|Psychiatry & Psychology|Clinical
END|Endocrinology & Diabetes|Clinical
PUL|Pulmonology / Chest|Clinical
NEP|Nephrology|Clinical
PHY|Physiotherapy & Rehabilitation|Clinical
NUT|Nutrition & Dietetics|Clinical
SUR|General Surgery|Clinical
OBS|Antenatal & Maternity|Clinical
NUR|Nursing / Treatment Room|Clinical
STO|Store / Procurement|Support
HR|Human Resources|Administrative
IT|IT & Medical Records|Administrative
QLT|Quality & Infection Control|Administrative
INS|Insurance & Claims|Administrative
`);

/* English|Arabic */
const SPECIALITIES = L(`
Family Medicine|طب الأسرة
Internal Medicine|الطب الباطني
Emergency Medicine|طب الطوارئ
Cardiology|أمراض القلب
Dermatology|الأمراض الجلدية
Endocrinology & Diabetes|الغدد الصماء والسكري
ENT (Otolaryngology)|الأنف والأذن والحنجرة
Gastroenterology|الجهاز الهضمي
General Surgery|الجراحة العامة
Geriatrics|طب المسنين
Haematology|أمراض الدم
Infectious Diseases|الأمراض المعدية
Nephrology|أمراض الكلى
Neurology|الأمراض العصبية
Neurosurgery|جراحة المخ والأعصاب
Obstetrics|التوليد
Gynaecology|أمراض النساء
Oncology|الأورام
Ophthalmology|طب العيون
Orthopaedics|جراحة العظام
Paediatrics|طب الأطفال
Neonatology|حديثي الولادة
Paediatric Surgery|جراحة الأطفال
Plastic Surgery|الجراحة التجميلية
Psychiatry|الطب النفسي
Clinical Psychology|علم النفس الإكلينيكي
Pulmonology|أمراض الصدر
Rheumatology|الروماتيزم
Urology|المسالك البولية
Vascular Surgery|جراحة الأوعية الدموية
Anaesthesiology|التخدير
Radiology|الأشعة
Pathology|علم الأمراض
Clinical Pharmacy|الصيدلة السريرية
Physical Medicine & Rehabilitation|الطب الطبيعي والتأهيل
Sports Medicine|الطب الرياضي
Allergy & Immunology|الحساسية والمناعة
Occupational Medicine|طب العمل
Pain Medicine|طب الألم
Sleep Medicine|طب النوم
Dentistry (General)|طب الأسنان
Orthodontics|تقويم الأسنان
Endodontics|علاج جذور الأسنان
Periodontics|أمراض اللثة
Prosthodontics|التركيبات السنية
Oral & Maxillofacial Surgery|جراحة الفم والفكين
Paediatric Dentistry|طب أسنان الأطفال
Nutrition & Dietetics|التغذية العلاجية
Physiotherapy|العلاج الطبيعي
Audiology & Speech Therapy|السمع والنطق
Optometry|قياس البصر
Nursing|التمريض
Midwifery|القبالة
Medical Laboratory|المختبر الطبي
Radiography|التصوير الإشعاعي
`);

/* English|ISO3|Arabic  (Qatar's main expatriate communities first, then the rest of the world) */
const NATIONALITIES = L(`
Qatari|QAT|قطري
Indian|IND|هندي
Nepalese|NPL|نيبالي
Filipino|PHL|فلبيني
Bangladeshi|BGD|بنغلاديشي
Pakistani|PAK|باكستاني
Sri Lankan|LKA|سريلانكي
Egyptian|EGY|مصري
Sudanese|SDN|سوداني
Jordanian|JOR|أردني
Syrian|SYR|سوري
Lebanese|LBN|لبناني
Palestinian|PSE|فلسطيني
Yemeni|YEM|يمني
Tunisian|TUN|تونسي
Moroccan|MAR|مغربي
Algerian|DZA|جزائري
Iraqi|IRQ|عراقي
Kuwaiti|KWT|كويتي
Emirati|ARE|إماراتي
Saudi|SAU|سعودي
Bahraini|BHR|بحريني
Omani|OMN|عماني
Libyan|LBY|ليبي
Somali|SOM|صومالي
Eritrean|ERI|إريتري
Ethiopian|ETH|إثيوبي
Kenyan|KEN|كيني
Ugandan|UGA|أوغندي
Nigerian|NGA|نيجيري
Ghanaian|GHA|غاني
South African|ZAF|جنوب أفريقي
Cameroonian|CMR|كاميروني
Indonesian|IDN|إندونيسي
Malaysian|MYS|ماليزي
Thai|THA|تايلاندي
Vietnamese|VNM|فيتنامي
Chinese|CHN|صيني
Japanese|JPN|ياباني
Korean|KOR|كوري
Afghan|AFG|أفغاني
Iranian|IRN|إيراني
Turkish|TUR|تركي
Bhutanese|BTN|بوتاني
Maldivian|MDV|مالديفي
Myanmar|MMR|ميانماري
Singaporean|SGP|سنغافوري
Kazakh|KAZ|كازاخستاني
Uzbek|UZB|أوزبكي
Azerbaijani|AZE|أذربيجاني
Georgian|GEO|جورجي
Armenian|ARM|أرميني
Russian|RUS|روسي
Ukrainian|UKR|أوكراني
Belarusian|BLR|بيلاروسي
Polish|POL|بولندي
Romanian|ROU|روماني
Bulgarian|BGR|بلغاري
Serbian|SRB|صربي
Bosnian|BIH|بوسني
Albanian|ALB|ألباني
Greek|GRC|يوناني
Italian|ITA|إيطالي
Spanish|ESP|إسباني
Portuguese|PRT|برتغالي
French|FRA|فرنسي
German|DEU|ألماني
Dutch|NLD|هولندي
Belgian|BEL|بلجيكي
Swiss|CHE|سويسري
Austrian|AUT|نمساوي
Swedish|SWE|سويدي
Norwegian|NOR|نرويجي
Danish|DNK|دنماركي
Finnish|FIN|فنلندي
Irish|IRL|أيرلندي
British|GBR|بريطاني
American|USA|أمريكي
Canadian|CAN|كندي
Mexican|MEX|مكسيكي
Brazilian|BRA|برازيلي
Argentine|ARG|أرجنتيني
Colombian|COL|كولومبي
Peruvian|PER|بيروفي
Chilean|CHL|تشيلي
Australian|AUS|أسترالي
New Zealander|NZL|نيوزيلندي
Czech|CZE|تشيكي
Slovak|SVK|سلوفاكي
Hungarian|HUN|مجري
Croatian|HRV|كرواتي
Slovenian|SVN|سلوفيني
Lithuanian|LTU|ليتواني
Latvian|LVA|لاتفي
Estonian|EST|إستوني
Icelandic|ISL|آيسلندي
Cypriot|CYP|قبرصي
Maltese|MLT|مالطي
Mauritian|MUS|موريشيوسي
Zimbabwean|ZWE|زيمبابوي
Zambian|ZMB|زامبي
Tanzanian|TZA|تنزاني
Rwandan|RWA|رواندي
Malawian|MWI|ملاوي
Mozambican|MOZ|موزمبيقي
Senegalese|SEN|سنغالي
Ivorian|CIV|إيفواري
Mauritanian|MRT|موريتاني
Djiboutian|DJI|جيبوتي
Comorian|COM|قمري
Chadian|TCD|تشادي
Nigerien|NER|نيجري
Malian|MLI|مالي
Burkinabe|BFA|بوركينابي
Guinean|GIN|غيني
Sierra Leonean|SLE|سيراليوني
Liberian|LBR|ليبيري
Togolese|TGO|توغولي
Beninese|BEN|بنيني
Gambian|GMB|غامبي
Congolese|COD|كونغولي
Angolan|AGO|أنغولي
Namibian|NAM|ناميبي
Botswanan|BWA|بوتسواني
Malagasy|MDG|مدغشقري
Mongolian|MNG|منغولي
Cambodian|KHM|كمبودي
Laotian|LAO|لاوسي
Kyrgyz|KGZ|قيرغيزي
Tajik|TJK|طاجيكي
Turkmen|TKM|تركماني
Cuban|CUB|كوبي
Venezuelan|VEN|فنزويلي
Ecuadorian|ECU|إكوادوري
Bolivian|BOL|بوليفي
Uruguayan|URY|أوروغوي
Jamaican|JAM|جامايكي
Trinidadian|TTO|ترينيدادي
Fijian|FJI|فيجي
Stateless / Other|XXX|بدون جنسية / أخرى
`);

/* code|name|type|claim_format   (verify contracts, codes and portals with each company before go-live) */
const PAYERS = L(`
QIC|Qatar Insurance Company (QIC)|Insurer|Portal
DOHA-INS|Doha Insurance Group|Insurer|Portal
QLM|QLM Life & Medical Insurance|Insurer|Portal
AKT|Al Khaleej Takaful Insurance|Insurer|Portal
QGIR|Qatar General Insurance & Reinsurance|Insurer|Portal
GIG|Gulf Insurance Group (GIG Gulf)|Insurer|Portal
AXA|AXA Gulf|Insurer|Portal
ALLIANZ|Allianz Care|Insurer|Portal
CIGNA|Cigna International|Insurer|Portal
BUPA|Bupa Global|Insurer|Portal
AETNA|Aetna International|Insurer|Portal
NEXTCARE|NEXtCARE (TPA)|TPA|Portal
GLOBEMED|GlobeMed Qatar (TPA)|TPA|Portal
NAS|NAS Administration Services (TPA)|TPA|Portal
MEDNET|MedNet (TPA)|TPA|Portal
HMC-GOV|Government health scheme (Health Card / national insurance)|Government|Manual
`);

/* payer code|plan name|copay %|copay cap|annual limit|network  (generic tiers: edit to match each real policy) */
const PLANS = L(`
QIC|QIC Basic (essential)|20|0|100000|Network B
QIC|QIC Standard|10|0|250000|Network A
QIC|QIC Premium|0|0|500000|Network A+
DOHA-INS|Doha Insurance Basic|20|0|100000|Network B
DOHA-INS|Doha Insurance Gold|10|0|250000|Network A
QLM|QLM Basic|20|0|100000|Network B
QLM|QLM Comprehensive|10|0|300000|Network A
NEXTCARE|NEXtCARE Essential|20|0|100000|Network 3
NEXTCARE|NEXtCARE Classic|10|0|250000|Network 2
GLOBEMED|GlobeMed Standard|20|0|150000|Standard
NAS|NAS Standard|20|0|150000|Standard
MEDNET|MedNet Standard|20|0|150000|Standard
AXA|AXA Gold|10|0|500000|Network A+
`);

/* code|description|category */
const REJECTIONS = L(`
ELIG-02|Member not eligible on the date of service|Eligibility
ELIG-03|Policy expired or terminated|Eligibility
ELIG-04|Member ID / QID does not match the policy|Eligibility
ELIG-05|Dependant not covered by the policy|Eligibility
AUTH-02|Pre-authorisation required but not obtained|Authorization
AUTH-03|Pre-authorisation expired or not valid for this service|Authorization
AUTH-04|Approved quantity / amount exceeded|Authorization
AUTH-05|Service differs from the authorised service|Authorization
COD-02|Diagnosis code invalid or not specific enough|Coding
COD-03|Diagnosis does not support the service billed|Coding
COD-04|Procedure / service code invalid|Coding
COD-05|Medicine code not in the formulary|Coding
COD-06|Service not covered under the plan|Coding
COD-07|Maximum benefit / annual limit reached|Coding
COD-08|Gender or age does not match the service|Coding
DUP-02|Same service already billed on the same date|Duplicate
DUP-03|Claim already submitted|Duplicate
DOC-02|Medical report / clinical notes missing|Documentation
DOC-03|Lab or imaging report missing|Documentation
DOC-04|Prescription / doctor signature missing|Documentation
DOC-05|Invoice or claim form incomplete|Documentation
OTH-01|Submitted after the filing deadline|Other
OTH-02|Pricing differs from the agreed tariff|Other
OTH-03|Co-pay / deductible calculated incorrectly|Other
OTH-04|Pre-existing condition exclusion|Other
OTH-05|Cosmetic / non-medical service excluded|Other
`);

/* code|name|type  (simple chart of accounts for a clinic: edit with your accountant) */
const LEDGER = L(`
1010|Petty cash|Asset
1020|Cashier drawers (undeposited cash)|Asset
1030|Card settlements receivable|Asset
1210|Patient receivables|Asset
1220|Corporate receivables|Asset
1230|Staff advances|Asset
1310|Pharmacy inventory|Asset
1320|Consumables & supplies inventory|Asset
1400|Prepaid expenses|Asset
1500|Medical equipment|Asset
1510|Furniture & fixtures|Asset
1520|IT equipment|Asset
1590|Accumulated depreciation|Asset
2010|Supplier payables (medicines)|Liability
2020|Supplier payables (other)|Liability
2100|Patient deposits & advances|Liability
2200|Accrued salaries|Liability
2210|End-of-service benefit provision|Liability
2300|Accrued expenses|Liability
2400|Unearned revenue (packages)|Liability
3000|Owner's capital|Equity
3100|Retained earnings|Equity
4010|Consultation revenue|Income
4020|Laboratory revenue|Income
4030|Radiology revenue|Income
4040|Procedure revenue|Income
4050|Dental revenue|Income
4060|Pharmacy sales|Income
4070|Vaccination revenue|Income
4080|Package & health-check revenue|Income
4090|Other income|Income
4900|Discounts allowed|Income
5010|Cost of pharmacy goods|Expense
5020|Lab reagents & consumables|Expense
5030|Radiology consumables|Expense
5040|Doctor revenue share / fees|Expense
5110|Staff salaries & allowances|Expense
5120|Staff accommodation & transport|Expense
5130|Visa, health card & licences|Expense
5140|Staff medical insurance|Expense
5200|Rent|Expense
5210|Electricity & water|Expense
5220|Telephone & internet|Expense
5230|Cleaning & maintenance|Expense
5240|Equipment servicing & calibration|Expense
5250|Marketing & advertising|Expense
5260|Software & subscriptions|Expense
5270|Insurance claims write-offs / bad debts|Expense
5280|Bank & card charges|Expense
5290|Professional liability insurance|Expense
5300|Licences & MoPH fees|Expense
5400|Depreciation|Expense
5900|Other expenses|Expense
`);

/* name|description|test codes (existing lab test codes) */
const LAB_PANELS = L(`
Complete blood picture (CBC + ESR)|Routine haematology|CBC ESR
Liver function tests (LFT)|ALT, AST, ALP, GGT, bilirubin, proteins|ALT AST ALP GGT BILT BILD TP ALB
Renal function tests (RFT)|Urea, creatinine, eGFR, uric acid|UREA CREA EGFR URIC
Electrolytes|Sodium, potassium, chloride, bicarbonate, calcium, magnesium, phosphate|NA K CL BICARB CA MG PHOS
Lipid profile|Cholesterol, TG, HDL, LDL|CHOL TG HDL LDL
Thyroid profile|TSH, FT3, FT4|TSH FT3 FT4
Diabetic profile|Fasting glucose, HbA1c, urine albumin, creatinine|GLU-F HBA1C UMALB CREA
Cardiac markers|Troponin, CK-MB, CK, LDH, BNP|TROP CKMB CK LDH BNP
Anaemia profile|CBC, reticulocytes, ferritin, iron, TIBC, B12, folate|CBC RETIC FERR IRON TIBC B12 FOLATE
Antenatal booking profile|Blood group, CBC, hepatitis B, HIV, VDRL, rubella, urine, glucose|CBC BGRH HBSAG HIV VDRL RUBELLA URINE GLU-F
Residency / health-card medical (lab part)|HIV, hepatitis B & C, VDRL, malaria, stool, CBC|HIV HBSAG ANTIHCV VDRL MALARIA STOOLR CBC
Premarital screening|Blood group, CBC, hepatitis, HIV, VDRL, haemoglobin electrophoresis|BGRH CBC HBSAG ANTIHCV HIV VDRL HBELEC
Fever work-up|CBC, CRP, malaria, Widal, dengue, urine|CBC CRP MALARIA WIDAL DENGUE URINE
Hepatitis screen|HBsAg, anti-HBs, anti-HCV, HAV IgM|HBSAG HBSAB ANTIHCV HAVIGM
STI screen|HIV, VDRL, hepatitis B and C|HIV VDRL HBSAG ANTIHCV
Arthritis profile|RF, anti-CCP, ANA, CRP, ESR, uric acid|RF ANTICCP ANA CRP ESR URIC
Pre-operative profile|CBC, PT/INR, APTT, glucose, urea, creatinine, HBsAg, HIV|CBC PT-INR APTT GLU-F UREA CREA HBSAG HIV
Vitamin and bone profile|Vitamin D, B12, folate, ferritin, calcium, PTH|VITD B12 FOLATE FERR CA PTH
Stool examination|Routine, occult blood, culture|STOOLR STOOLOB STOOLCS
`);

/* name|price QAR|description|items (service code x qty, '+' separated) */
const PACKAGES = L(`
Premarital health check (MoPH)|350|Compulsory premarital screening tests with a consultation|CONS-GP+LAB-BGRH+LAB-CBC+LAB-HBSAG+LAB-ANTIHCV+LAB-HIV+LAB-VDRL+LAB-HBELEC
Residency / health-card medical|300|Medical for residency / work permit: labs and chest X-ray|CONS-GP+LAB-HIV+LAB-HBSAG+LAB-ANTIHCV+LAB-VDRL+LAB-MALARIA+LAB-CBC+RAD-CXR
Basic health check|450|Consultation, CBC, glucose, lipids, kidney and liver tests, urine, ECG|CONS-GP+LAB-CBC+LAB-GLU-F+LAB-CHOL+LAB-TG+LAB-HDL+LAB-LDL+LAB-CREA+LAB-UREA+LAB-ALT+LAB-AST+LAB-URINE+PROC-ECG
Executive health check|1200|Comprehensive check with thyroid, vitamin D, HbA1c, chest X-ray, abdominal ultrasound|CONS-GP+LAB-CBC+LAB-ESR+LAB-GLU-F+LAB-HBA1C+LAB-CHOL+LAB-TG+LAB-HDL+LAB-LDL+LAB-CREA+LAB-UREA+LAB-URIC+LAB-ALT+LAB-AST+LAB-ALP+LAB-TSH+LAB-VITD+LAB-B12+LAB-URINE+PROC-ECG+RAD-CXR+RAD-USG-ABD
Diabetic annual review|380|Consultation, HbA1c, fasting glucose, lipids, kidney tests, urine albumin, ECG|CONS-GP+LAB-HBA1C+LAB-GLU-F+LAB-CHOL+LAB-TG+LAB-HDL+LAB-LDL+LAB-CREA+LAB-UMALB+PROC-ECG
Antenatal booking package|500|First visit: consultation, antenatal profile, dating ultrasound|CONS-OBG+LAB-CBC+LAB-BGRH+LAB-HBSAG+LAB-HIV+LAB-VDRL+LAB-RUBELLA+LAB-URINE+LAB-GLU-F+RAD-USG-OB1
Women's wellness check|650|Consultation, Pap smear, breast and pelvic ultrasound, CBC, glucose, thyroid|CONS-OBG+PROC-PAP+RAD-USG-BRE+RAD-USG-PELV+LAB-CBC+LAB-GLU-F+LAB-TSH
Cardiac screening|700|Cardiology consultation, ECG, echo, lipid profile, glucose|CONS-CARD+PROC-ECG+RAD-ECHO+LAB-CHOL+LAB-TG+LAB-HDL+LAB-LDL+LAB-GLU-F
Child wellness check|180|Paediatric consultation, vision screening, haemoglobin|CONS-PED+PROC-VISION+LAB-HB
`);

/* name|type|language|subject|body */
const TEMPLATES = L(`
Consent: general treatment|Consent form|English|General consent to treatment|I, {{patient_name}}, consent to examination and treatment by the doctors and staff of this centre. The nature, benefits and risks of the proposed care have been explained to me and I have had the chance to ask questions. I understand that I may refuse or stop treatment at any time. Date: {{date}}.
Consent: minor procedure|Consent form|English|Consent for minor procedure|I, {{patient_name}} (or my guardian), consent to the minor procedure explained to me by {{doctor}}, including local anaesthesia if needed. The risks, alternatives and expected recovery have been explained. Date: {{date}}.
Consent: dental treatment|Consent form|English|Consent for dental treatment|I, {{patient_name}}, consent to the dental treatment planned by {{doctor}}. The procedure, alternatives, possible complications and costs have been explained to me. Date: {{date}}.
Consent: HIV / blood tests|Consent form|English|Consent for blood tests|I, {{patient_name}}, agree to blood tests including screening for infectious diseases as required by Qatar health regulations. Results are confidential and handled according to the law. Date: {{date}}.
Consent: vaccination|Consent form|English|Consent for vaccination|I, {{patient_name}} (or parent / guardian), consent to the vaccination(s) offered today. The benefits and possible side effects have been explained to me. Date: {{date}}.
Consent: photography / records|Consent form|English|Consent for clinical photographs|I consent to clinical photographs being taken for my medical record. They will not be shared without my written permission. Date: {{date}}.
Appointment reminder|WhatsApp|English|Appointment reminder|Hello {{patient_name}}, this is a reminder of your appointment with {{doctor}} on {{date}} at {{time}}. Reply to this message if you need to change it.
Appointment reminder (Arabic)|WhatsApp|Arabic|تذكير بالموعد|مرحباً {{patient_name}}، نذكّركم بموعدكم مع {{doctor}} بتاريخ {{date}} الساعة {{time}}. للتعديل يرجى الرد على هذه الرسالة.
Appointment reminder (Malayalam)|WhatsApp|Malayalam|Appointment reminder|നമസ്കാരം {{patient_name}}, {{doctor}} നോടൊപ്പമുള്ള നിങ്ങളുടെ അപ്പോയിന്റ്‌മെന്റ് {{date}} {{time}} ന് ആണ്. മാറ്റം വേണമെങ്കിൽ ഈ സന്ദേശത്തിന് മറുപടി നൽകുക.
Lab results ready|WhatsApp|English|Results ready|Hello {{patient_name}}, your test results are ready. Please collect them from the centre or open the link sent with this message.
Payment receipt|SMS|English|Receipt|Thank you {{patient_name}}. We received QAR {{amount}} on {{date}}. Keep this message as your receipt reference.
Vaccination due|WhatsApp|English|Vaccination due|Hello {{patient_name}}, a vaccination is due on {{date}}. Please book a visit to keep the vaccination schedule on time.
Follow-up reminder|SMS|English|Follow-up|Dear {{patient_name}}, please visit {{doctor}} for your follow-up on {{date}}.
Sick leave certificate text|Print|English|Sick leave|This is to certify that {{patient_name}} was examined on {{date}} and is advised rest as stated in this certificate.
Fitness certificate text|Print|English|Fitness|This is to certify that {{patient_name}} was examined on {{date}} and found medically fit for the stated purpose at the time of examination.
`);

/* A|B|severity (1 Minor, 2 Moderate, 3 Major, 4 Contraindicated)|note.  A and B are GENERIC names exactly as in the drug master; applies to every strength / brand. */
const INTERACTIONS = L(`
warfarin|aspirin|3|Bleeding risk: avoid unless specifically indicated, monitor INR
warfarin|ibuprofen|3|NSAIDs increase bleeding risk with warfarin
warfarin|diclofenac|3|NSAIDs increase bleeding risk with warfarin
warfarin|naproxen|3|NSAIDs increase bleeding risk with warfarin
warfarin|celecoxib|2|Increased INR and bleeding risk
warfarin|ciprofloxacin|3|Raises INR: monitor closely
warfarin|levofloxacin|3|Raises INR: monitor closely
warfarin|metronidazole|3|Raises INR markedly
warfarin|fluconazole|3|Raises INR markedly
warfarin|clarithromycin|3|Raises INR
warfarin|azithromycin|2|May raise INR
warfarin|co-trimoxazole|3|Raises INR markedly
warfarin|amiodarone|3|Raises INR: reduce warfarin dose and monitor
warfarin|simvastatin|2|May raise INR
warfarin|paracetamol|2|Regular high doses can raise INR
warfarin|rifampicin|3|Lowers INR: dose adjustment needed
warfarin|carbamazepine|3|Lowers INR
warfarin|phenytoin|3|Unpredictable INR change
warfarin|prednisolone|2|May raise INR
warfarin|fenofibrate|3|Raises INR
warfarin|sertraline|2|Bleeding risk
warfarin|fluoxetine|2|Bleeding risk and raised INR
warfarin|clopidogrel|3|Bleeding risk
warfarin|enoxaparin|2|Additive anticoagulation
clopidogrel|omeprazole|2|Omeprazole reduces clopidogrel effect: prefer pantoprazole
clopidogrel|esomeprazole|2|Reduces clopidogrel effect: prefer pantoprazole
clopidogrel|aspirin|2|Additive bleeding risk (intended in some regimens)
clopidogrel|ibuprofen|2|Bleeding risk
apixaban|aspirin|3|Bleeding risk
rivaroxaban|aspirin|3|Bleeding risk
rivaroxaban|clarithromycin|3|Raises rivaroxaban level
apixaban|clarithromycin|2|May raise apixaban level
apixaban|ibuprofen|3|Bleeding risk
rivaroxaban|ibuprofen|3|Bleeding risk
enoxaparin|aspirin|2|Additive bleeding risk
enoxaparin|ketorolac|3|Bleeding risk: avoid
aspirin|ibuprofen|2|Ibuprofen blunts the antiplatelet effect of aspirin
aspirin|diclofenac|2|Increased GI bleeding
aspirin|ketorolac|3|Serious bleeding risk: avoid
aspirin|methylprednisolone|2|GI bleeding risk
aspirin|alendronate|2|GI irritation
lisinopril|potassium chloride|3|Hyperkalaemia
enalapril|spironolactone|3|Hyperkalaemia: check potassium
ramipril|spironolactone|3|Hyperkalaemia: check potassium
lisinopril|spironolactone|3|Hyperkalaemia: check potassium
perindopril|spironolactone|3|Hyperkalaemia: check potassium
losartan|spironolactone|3|Hyperkalaemia: check potassium
losartan|potassium chloride|3|Hyperkalaemia
valsartan|spironolactone|3|Hyperkalaemia: check potassium
telmisartan|spironolactone|3|Hyperkalaemia: check potassium
spironolactone|potassium chloride|3|Hyperkalaemia
lisinopril|ibuprofen|2|NSAIDs reduce effect and harm the kidneys
enalapril|ibuprofen|2|NSAIDs reduce effect and harm the kidneys
ramipril|diclofenac|2|NSAIDs reduce effect and harm the kidneys
losartan|ibuprofen|2|NSAIDs reduce effect and harm the kidneys
losartan|diclofenac|2|NSAIDs reduce effect and harm the kidneys
furosemide|ibuprofen|2|NSAIDs reduce diuretic effect
furosemide|gentamicin|3|Ear and kidney toxicity
furosemide|amikacin|3|Ear and kidney toxicity
vancomycin|gentamicin|3|Kidney and ear toxicity
gentamicin|ibuprofen|2|Kidney toxicity
sildenafil|isosorbide mononitrate|4|Severe hypotension: contraindicated
sildenafil|glyceryl trinitrate|4|Severe hypotension: contraindicated
tadalafil|isosorbide mononitrate|4|Severe hypotension: contraindicated
tadalafil|glyceryl trinitrate|4|Severe hypotension: contraindicated
sildenafil|tamsulosin|2|Hypotension
tadalafil|tamsulosin|2|Hypotension
sildenafil|clarithromycin|2|Raises sildenafil level
simvastatin|clarithromycin|3|Rhabdomyolysis risk: stop simvastatin during course
simvastatin|erythromycin|3|Rhabdomyolysis risk
simvastatin|amiodarone|3|Myopathy risk: limit simvastatin dose
simvastatin|amlodipine|2|Limit simvastatin to 20 mg
simvastatin|fluconazole|3|Myopathy risk
simvastatin|itraconazole|4|Contraindicated: rhabdomyolysis
simvastatin|ketoconazole|4|Contraindicated: rhabdomyolysis
atorvastatin|clarithromycin|3|Myopathy risk
atorvastatin|itraconazole|3|Myopathy risk
atorvastatin|colchicine|2|Myopathy risk
simvastatin|colchicine|2|Myopathy risk
fenofibrate|atorvastatin|2|Myopathy risk
ezetimibe|fenofibrate|2|Gallstone risk: monitor
colchicine|clarithromycin|3|Colchicine toxicity: avoid
sertraline|tramadol|3|Serotonin syndrome and seizure risk
fluoxetine|tramadol|3|Serotonin syndrome and seizure risk
escitalopram|tramadol|3|Serotonin syndrome and seizure risk
paroxetine|tramadol|3|Serotonin syndrome, reduced tramadol effect
amitriptyline|tramadol|3|Serotonin syndrome and seizure risk
sertraline|linezolid|4|Serotonin syndrome: contraindicated
fluoxetine|linezolid|4|Serotonin syndrome: contraindicated
escitalopram|linezolid|4|Serotonin syndrome: contraindicated
sertraline|sumatriptan|2|Serotonin syndrome (rare)
fluoxetine|sumatriptan|2|Serotonin syndrome (rare)
sertraline|aspirin|2|Bleeding risk
sertraline|ibuprofen|2|Bleeding risk
sumatriptan|rizatriptan|4|Do not use two triptans within 24 hours
digoxin|amiodarone|3|Digoxin toxicity: halve the dose
digoxin|clarithromycin|3|Digoxin toxicity
digoxin|verapamil|3|Digoxin toxicity and bradycardia
digoxin|furosemide|2|Low potassium increases digoxin toxicity
digoxin|spironolactone|2|Raised digoxin level
bisoprolol|verapamil|3|Severe bradycardia / heart block
atenolol|verapamil|3|Severe bradycardia / heart block
metoprolol|verapamil|3|Severe bradycardia / heart block
propranolol|verapamil|3|Severe bradycardia / heart block
atenolol|diltiazem|2|Bradycardia / heart block
propranolol|salbutamol|3|Beta-blocker blocks salbutamol and can cause bronchospasm
atenolol|salbutamol|2|Reduced bronchodilation
bisoprolol|salbutamol|1|Cardioselective: usually acceptable
propranolol|insulin glargine|2|Masks hypoglycaemia symptoms
propranolol|glimepiride|2|Masks hypoglycaemia symptoms
ciprofloxacin|theophylline|3|Theophylline toxicity
clarithromycin|theophylline|3|Theophylline toxicity
erythromycin|theophylline|3|Theophylline toxicity
ciprofloxacin|glibenclamide|2|Hypoglycaemia
levofloxacin|amiodarone|3|QT prolongation
moxifloxacin|amiodarone|3|QT prolongation
levofloxacin|ondansetron|2|QT prolongation
azithromycin|ondansetron|2|QT prolongation
clarithromycin|ondansetron|2|QT prolongation
azithromycin|hydroxychloroquine|2|QT prolongation
levofloxacin|hydroxychloroquine|2|QT prolongation
haloperidol|ondansetron|2|QT prolongation
haloperidol|amiodarone|3|QT prolongation
haloperidol|metoclopramide|3|Extrapyramidal effects
olanzapine|metoclopramide|3|Extrapyramidal effects
quetiapine|clarithromycin|3|Raises quetiapine level
domperidone|clarithromycin|3|QT prolongation
domperidone|erythromycin|3|QT prolongation
domperidone|fluconazole|3|QT prolongation
domperidone|ketoconazole|4|Contraindicated: QT prolongation
domperidone|azithromycin|2|QT prolongation
tramadol|diazepam|3|Respiratory depression and sedation
morphine|diazepam|3|Respiratory depression and sedation
morphine|lorazepam|3|Respiratory depression and sedation
fentanyl|diazepam|3|Respiratory depression and sedation
pethidine|diazepam|3|Respiratory depression and sedation
codeine + paracetamol|diazepam|3|Respiratory depression and sedation
alprazolam|tramadol|3|Respiratory depression and sedation
clonazepam|tramadol|3|Respiratory depression and sedation
gabapentin|morphine|3|Respiratory depression
pregabalin|morphine|3|Respiratory depression
pregabalin|tramadol|2|Sedation and respiratory depression
zolpidem|diazepam|2|Excess sedation
carbamazepine|clarithromycin|3|Carbamazepine toxicity
carbamazepine|erythromycin|3|Carbamazepine toxicity
sodium valproate|lamotrigine|3|Raises lamotrigine level: rash risk, halve dose
sodium valproate|carbamazepine|2|Altered levels of both
phenytoin|fluconazole|3|Phenytoin toxicity
isoniazid|carbamazepine|3|Carbamazepine toxicity
isoniazid|phenytoin|3|Phenytoin toxicity
isoniazid|rifampicin|2|Liver toxicity: monitor LFT
isoniazid|paracetamol|2|Liver toxicity
rifampicin|drospirenone + ethinylestradiol|3|Contraceptive failure
rifampicin|ethinylestradiol + levonorgestrel|3|Contraceptive failure
carbamazepine|levonorgestrel|3|Emergency contraception less effective
carbamazepine|drospirenone + ethinylestradiol|3|Contraceptive failure
tranexamic acid|drospirenone + ethinylestradiol|3|Thrombosis risk
fluconazole|glibenclamide|2|Hypoglycaemia
fluconazole|glimepiride|2|Hypoglycaemia
glibenclamide|co-trimoxazole|3|Severe hypoglycaemia
glimepiride|co-trimoxazole|3|Severe hypoglycaemia
levothyroxine|calcium + vitamin d|2|Separate by 4 hours
levothyroxine|ferrous sulfate + folic acid|2|Separate by 4 hours
ciprofloxacin|ferrous sulfate + folic acid|2|Reduced antibiotic absorption: separate by 2 hours
ciprofloxacin|calcium + vitamin d|2|Reduced antibiotic absorption: separate by 2 hours
ciprofloxacin|aluminium + magnesium hydroxide|2|Reduced antibiotic absorption: separate by 2 hours
levofloxacin|aluminium + magnesium hydroxide|2|Reduced antibiotic absorption: separate by 2 hours
doxycycline|ferrous sulfate + folic acid|2|Reduced absorption: separate by 3 hours
doxycycline|calcium + vitamin d|2|Reduced absorption: separate by 3 hours
doxycycline|aluminium + magnesium hydroxide|2|Reduced absorption: separate by 3 hours
alendronate|calcium + vitamin d|2|Take alendronate 30 min before calcium
alendronate|ibuprofen|2|GI irritation
ketorolac|ibuprofen|3|Duplicate NSAID: avoid
ketorolac|diclofenac|3|Duplicate NSAID: avoid
naproxen|ibuprofen|3|Duplicate NSAID: avoid
diclofenac|ibuprofen|3|Duplicate NSAID: avoid
prednisolone|ibuprofen|2|GI bleeding risk
prednisolone|diclofenac|2|GI bleeding risk
dexamethasone|ibuprofen|2|GI bleeding risk
metformin|furosemide|1|May raise metformin level
allopurinol|amoxicillin|1|Higher rate of skin rash
amlodipine|clarithromycin|2|Hypotension
metoclopramide|ondansetron|1|Usually safe: monitor
`);

module.exports = { DEPARTMENTS, SPECIALITIES, NATIONALITIES, PAYERS, PLANS, REJECTIONS, LEDGER, LAB_PANELS, PACKAGES, TEMPLATES, INTERACTIONS };
