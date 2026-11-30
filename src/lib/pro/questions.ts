// Knowledge-test question banks (WP3). DRAFT: a nurse or doctor on the team must review
// every question before the pitch; wrong medical content damages credibility.
export interface Question {
  id: string;
  q: string;
  o: string[];
  a: number;
}
const Q = (id: string, q: string, o: string[], a: number): Question => ({ id, q, o, a });

const nurseP1: Question[] = [
  Q(
    "n1-1",
    "Before any procedure at home, the first step is to:",
    [
      "Start quickly to save time",
      "Verify patient identity and consent",
      "Ask family to leave",
      "Check payment",
    ],
    1,
  ),
  Q(
    "n1-2",
    "Correct hand hygiene with alcohol rub takes about:",
    ["5 seconds", "20–30 seconds", "2 minutes", "Not needed with gloves"],
    1,
  ),
  Q(
    "n1-3",
    "Used sharps must be disposed of in:",
    ["Household bin", "A puncture-proof sharps container", "A plastic bag", "The toilet"],
    1,
  ),
  Q(
    "n1-4",
    "A normal adult resting pulse rate is roughly:",
    ["30–50 per minute", "60–100 per minute", "110–140 per minute", "150+ per minute"],
    1,
  ),
  Q(
    "n1-5",
    "A normal oxygen saturation (SpO2) for a healthy adult is usually:",
    ["70–80%", "85–89%", "95–100%", "Over 100%"],
    2,
  ),
  Q(
    "n1-6",
    "The 'rights' of medication administration include right patient, right drug, right dose, right route and:",
    ["Right price", "Right time", "Right colour", "Right brand"],
    1,
  ),
  Q(
    "n1-7",
    "Before giving an injection you should check the patient for:",
    ["Their blood group only", "Known allergies", "Their weight only", "Nothing"],
    1,
  ),
  Q("n1-8", "Blood glucose is usually measured in Pakistan in:", ["mg/dL", "kg", "mmHg", "°C"], 0),
];
const nurseP2: Question[] = [
  Q(
    "n2-1",
    "A wound shows spreading redness, heat and fever. You should:",
    [
      "Ignore until next visit",
      "Prescribe antibiotics yourself",
      "Document and escalate to the treating doctor",
      "Remove the dressing permanently",
    ],
    2,
  ),
  Q(
    "n2-2",
    "During an IV drip at home the patient suddenly develops breathlessness and rash. First action:",
    [
      "Speed up the drip",
      "Stop the infusion and call for medical help",
      "Give water",
      "Leave and come back later",
    ],
    1,
  ),
  Q(
    "n2-3",
    "An elderly diabetic patient is sweaty and confused. You should first:",
    ["Check blood sugar", "Give insulin", "Let them sleep", "Call the pharmacy"],
    0,
  ),
  Q(
    "n2-4",
    "The family asks you to double today's dose to 'finish faster'. You:",
    [
      "Agree",
      "Explain you follow the prescription only and refer to the doctor",
      "Give half",
      "Ignore them",
    ],
    1,
  ),
  Q(
    "n2-5",
    "Blood pressure reads 190/120 with headache. You should:",
    [
      "Record and escalate urgently to the doctor",
      "Give any tablet you have",
      "Do nothing",
      "Recheck next week",
    ],
    0,
  ),
  Q(
    "n2-6",
    "You arrive and the address is unsafe. You should:",
    [
      "Enter anyway",
      "Leave, stay safe and inform HOMIGO CARE",
      "Ask the patient to pay more",
      "Post about it online",
    ],
    1,
  ),
  Q(
    "n2-7",
    "After a dressing, the correct record includes:",
    [
      "Only the time",
      "Wound appearance, procedure, patient response and follow-up",
      "Nothing if all went well",
      "Only the price",
    ],
    1,
  ),
  Q(
    "n2-8",
    "Before leaving a bedbound patient, you should check:",
    ["Pressure areas and safe positioning", "Their phone", "Their TV", "Nothing"],
    0,
  ),
];
const student2: Question[] = [
  Q(
    "s2-1",
    "As a student nurse you are asked to start an IV without supervision. You:",
    [
      "Do it to save time",
      "Decline and wait for your supervisor",
      "Ask the family to help",
      "Watch a video and try",
    ],
    1,
  ),
  Q(
    "s2-2",
    "Your supervised services on HOMIGO CARE are:",
    [
      "Any service the patient asks for",
      "Only the supervised services you are approved for",
      "Prescribing",
      "Diagnosis",
    ],
    1,
  ),
  Q(
    "s2-3",
    "You notice an abnormal vital sign during a supervised check. You:",
    [
      "Report it to your supervisor and record it",
      "Keep it to yourself",
      "Change the patient's medicine",
      "Leave",
    ],
    0,
  ),
  Q(
    "s2-4",
    "How should you introduce yourself to a patient?",
    [
      "As a doctor",
      "As a student nurse working under supervision",
      "As a registered nurse",
      "Don't introduce yourself",
    ],
    1,
  ),
  Q(
    "s2-5",
    "During supervised wound dressing the wound looks infected. You:",
    [
      "Inform your supervisor before continuing",
      "Apply any cream you have",
      "Ignore it",
      "Prescribe antibiotics",
    ],
    0,
  ),
  Q(
    "s2-6",
    "Correct hand hygiene before a dressing should be done:",
    [
      "Only if hands look dirty",
      "Every time, before and after patient contact",
      "Once a day",
      "Never with gloves",
    ],
    1,
  ),
  Q(
    "s2-7",
    "Your notes after a supervised visit should be:",
    [
      "Signed and include your supervisor's name",
      "Written later from memory",
      "Skipped",
      "Shared on social media",
    ],
    0,
  ),
  Q(
    "s2-8",
    "If the patient refuses care, you:",
    [
      "Force them",
      "Respect the refusal, document it and inform your supervisor",
      "Leave without telling anyone",
      "Call the police",
    ],
    1,
  ),
];
const doctorP1: Question[] = [
  Q(
    "d1-1",
    "A first-line oral medicine for type 2 diabetes without contraindications is usually:",
    ["Metformin", "Amoxicillin", "Omeprazole", "Salbutamol"],
    0,
  ),
  Q(
    "d1-2",
    "Blood pressure is classified as hypertension (stage 2) in adults when it is consistently at least:",
    ["120/80", "140/90", "100/60", "110/70"],
    1,
  ),
  Q(
    "d1-3",
    "Before prescribing a penicillin, you must ask about:",
    ["Penicillin allergy", "Favourite food", "Blood group", "Height"],
    0,
  ),
  Q(
    "d1-4",
    "An HbA1c of 6.5% or more is consistent with:",
    ["Diabetes", "Anaemia", "Asthma", "Normal result"],
    0,
  ),
  Q(
    "d1-5",
    "The commonest cause of community-acquired pneumonia is:",
    ["Streptococcus pneumoniae", "E. coli", "Candida", "Malaria"],
    0,
  ),
  Q(
    "d1-6",
    "Oral rehydration solution is first-line treatment for:",
    ["Mild to moderate dehydration from diarrhoea", "Heart attack", "Fracture", "Migraine"],
    0,
  ),
  Q("d1-7", "Paracetamol overdose mainly damages the:", ["Liver", "Lungs", "Eyes", "Skin"], 0),
  Q(
    "d1-8",
    "A sudden crushing chest pain with sweating suggests:",
    ["Acute coronary syndrome", "Indigestion only", "Anxiety only", "Muscle strain only"],
    0,
  ),
];
const doctorP2: Question[] = [
  Q(
    "d2-1",
    "At a home visit an elderly patient has fever, confusion and low BP. You should:",
    [
      "Arrange urgent hospital transfer",
      "Prescribe paracetamol and leave",
      "Wait 3 days",
      "Advise rest only",
    ],
    0,
  ),
  Q(
    "d2-2",
    "The family asks for antibiotics for a simple viral cold. You:",
    [
      "Explain why they are not needed and give safety advice",
      "Prescribe the strongest antibiotic",
      "Give injections",
      "Refuse to talk",
    ],
    0,
  ),
  Q(
    "d2-3",
    "A patient on warfarin has new bruising. You should:",
    [
      "Check INR and review the dose",
      "Add aspirin",
      "Ignore it",
      "Stop all medicines yourself without assessment",
    ],
    0,
  ),
  Q(
    "d2-4",
    "A home-visit patient shows signs of stroke (face droop, arm weakness). You:",
    [
      "Arrange emergency transfer immediately",
      "Book a review next week",
      "Give sleeping tablets",
      "Advise massage",
    ],
    0,
  ),
  Q(
    "d2-5",
    "You are unsure of a diagnosis at home. The safest step is:",
    [
      "Arrange tests or refer, and document",
      "Guess and prescribe",
      "Leave without a plan",
      "Tell the patient nothing",
    ],
    0,
  ),
  Q(
    "d2-6",
    "Your note must include:",
    [
      "Complaint, findings, diagnosis, plan and follow-up",
      "Only the fee",
      "Only the prescription",
      "Nothing if well",
    ],
    0,
  ),
  Q(
    "d2-7",
    "A child with diarrhoea is lethargic and not drinking. You:",
    [
      "Treat as severe dehydration and refer urgently",
      "Give ORS and leave",
      "Prescribe antidiarrhoeal drugs",
      "Wait",
    ],
    0,
  ),
  Q(
    "d2-8",
    "Before prescribing a new medicine for an elderly patient you should:",
    [
      "Review their current medicines for interactions",
      "Double the usual dose",
      "Skip asking about kidneys",
      "Ignore allergies",
    ],
    0,
  ),
];
const shared3: Question[] = [
  Q(
    "e3-1",
    "Patient information may be shared with:",
    [
      "Anyone who asks",
      "Only people involved in care, with consent",
      "Social media",
      "Other patients",
    ],
    1,
  ),
  Q(
    "e3-2",
    "On HOMIGO CARE, a visit can be closed only when:",
    [
      "The patient pays",
      "The service note is submitted",
      "The professional decides",
      "The admin calls",
    ],
    1,
  ),
  Q(
    "e3-3",
    "To open a patient's records you need:",
    [
      "Nothing",
      "The booking's access code from the patient",
      "The patient's CNIC",
      "Admin's password",
    ],
    1,
  ),
  Q(
    "e3-4",
    "If you made a mistake in a submitted note, you:",
    ["Delete it", "Add an amendment with a reason", "Ask admin to hide it", "Ignore it"],
    1,
  ),
  Q(
    "e3-5",
    "Working outside your scope of practice is:",
    [
      "Fine if the patient agrees",
      "Not allowed",
      "Allowed at night",
      "Allowed for regular patients",
    ],
    1,
  ),
  Q(
    "e3-6",
    "A patient offers you a large cash gift. You:",
    [
      "Accept it",
      "Politely decline and follow HOMIGO CARE policy",
      "Ask for more",
      "Accept and hide it",
    ],
    1,
  ),
  Q(
    "e3-7",
    "Photographing a patient for social media is:",
    [
      "Fine",
      "Not allowed without explicit consent and a care reason",
      "Good marketing",
      "Allowed if face hidden",
    ],
    1,
  ),
  Q(
    "e3-8",
    "If you see signs of abuse during a visit, you:",
    [
      "Ignore it",
      "Document and report it through the correct channel",
      "Confront the family aggressively",
      "Post about it",
    ],
    1,
  ),
];

export const BANKS = {
  nurse: { p1: nurseP1, p2: nurseP2 },
  doctor: { p1: doctorP1, p2: doctorP2 },
  student2,
  shared3,
};
