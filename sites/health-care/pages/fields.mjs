import { src, part, top, defs, opens } from './kit.mjs';

// Minimum years of training after medical school for board eligibility, including a first preliminary year.
const RES = [
  ['Family medicine', 3, 'All ages, primary care'], ['Internal medicine', 3, 'Adult illness, and the way into many subspecialties'], ['Pediatrics', 3, 'Children and adolescents'],
  ['Emergency medicine', '3 to 4', 'Anything that arrives at the emergency department'], ['Physical medicine and rehabilitation', '3 to 4', 'Function after injury, stroke and disability'],
  ['Anesthesiology', 4, 'Anesthesia, pain, critical care'], ['Dermatology', 4, 'Skin, hair and nails'], ['Neurology', 4, 'Brain and nerves, without surgery'], ['Obstetrics and gynecology', 4, 'Pregnancy, birth, reproductive health and its surgery'],
  ['Ophthalmology', 4, 'Eyes, medical and surgical'], ['Pathology', 4, 'Diagnosis from tissue, blood and lab work'], ['Psychiatry', 4, 'Mental illness'],
  ['Diagnostic radiology', 5, 'Reading images'], ['Radiation oncology', 5, 'Treating cancer with radiation'], ['General surgery', 5, 'Abdomen, breast, trauma and more'], ['Orthopaedic surgery', 5, 'Bones and joints'], ['Otolaryngology', 5, 'Ear, nose, throat, head and neck'], ['Urology', 5, 'Urinary tract and male reproductive system'],
  ['Plastic surgery', 6, 'Reconstruction and cosmetic surgery'], ['Neurological surgery', 7, 'Surgery of the brain and spine'],
];
const LENGTHS = [...new Set(RES.map(([, years]) => years))];
const byYears = `<ul class="hc-years hc-res">${LENGTHS.map((y) => `<li><b>${y} years</b><ul>${RES.filter((r) => r[1] === y).map(([n, , what]) => `<li><strong>${n}</strong> ${what}</li>`).join('')}</ul></li>`).join('')}</ul>`;

