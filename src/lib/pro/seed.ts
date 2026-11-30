import {
  REGISTER_DOC,
  computeBadge,
  createDocs,
  emptyAssessment,
  type Assessment,
  type CredentialDoc,
  type ProRole,
  type Professional,
  type ServiceRequest,
} from "./rules";
import type {
  ServiceDef,
  PatientAccount,
  HealthRecord,
  Thread,
  Message,
  Notice,
  Rating,
  Complaint,
  AccessEntry,
  Facility,
  LabTest,
  EquipmentItem,
} from "./platform";
import type { Medicine } from "./medication";

const day = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
};
// Fixed seed timestamp so server and browser render identical text.
const SEED_AT = `${day(-7)}T09:00:00.000Z`;
const verifiedDocs = (role: ProRole, by = "HOMIGO CARE Admin"): CredentialDoc[] => {
  const reg = REGISTER_DOC[role];
  return createDocs(role).map((d) =>
    d.optional
      ? d
      : {
          ...d,
          status: "verified",
          fileName: `${d.id}-demo.pdf`,
          uploadedAt: SEED_AT,
          verifiedBy: by,
          verifiedAt: SEED_AT,
          ...(d.id === reg.docId
            ? {
                registerCheck: {
                  source: reg.source,
                  number: "DEMO-000123",
                  result: "match" as const,
                  checkedBy: by,
                  checkedAt: SEED_AT,
                  live: false,
                },
              }
            : {}),
        },
  );
};
const passed = (s1: number, s2: number, s3: number): Assessment => {
  const a: Assessment = {
    phases: [
      { phase: 1, attempts: [{ score: s1, at: SEED_AT }], passed: true },
      { phase: 2, attempts: [{ score: s2, at: SEED_AT }], passed: true },
      { phase: 3, attempts: [{ score: s3, at: SEED_AT }], passed: true },
    ],
  };
  const badge = computeBadge(a);
  return badge ? { ...a, badge } : a;
};
const demoInterview = (careType: string) => ({
  prompt: `In up to 2 minutes, explain to a patient how you would carry out ${careType}.`,
  careType,
  blobId: "",
  durationSec: 95,
  submittedAt: SEED_AT,
  review: {
    clarity: 5,
    accuracy: 4,
    empathy: 5,
    professionalism: 5,
    note: "Clear, calm explanation. Demo review.",
    by: "HOMIGO CARE Admin",
    at: SEED_AT,
  },
});

