import { src, band, defs, table } from './kit.mjs';

// Minimum years of training after medical school for board eligibility, including a first preliminary year.
const RES = [
  ['Family medicine', 3, 'All ages, primary care'], ['Internal medicine', 3, 'Adult illness; the door to many subspecialties'], ['Pediatrics', 3, 'Children and adolescents'],
  ['Emergency medicine', '3 to 4', 'Anything that arrives at the emergency department'], ['Physical medicine and rehabilitation', '3 to 4', 'Function after injury, stroke and disability'],
  ['Anesthesiology', 4, 'Anesthesia, pain, critical care'], ['Dermatology', 4, 'Skin, hair and nails'], ['Neurology', 4, 'Brain and nerves, without surgery'], ['Obstetrics and gynecology', 4, 'Pregnancy, birth, reproductive health and its surgery'],
  ['Ophthalmology', 4, 'Eyes, medical and surgical'], ['Pathology', 4, 'Diagnosis from tissue, blood and lab work'], ['Psychiatry', 4, 'Mental illness'],
  ['Diagnostic radiology', 5, 'Reading images'], ['Radiation oncology', 5, 'Treating cancer with radiation'], ['General surgery', 5, 'Abdomen, breast, trauma and more'], ['Orthopaedic surgery', 5, 'Bones and joints'], ['Otolaryngology', 5, 'Ear, nose, throat, head and neck'], ['Urology', 5, 'Urinary tract and male reproductive system'],
  ['Plastic surgery', 6, 'Reconstruction and cosmetic surgery'], ['Neurological surgery', 7, 'Surgery of the brain and spine'],
];
const chart = `<ul class="hc-res">${RES.map(([n, y, what]) => `<li><p><b>${n}</b><span>${what}</span></p><em>${y} years</em><i style="--w:${(parseInt(String(y).slice(-1), 10) / 7 * 100).toFixed(1)}" aria-hidden="true"></i></li>`).join('')}</ul>`;

export default {
  file: 'fields/index.html', path: '/fields/',
  title: 'Areas of study in medicine, dentistry and nursing',
  description: 'What students study, the medical and dental specialties with their training lengths, nursing specialties, and the other health professions.',
  main: `<main id="main" class="hc">
<section class="hc-hero"><div class="hc-in">
<h1>Areas of study</h1>
<p class="hc-lede">First the shared sciences, then a field. Physicians choose a specialty; the longest training is more than twice the shortest.</p>
${chart}
<p>Bars show the minimum years after medical school. Preventive medicine, medical genetics, nuclear medicine, allergy and immunology, colon and rectal surgery and thoracic surgery have their own boards and routes. The 24 member boards of the American Board of Medical Specialties certify 38 specialties and 90 subspecialties; osteopathic boards certify too.</p>
${src(['Washington University, residency lengths', 'https://residency.wustl.edu/residencies/length-of-residencies/'], ['ABMS member boards', 'https://abms.org/member-boards/'])}
</div></section>

${band('plain', 'school', 'What students study first', `${defs([
  ['Medical school', 'Anatomy, physiology, biochemistry, genetics, microbiology, immunology, pathology and pharmacology; then rotations in internal medicine, surgery, pediatrics, obstetrics and gynecology, psychiatry, family medicine and neurology.'],
  ['Dental school', 'Much of the same science plus oral anatomy, dental materials, operative dentistry, periodontics, endodontics, prosthodontics, oral surgery and radiology, practiced on models and then patients.'],
  ['Nursing school', 'Anatomy, physiology, microbiology, pharmacology and health assessment; then medical-surgical, pediatric, maternity, mental health and community nursing, with supervised clinical hours.'],
])}`)}

${band('amber', 'sub', 'Subspecialties (fellowships)', `${table(['After', 'Examples, with usual added years'], [
  ['Internal medicine', 'Cardiology (3), gastroenterology (3), pulmonary and critical care (3), hematology and oncology (3), nephrology (2), infectious disease (2), endocrinology (2), rheumatology (2), geriatrics (1)'],
  ['Pediatrics', 'Neonatology, pediatric cardiology, pediatric emergency medicine, pediatric oncology (usually 3)'],
  ['General surgery', 'Vascular, pediatric, cardiothoracic, surgical oncology, transplant, colon and rectal, critical care (1 to 3)'],
  ['Psychiatry', 'Child and adolescent, addiction, forensic, geriatric (1 to 2)'],
  ['Radiology and anesthesiology', 'Interventional radiology, neuroradiology, pain medicine, cardiac anesthesia, critical care (1 to 2)'],
], 'Common fellowships')}`)}

${band('mint', 'dental', 'The 12 dental specialties', `${defs([
  ['Dental anesthesiology', 'Sedation and anesthesia for dental care'], ['Dental public health', 'Preventing disease across communities'], ['Endodontics', 'Pulp and roots, including root canals'], ['Oral and maxillofacial pathology', 'Diagnosing disease of the mouth and jaws'], ['Oral and maxillofacial radiology', 'Imaging of the head and jaws'], ['Oral and maxillofacial surgery', 'Extractions, implants, jaw surgery, trauma (4 years or more)'], ['Oral medicine', 'Mouth conditions in medically complex patients'], ['Orofacial pain', 'Pain of the jaw, face and head'], ['Orthodontics', 'Straightening teeth and jaws'], ['Pediatric dentistry', 'Children, including those with special needs'], ['Periodontics', 'Gums, bone and implants'], ['Prosthodontics', 'Replacing and restoring teeth'],
])}
${src(['National Commission on dental specialties', 'https://ncrdscb.ada.org/recognized-dental-specialties'])}`)}

${band('plain', 'nursing', 'Nursing specialties', `<p>Registered nurses move into areas by experience and certification: critical care, emergency, operating room, labor and delivery, oncology, pediatrics, psychiatric, home health, hospice, public health, school nursing, informatics, case management, education and management.</p>
<p>Nurse practitioners train for a patient group: family, adult and older adult (primary or acute care), pediatric, neonatal, women's health, or psychiatric and mental health.</p>`)}

${band('coral', 'others', 'The other health professions', `${table(['Profession', 'Usual training'], [
  ['Physician assistant (PA)', 'Bachelor\'s, then a graduate program of about 2 to 3 years, and the PANCE exam'],
  ['Pharmacist', 'Doctor of Pharmacy (PharmD), sometimes residency'],
  ['Physical therapist', 'Doctor of Physical Therapy'],
  ['Occupational therapist', 'Master\'s or doctorate'],
  ['Optometrist', 'Doctor of Optometry. Not the same as an ophthalmologist, who is a physician'],
  ['Podiatrist', 'Doctor of Podiatric Medicine, then residency'],
  ['Chiropractor', 'Doctor of Chiropractic'],
  ['Psychologist', 'Doctorate (PhD or PsyD) and supervised practice'],
  ['Clinical social worker', 'Master of Social Work and supervised practice'],
  ['Speech-language pathologist; audiologist', 'Master\'s; Doctor of Audiology'],
  ['Genetic counselor', 'Master\'s'],
  ['Dietitian', 'Graduate degree and supervised practice'],
  ['Respiratory therapist', 'Associate degree or higher'],
  ['Laboratory, imaging and sonography staff', 'Certificate to bachelor\'s, with certification'],
  ['EMT and paramedic', 'Weeks for EMT; a year or more for paramedic'],
  ['Public health; health administration', 'Often a master\'s (MPH; MHA)'],
], 'Professions beside doctors, dentists and nurses')}`)}
</main>`,
};