export default {
  file: 'fields/index.html', path: '/fields/',
  title: 'Medical, dental and nursing specialties in the United States',
  description: 'What students study, the medical and dental specialties with their training lengths, nursing specialties, and the other health professions.',
  main: `<main id="main" class="hc">
${top('microscope', 'Medical, dental and nursing specialties in the US', 'Everyone learns the same sciences first, then picks a field. For doctors, the longest training is more than twice the shortest.')}

${part('doctors', 'Doctors: specialties by years of training', `<p class="hc-intro">The years are the least you need after medical school.</p>
${byYears}
<p>Preventive medicine, medical genetics, nuclear medicine, allergy and immunology, colon and rectal surgery and thoracic surgery have their own boards and routes. The 24 member boards of the American Board of Medical Specialties certify 38 specialties and 90 subspecialties; osteopathic boards certify too.</p>
${src(['Washington University, residency lengths', 'https://residency.wustl.edu/residencies/length-of-residencies/'], ['ABMS member boards', 'https://abms.org/member-boards/'])}`)}

${part('school', 'What students learn first', `${opens([
  ['Medical school', '<p>The accreditor (LCME) requires the biomedical, behavioral and social sciences; acute, chronic, rehabilitative and end-of-life care; health promotion; communication; ethics and professionalism; and how health systems work. Each school designs its own courses.</p>'],
  ['Dental school', '<p>One school (University of Washington) lists nine areas of competence: critical thinking; ethics and professionalism; the science of health and disease; prevention; practice management; medical management; care for diverse patients; dental and maxillofacial surgery; and restoring form and function.</p>'],
  ['Nursing school', '<p>The RN licensing exam shows what must be mastered: managing care; safety and infection control; health promotion; psychosocial care; basic care and comfort; medicines; reducing risk; and how the body adapts to illness.</p>'],
])}
${src(['LCME accreditation standards', 'https://lcme.org/2028-29_functions-and-structure_2026-07-22/'], ['UW dental competencies', 'https://dental.washington.edu/course-catalog/predoctoral-competencies'], ['NCSBN NCLEX-RN test plan, 2026', 'https://www.ncsbn.org/public-files/2026_RN_Test%20Plan_English-F.pdf'])}`)}

${part('sub', 'Subspecialties (fellowships)', `<p class="hc-intro">Open a field to see where it leads, with the usual added years.</p>
${opens([
  ['After internal medicine', '<p>Cardiology (3), gastroenterology (3), pulmonary and critical care (3), hematology and oncology (3), nephrology (2), infectious disease (2), endocrinology (2), rheumatology (2), geriatrics (1)</p>'],
  ['After pediatrics', '<p>Cardiology, critical care, hematology and oncology, gastroenterology (3 each), neonatology, emergency medicine (2 to 3)</p>'],
  ['After general surgery', '<p>Complex general surgical oncology, pediatric surgery (2), surgical critical care. Thoracic surgery and colon and rectal surgery have their own boards</p>'],
  ['After psychiatry', '<p>Child and adolescent (2), addiction (1), consultation-liaison, forensic, geriatric, sleep</p>'],
  ['After radiology and anesthesiology', '<p>Neuroradiology, pediatric radiology, nuclear radiology, pain medicine (1), adult cardiac and pediatric anesthesiology, critical care</p>'],
])}
${src(['ABMS certificates', 'https://abms.org/member-boards/specialty-subspecialty-certificates/'], ['ABIM certification policies', 'https://www.abim.org/media/gfln3swg/policies-and-procedures.pdf'], ['ABMS subspecialty requirements', 'https://www.abms.org/wp-content/uploads/2025/06/Requirements-for-Initial-Certification-Subspecialty_V2_20250613.pdf'])}`)}

${part('dental', 'The 12 dental specialties', `${defs([
  ['Dental anesthesiology', 'Sedation and anesthesia for dental care'], ['Dental public health', 'Preventing disease across communities'], ['Endodontics', 'Pulp and roots, including root canals'], ['Oral and maxillofacial pathology', 'Diagnosing disease of the mouth and jaws'], ['Oral and maxillofacial radiology', 'Imaging of the head and jaws'], ['Oral and maxillofacial surgery', 'Extractions, implants, jaw surgery, trauma (4 years or more)'], ['Oral medicine', 'Mouth conditions in medically complex patients'], ['Orofacial pain', 'Pain of the jaw, face and head'], ['Orthodontics', 'Straightening teeth and jaws'], ['Pediatric dentistry', 'Children, including those with special needs'], ['Periodontics', 'Gums, bone and implants'], ['Prosthodontics', 'Replacing and restoring teeth'],
])}
${src(['National Commission on dental specialties', 'https://ncrdscb.ada.org/recognized-dental-specialties'])}`)}

${part('nursing', 'Nursing specialties', `<p>Registered nurses can work in areas such as addiction, heart care, critical care, genetics, newborn care, kidney care, public health, rehabilitation, cancer care and care of older people.</p>
<p>Nurse practitioners can serve as primary care providers in family, pediatric, adult or older-adult care.</p>
${src(['BLS on registered nurses', 'https://www.bls.gov/ooh/healthcare/registered-nurses.htm'], ['MedlinePlus on care providers', 'https://medlineplus.gov/ency/article/001933.htm'])}`)}

${part('others', 'The other health professions', `<p class="hc-intro">Doctors, dentists and nurses are only part of the workforce. Open any of the rest.</p>
${opens([
  ['Physician assistant (PA)', '<p>Bachelor\'s, then a graduate program of about 27 months, and the PANCE exam.</p>'],
  ['Pharmacist', '<p>Doctor of Pharmacy (PharmD). Licensing exams: the NAPLEX, and in most states a pharmacy law exam (MPJE).</p>'],
  ['Physical therapist', '<p>Doctor of Physical Therapy. Then a national exam (NPTE) and a state license.</p>'],
  ['Occupational therapist', '<p>Master\'s.</p>'],
  ['Optometrist', '<p>Doctor of Optometry. An ophthalmologist is a physician and does more kinds of eye surgery.</p>'],
  ['Podiatrist', '<p>Doctor of Podiatric Medicine (4 years), then a residency.</p>'],
  ['Chiropractor', '<p>Doctor of Chiropractic.</p>'],
  ['Psychologist', '<p>Doctorate (PhD or PsyD), internship and supervised experience.</p>'],
  ['Audiologist; speech-language pathologist', '<p>Doctorate (audiology); master\'s (speech).</p>'],
  ['Genetic counselor', '<p>Master\'s.</p>'],
  ['Dietitian', '<p>Graduate degree (for new candidates since 2024) and supervised practice.</p>'],
  ['Respiratory therapist', '<p>Associate degree.</p>'],
  ['Laboratory technologist', '<p>Bachelor\'s.</p>'],
  ['Imaging technologist; sonographer', '<p>Associate degree.</p>'],
  ['EMT and paramedic', '<p>Certificate program.</p>'],
])}
<p>Social workers, public health staff and health administrators also work throughout the system.</p>
${src(['BLS healthcare occupations', 'https://www.bls.gov/ooh/healthcare/'], ['BLS on psychologists', 'https://www.bls.gov/ooh/life-physical-and-social-science/psychologists.htm'], ['AAPA on becoming a PA', 'https://aapa.org/Become-a-PA'], ['CDR on dietitians', 'https://cdrnet.org/graduatedegree'])}`)}
</main>`,
};