// Fictional seed professionals (Islamabad / Rawalpindi). Real people are entered on the demo
// device through the app's own screens and never written into source files.
export const seedPros: Professional[] = [
  {
    id: "pro-ayesha",
    name: "Ayesha Raza",
    initials: "AR",
    role: "Home Visit Nurse",
    experienceYears: 8,
    specialization: "Wound care",
    qualifications: ["BSc Nursing", "PNC registered"],
    approvedServices: ["Wound dressing", "Injection", "Vitals check", "IV drip"],
    verification: "approved",
    docs: verifiedDocs("Home Visit Nurse"),
    employment: [{ employer: "PIMS, Islamabad", position: "Staff Nurse", years: 8 }],
    assessment: passed(0.875, 0.875, 1),
    interview: demoInterview("wound dressing"),
    affiliation: { name: "PIMS, Islamabad", department: "Surgical ward" },
    roleDetails: { areas: "F-10, F-11, G-11, E-11", visitLength: "45–60 minutes" },
    reviewedBy: "HOMIGO CARE Admin",
    reviewedAt: SEED_AT,
  },
  {
    id: "pro-bilal",
    name: "Bilal Ahmed",
    initials: "BA",
    role: "Hospital Navigator Nurse",
    experienceYears: 0,
    specialization: "",
    qualifications: [],
    approvedServices: [],
    verification: "in_progress",
    docs: createDocs("Hospital Navigator Nurse").map((d) =>
      d.id === "cnic"
        ? { ...d, status: "uploaded" as const, fileName: "cnic-demo.jpg", uploadedAt: SEED_AT }
        : d,
    ),
    employment: [],
    assessment: emptyAssessment(),
  },
  {
    id: "pro-hina",
    name: "Dr. Hina Qureshi",
    initials: "HQ",
    role: "General Physician",
    experienceYears: 11,
    specialization: "General physician",
    qualifications: ["MBBS", "FCPS (Medicine)", "PMDC registered"],
    approvedServices: ["Doctor consultation"],
    verification: "approved",
    docs: verifiedDocs("General Physician"),
    employment: [
      { employer: "Holy Family Hospital, Rawalpindi", position: "Consultant Physician", years: 11 },
    ],
    assessment: passed(1, 0.875, 1),
    affiliation: { name: "Holy Family Hospital, Rawalpindi", department: "Medicine" },
    roleDetails: {
      consultTypes: "Home visit, follow-up review",
      clinic: "Saddar Family Clinic (demo)",
    },
    reviewedBy: "HOMIGO CARE Admin",
    reviewedAt: SEED_AT,
  },
  {
    id: "pro-fatima",
    name: "Fatima Noor",
    initials: "FN",
    role: "Hospital Companion Nurse",
    experienceYears: 5,
    specialization: "Bedside support",
    qualifications: ["Diploma in Nursing", "PNC registered"],
    approvedServices: ["Hospital Companion Nurse"],
    verification: "approved",
    docs: verifiedDocs("Hospital Companion Nurse"),
    availability: { days: [0, 1, 2, 3, 4, 5, 6], from: "08:00", to: "20:00" },
    employment: [{ employer: "Shifa International, Islamabad", position: "Ward Nurse", years: 5 }],
    assessment: passed(0.75, 0.875, 0.875),
    interview: demoInterview("bedside support"),
    affiliation: { name: "Shifa International, Islamabad" },
    roleDetails: {
      hospitals: "Shifa, PIMS, Polyclinic",
      wards: "Medical, surgical",
      shifts: "Day, night",
    },
    reviewedBy: "HOMIGO CARE Admin",
    reviewedAt: SEED_AT,
  },
];

const req = (
  r: Partial<ServiceRequest> &
    Pick<ServiceRequest, "id" | "patientName" | "service" | "date" | "start">,
): ServiceRequest => ({
  patientInitials: r.patientName
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2),
  durationMin: 60,
  area: "House 12, Street 4, F-10/2, Islamabad",
  status: "pending",
  version: 1,
  history: [{ at: SEED_AT, by: "Patient", action: "Booking requested" }],
  notes: [],
  ...r,
});

export const seedRequests: ServiceRequest[] = [
  req({
    id: "r7",
    patientId: "patient-sara",
    patientName: "Ali Khan",
    service: "Doctor consultation",
    date: day(1),
    start: "17:00",
    durationMin: 30,
    requestedProId: "pro-hina",
  }),
  req({
    id: "r1",
    patientId: "patient-sara",
    patientName: "Ahmed Khan",
    service: "Wound dressing",
    date: day(1),
    start: "10:00",
  }),
  req({
    id: "r2",
    patientId: "patient-zainab",
    patientName: "Zainab Ali",
    service: "Injection",
    date: day(1),
    start: "10:30",
    durationMin: 30,
    area: "G-11/3, Islamabad",
  }),
  req({
    id: "r3",
    patientId: "patient-hamza",
    patientName: "Hamza Siddiqui",
    service: "Physiotherapy session",
    date: day(2),
    start: "16:00",
    area: "Saddar, Rawalpindi",
  }),
  req({
    id: "r4",
    patientId: "patient-nadia",
    patientName: "Nadia Hussain",
    service: "Vitals check",
    date: day(2),
    start: "09:00",
    durationMin: 30,
    status: "accepted",
    assignedTo: "pro-ayesha",
    version: 2,
    accessCode: "482915",
    accessLevel: "basic",
    accessAttempts: 0,
  }),
  req({
    id: "r5",
    patientId: "patient-ali",
    patientName: "Ali Raza",
    service: "IV drip",
    date: day(-1),
    start: "15:00",
    durationMin: 90,
    status: "notes_required",
    assignedTo: "pro-ayesha",
    version: 3,
    accessCode: "730164",
    accessLevel: "full",
    accessAttempts: 0,
  }),
  req({
    id: "r8",
    patientId: "patient-sara",
    patientName: "Ahmed Khan",
    service: "Vitals check",
    date: day(0),
    start: "18:00",
    durationMin: 30,
    status: "accepted",
    assignedTo: "pro-ayesha",
    version: 2,
    accessCode: "615283",
    accessLevel: "basic",
    accessAttempts: 0,
  }),
  req({
    id: "r6",
    patientId: "patient-sara",
    patientName: "Sara Khan",
    service: "Injection",
    date: day(-3),
    start: "11:00",
    durationMin: 30,
    status: "completed",
    assignedTo: "pro-ayesha",
    version: 5,
    notes: [
      {
        version: 1,
        serviceDelivered: "IM injection as prescribed",
        observations: "Vitals stable, site clean",
        procedures: "Injection given, left deltoid",
        response: "Tolerated well",
        followUp: "Next dose in 7 days",
        escalation: "",
        vitals: { bp: "118/76", pulse: 78, temp: 98.4, spo2: 98 },
        medicines: "Vitamin B12 injection",
        signed: true,
        role: "Home Visit Nurse",
        submittedBy: "Ayesha Raza",
        submittedAt: SEED_AT,
      },
    ],
  }),
];

export const PATIENT_ID = "patient-sara";
export const seedPatients: PatientAccount[] = [
  {
    id: "patient-sara",
    name: "Sara Khan",
    phone: "0300 1234567",
    city: "Islamabad",
    members: ["Sara Khan", "Ahmed Khan", "Zainab Khan", "Ali Khan"],
  },
  {
    id: "patient-zainab",
    name: "Zainab Ali",
    phone: "0301 7654321",
    city: "Islamabad",
    members: ["Zainab Ali"],
  },
  {
    id: "patient-hamza",
    name: "Hamza Siddiqui",
    phone: "0302 1112223",
    city: "Islamabad",
    members: ["Hamza Siddiqui"],
  },
  {
    id: "patient-nadia",
    name: "Nadia Hussain",
    phone: "0303 4445556",
    city: "Islamabad",
    members: ["Nadia Hussain"],
  },
  {
    id: "patient-ali",
    name: "Ali Raza",
    phone: "0304 7778889",
    city: "Islamabad",
    members: ["Ali Raza"],
  },
];

const rec = (member: string, patientId: string, r: Partial<HealthRecord>): HealthRecord => ({
  member,
  patientId,
  allergies: "",
  medications: "",
  conditions: "",
  careInstructions: "",
  labs: "",
  discharge: "",
  ...r,
});
export const seedRecords: HealthRecord[] = [
  rec("Ahmed Khan", "patient-sara", {
    healthId: "HGC-ISB-2026-10482",
    bloodGroup: "B+",
    relation: "Father",
    age: 64,
    emergencyContact: "Sara Khan · 0300 1234567",
    criticalAlert: "Penicillin allergy · Diabetic",
    allergies: "Penicillin",
    medications: "Metformin 500mg twice daily",
    conditions: "Type 2 diabetes; leg wound after surgery",
    careInstructions: "Clean with saline, non-adhesive dressing every 2 days",
    labs: "HbA1c 7.9% (Oct)",
    discharge: "Discharged from PIMS 2 Nov; review in 4 weeks",
  }),
  rec("Sara Khan", "patient-sara", {
    healthId: "HGC-ISB-2026-10481",
    bloodGroup: "O+",
    relation: "Self",
    age: 34,
    emergencyContact: "Imran Khan (husband) · 0301 2223334",
    allergies: "None known",
    medications: "Vitamin D weekly",
    conditions: "Mild anaemia",
  }),
  rec("Ali Khan", "patient-sara", {
    healthId: "HGC-ISB-2026-10484",
    bloodGroup: "B+",
    relation: "Son",
    age: 9,
    emergencyContact: "Sara Khan · 0300 1234567",
    criticalAlert: "Asthma",
    allergies: "Dust",
    medications: "Salbutamol inhaler as needed",
    conditions: "Asthma",
    labs: "Chest X-ray clear (Sep)",
  }),
  rec("Zainab Khan", "patient-sara", {
    healthId: "HGC-ISB-2026-10483",
    bloodGroup: "A+",
    relation: "Mother",
    age: 59,
    allergies: "None known",
    medications: "Amlodipine 5 mg once daily",
    conditions: "Hypertension",
    emergencyContact: "Sara Khan · 0300 1234567",
  }),
  rec("Zainab Ali", "patient-zainab", {
    allergies: "Sulfa drugs",
    medications: "B12 injection monthly",
    conditions: "B12 deficiency",
  }),
  rec("Nadia Hussain", "patient-nadia", {
    conditions: "Hypertension",
    medications: "Amlodipine 5mg",
  }),
  rec("Ali Raza", "patient-ali", {
    allergies: "None known",
    medications: "IV fluids as per hospital plan",
    conditions: "Dehydration after gastroenteritis",
  }),
];

const svc = (
  name: string,
  category: ServiceDef["category"],
  price: number,
  durationMin: number,
  active: boolean,
  about: string,
  scope?: string,
): ServiceDef => ({
  name,
  category,
  price,
  durationMin,
  active,
  about,
  ...(scope ? { scope } : {}),
});
export const seedServices: ServiceDef[] = [
  svc(
    "Wound dressing",
    "Home nursing",
    1500,
    60,
    true,
    "Sterile wound cleaning and dressing at home by a verified nurse.",
  ),
  svc("Injection", "Home nursing", 800, 30, true, "Prescribed injections given at home."),
  svc(
    "Vitals check",
    "Home nursing",
    1000,
    30,
    true,
    "Blood pressure, sugar, pulse, temperature and oxygen check.",
  ),
  svc(
    "IV drip",
    "Home nursing",
    1500,
    90,
    true,
    "Prescribed IV drip set up and monitored at home.",
  ),
  svc(
    "Doctor consultation",
    "Doctor consultation",
    2500,
    30,
    true,
    "Home visit by a verified General Physician.",
  ),
  svc(
    "Specialist consultation",
    "Doctor consultation",
    3000,
    30,
    true,
    "Home visit by a verified specialist doctor.",
  ),
  svc(
    "Dedicated nurse shift",
    "Home nursing",
    4000,
    720,
    true,
    "A dedicated nurse for an 8, 12 or 24-hour shift at home (price shown per 12 hours).",
  ),
  svc(
    "Supervised wound dressing",
    "Home nursing",
    900,
    60,
    true,
    "Simple wound dressing by a student nurse under supervision.",
    "Student Nurse (supervised): works only under a registered nurse's supervision.",
  ),
  svc(
    "Hospital Companion Nurse",
    "Hospital Companion Nurse",
    6000,
    480,
    true,
    "Bedside support during a hospital stay: daily-care help, comfort, mobility support, and passing concerns to the treating team.",
    "Works within hospital policy and the treating team's orders. Does not replace the hospital team or change prescribed treatment.",
  ),
  svc(
    "Hospital Navigator Nurse",
    "Hospital Navigator Nurse",
    4000,
    60,
    true,
    "Help after discharge: booking follow-ups, coordinating specialist visits, organising reports and prescriptions, explaining next steps already advised.",
    "Coordinates care only. No independent diagnosis or prescribing.",
  ),
  svc("Physiotherapy session", "Physiotherapy", 2800, 60, false, "Home physiotherapy session."),
  svc(
    "Lab sample at home",
    "Laboratory",
    500,
    30,
    true,
    "Sample collection at home for lab tests.",
  ),
  svc("Pharmacy delivery", "Pharmacy", 200, 30, true, "Medicine delivery from partner pharmacies."),
  svc(
    "Nutrition support",
    "Nutrition support",
    2000,
    45,
    false,
    "Diet plan and counselling with a nutritionist.",
  ),
];

export const seedThreads: Thread[] = [
  {
    id: "t-r6",
    subject: "Injection · Sara Khan",
    participants: ["patient-sara", "pro-ayesha"],
    names: { "patient-sara": "Sara Khan", "pro-ayesha": "Ayesha Raza" },
    requestId: "r6",
  },
  {
    id: "t-support-sara",
    subject: "Support",
    participants: ["patient-sara", "admin"],
    names: { "patient-sara": "Sara Khan", admin: "HOMIGO CARE Admin" },
  },
];
export const seedMessages: Message[] = [
  {
    id: "m1",
    threadId: "t-r6",
    from: "patient-sara",
    fromName: "Sara Khan",
    text: "Should I keep the injection site covered?",
    at: SEED_AT,
  },
  {
    id: "m2",
    threadId: "t-r6",
    from: "pro-ayesha",
    fromName: "Ayesha Raza",
    text: "Yes, keep it clean and dry for today. Contact your doctor if there is swelling.",
    at: SEED_AT,
  },
  {
    id: "m3",
    threadId: "t-support-sara",
    from: "admin",
    fromName: "HOMIGO CARE Admin",
    text: "Welcome to HOMIGO CARE. Message us here for any account or booking help.",
    at: SEED_AT,
  },
];
export const seedNotices: Notice[] = [
  {
    id: "n1",
    to: "all",
    title: "Welcome to HOMIGO CARE",
    body: "Because care begins at home. This is a prototype with demo data.",
    at: SEED_AT,
    from: "Admin",
  },
];
export const seedRatings: Rating[] = [
  {
    id: "rt1",
    requestId: "old-1",
    proId: "pro-ayesha",
    patientId: "patient-nadia",
    stars: 5,
    text: "Very gentle and on time.",
    at: SEED_AT,
  },
  {
    id: "rt2",
    requestId: "old-2",
    proId: "pro-hina",
    patientId: "patient-zainab",
    stars: 4,
    text: "Explained everything clearly.",
    at: SEED_AT,
  },
];
export const seedComplaints: Complaint[] = [
  {
    id: "cp1",
    fromId: "patient-hamza",
    fromName: "Hamza Siddiqui",
    about: "Booking",
    text: "My physiotherapy request has had no reply for 2 days.",
    at: SEED_AT,
    status: "open",
  },
];

export const seedAccessLog: AccessEntry[] = [
  {
    id: "ax-seed-1",
    at: SEED_AT,
    by: "Ayesha Raza",
    byRole: "Home Visit Nurse",
    member: "Sara Khan",
    fields: ["allergies", "medications"],
    purpose: "Injection · request r6 · code entered",
  },
  {
    id: "ax-seed-2",
    at: `${day(-10)}T11:20:00.000Z`,
    by: "Dr. Hina Qureshi",
    byRole: "General Physician",
    member: "Ahmed Khan",
    fields: ["allergies", "medications", "conditions", "labs"],
    purpose: "Doctor consultation · follow-up · code entered",
  },
];

/** Fictional demo partners. Real clinics and hospitals are added on the demo device by admin. */
const partnerDocs = (kind: "lab" | "pharmacy" | "equipment"): CredentialDoc[] =>
  (kind === "pharmacy"
    ? [
        { id: "drug", name: "Drug sale licence", issuer: "Provincial drug authority" },
        { id: "ntn", name: "NTN certificate", issuer: "FBR" },
      ]
    : kind === "lab"
      ? [
          {
            id: "hcc",
            name: "Registration with the healthcare regulator",
            issuer: "Healthcare commission",
          },
          { id: "ntn", name: "NTN certificate", issuer: "FBR" },
        ]
      : [
          { id: "business", name: "Business registration", issuer: "SECP / registrar" },
          { id: "ntn", name: "NTN certificate", issuer: "FBR" },
        ]
  ).map((d, i) => ({
    ...d,
    kind: "credential" as const,
    status: "verified" as const,
    verifiedBy: "HOMIGO CARE Admin",
    verifiedAt: SEED_AT,
    ...(i === 0
      ? {
          registerCheck: {
            source: "HEALTHCARE_COMMISSION" as const,
            number: "DEMO-LIC-77",
            result: "match" as const,
            checkedBy: "HOMIGO CARE Admin",
            checkedAt: SEED_AT,
            live: false,
          },
        }
      : {}),
  }));
export const seedFacilities: Facility[] = [
  {
    id: "fac-lab",
    kind: "lab",
    name: "CareLab Diagnostics (Demo partner)",
    area: "Blue Area, Islamabad",
    hours: "Daily 7:00–22:00",
    contact: "051 0000000 (demo)",
    about: "Fictional demo laboratory partner with home sample collection.",
    verification: "approved",
    docs: partnerDocs("lab"),
    services: ["CBC", "HbA1c", "Lipid profile", "Home sample collection"],
    doctorIds: [],
    demo: true,
    verifiedAt: SEED_AT,
    verifiedBy: "HOMIGO CARE Admin",
  },
  {
    id: "fac-pharmacy",
    kind: "pharmacy",
    name: "MediPlus Pharmacy (Demo partner)",
    area: "F-10 Markaz, Islamabad",
    hours: "Daily 9:00–23:00",
    contact: "051 0000001 (demo)",
    about: "Fictional demo pharmacy partner with home delivery.",
    verification: "approved",
    docs: partnerDocs("pharmacy"),
    services: ["Medicine delivery", "Prescription check by pharmacist"],
    doctorIds: [],
    demo: true,
    verifiedAt: SEED_AT,
    verifiedBy: "HOMIGO CARE Admin",
  },
  {
    id: "fac-equipment",
    kind: "equipment",
    name: "HomeEquip Rentals (Demo partner)",
    area: "Saddar, Rawalpindi",
    hours: "Mon–Sat 9:00–19:00",
    contact: "051 0000002 (demo)",
    about: "Fictional demo partner for medical equipment rental with delivery and collection.",
    verification: "approved",
    docs: partnerDocs("equipment"),
    services: ["Wheelchair", "Hospital bed", "Oxygen cylinder", "Nebulizer"],
    doctorIds: [],
    demo: true,
    verifiedAt: SEED_AT,
    verifiedBy: "HOMIGO CARE Admin",
  },
];

export const LAB_TESTS: LabTest[] = [
  {
    name: "CBC (complete blood count)",
    price: 900,
    homeCollection: true,
    about: "Checks blood cells, anaemia and infection.",
  },
  { name: "HbA1c", price: 1800, homeCollection: true, about: "Average blood sugar over 3 months." },
  {
    name: "Lipid profile",
    price: 2200,
    homeCollection: true,
    about: "Cholesterol and triglycerides.",
  },
  {
    name: "Liver function test",
    price: 1900,
    homeCollection: true,
    about: "Checks how the liver is working.",
  },
  { name: "Urine routine", price: 500, homeCollection: false, about: "Basic urine test." },
];
export const EQUIPMENT: EquipmentItem[] = [
  {
    name: "Wheelchair",
    perDay: 300,
    perWeek: 1800,
    perMonth: 6000,
    about: "Foldable standard wheelchair.",
  },
  {
    name: "Hospital bed",
    perDay: 800,
    perWeek: 5000,
    perMonth: 18000,
    about: "Manual adjustable bed with side rails.",
  },
  {
    name: "Oxygen cylinder",
    perDay: 1000,
    perWeek: 6000,
    perMonth: 20000,
    about: "With regulator and mask. Refill extra.",
  },
  {
    name: "Nebulizer",
    perDay: 250,
    perWeek: 1500,
    perMonth: 4500,
    about: "Compressor nebulizer with mask.",
  },
];

const med = (
  id: string,
  brand: string,
  generic: string,
  strength: string,
  form: Medicine["form"],
  usedFor: [string, string],
  howToTake: [string, string],
  prescriptionOnly: boolean,
  price: number,
  cautions?: [string, string],
): Medicine => ({
  id,
  brand,
  generic,
  strength,
  form,
  usedFor: { en: usedFor[0], ur: usedFor[1] },
  howToTake: { en: howToTake[0], ur: howToTake[1] },
  ...(cautions ? { cautions: { en: cautions[0], ur: cautions[1] } } : {}),
  prescriptionOnly,
  price,
});
export const seedMedicines: Medicine[] = [
  med(
    "med-panadol",
    "Panadol",
    "Paracetamol",
    "500 mg",
    "tablet",
    ["Fever and mild pain", "بخار اور ہلکا درد"],
    ["With or after food, with water", "کھانے کے ساتھ یا بعد میں، پانی کے ساتھ"],
    false,
    40,
    [
      "Do not take more than the dose on the pack. Avoid with other paracetamol medicines.",
      "پیک پر لکھی مقدار سے زیادہ نہ لیں۔ دوسری پیراسیٹامول والی دوا کے ساتھ نہ لیں۔",
    ],
  ),
  med(
    "med-glucophage",
    "Glucophage",
    "Metformin",
    "500 mg",
    "tablet",
    ["Type 2 diabetes (blood sugar control)", "شوگر (ذیابیطس) کنٹرول"],
    ["With or after meals", "کھانے کے ساتھ یا بعد میں"],
    true,
    180,
    [
      "May upset the stomach at first. Tell your doctor before any scan with dye.",
      "شروع میں معدہ خراب ہو سکتا ہے۔",
    ],
  ),
  med(
    "med-norvasc",
    "Norvasc",
    "Amlodipine",
    "5 mg",
    "tablet",
    ["High blood pressure", "ہائی بلڈ پریشر"],
    ["Once a day at the same time", "روزانہ ایک بار، ایک ہی وقت پر"],
    true,
    220,
    [
      "May cause ankle swelling. Do not stop suddenly.",
      "ٹخنوں میں سوجن ہو سکتی ہے۔ اچانک بند نہ کریں۔",
    ],
  ),
  med(
    "med-risek",
    "Risek",
    "Omeprazole",
    "20 mg",
    "capsule",
    ["Acidity and stomach ulcer", "تیزابیت اور معدے کا السر"],
    ["Before breakfast", "ناشتے سے پہلے"],
    false,
    260,
  ),
  med(
    "med-ventolin",
    "Ventolin",
    "Salbutamol",
    "100 mcg",
    "inhaler",
    ["Asthma and breathlessness", "دمہ اور سانس پھولنا"],
    ["When needed, as your doctor showed you", "ضرورت پڑنے پر، ڈاکٹر کے بتائے طریقے سے"],
    true,
    450,
  ),
  med(
    "med-augmentin",
    "Augmentin",
    "Amoxicillin + Clavulanic acid",
    "625 mg",
    "tablet",
    ["Bacterial infections", "بیکٹیریا کا انفیکشن"],
    ["With food, complete the full course", "کھانے کے ساتھ، پورا کورس مکمل کریں"],
    true,
    520,
    ["Not for people allergic to penicillin.", "پینسلین سے الرجی والے افراد کے لیے نہیں۔"],
  ),
];
