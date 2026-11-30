# Homigo Care Prototype: Detailed Build Spec v2

For: NUST Pitch Bazaar 2.0, Thursday 3 December 2026, Prototype-Stage category.
Code base: `homigo-care-source-main` (TanStack Start + React + Tailwind; all state in `src/lib/pro/store.ts`; pure rules in `src/lib/pro/rules.ts` and `src/lib/pro/platform.ts`).
Product rules come from Master Developer Specification v3.0, except where section 2 says otherwise.

---

## 0. The one-sentence goal

Show judges that Homigo Care is credible in practice: a real nurse, doctor, clinic and hospital are verified step by step in front of them, and a visit cannot be closed until the care is documented in the patient's Health Passport.

Every item below is chosen to support that sentence. Anything that does not, is cut.

## 1. What already exists (we keep and reuse it)

| Already in the code                                                                                                         | Where                                                                   | How we use it                                                                       |
| --------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Visit cannot close without notes: "service delivered" moves a booking to `notes_required`, and only `submitNotes` closes it | `rules.ts` `markDelivered`, `submitNotes`, `closeRequest`               | This is the core demo moment. We keep it unchanged and make the notes richer (WP7). |
| Notes are versioned; corrections are new versions with a reason                                                             | `rules.ts` `amendNotes`                                                 | Shows "never silently edited".                                                      |
| Address and patient details revealed only after accept                                                                      | `pro.requests.$id.tsx`                                                  | Kept.                                                                               |
| Patient records limited by service; every view logged                                                                       | `platform.ts` `ACCESS_BY_SERVICE`, `viewPatientInfo`; `PassportPanel`   | Kept; WP8 adds the patient-controlled code on top.                                  |
| Staged verification, admin decision, audit log                                                                              | `rules.ts` `submitForReview`; `platform.ts` `adminDecide`, `auditEntry` | Upgraded in WP2, WP3, WP5.                                                          |
| Double-accept protection, time-clash check                                                                                  | `rules.ts` `acceptRequest`                                              | Kept.                                                                               |
| Rating moderation (hide, never delete), complaints                                                                          | `platform.ts`                                                           | Kept; flagged notes reuse complaints (WP7).                                         |
| UI kit and mobile shell                                                                                                     | `components/app/shell.tsx`, `components/ui/*`                           | All new screens use these. Same look.                                               |
| recharts and chart wrapper                                                                                                  | `package.json`, `components/ui/chart.tsx`                               | Vitals graphs (WP7).                                                                |

## 2. Decisions that change v3.0

| Topic                          | v3.0 / old documents                                                                            | Decision for the prototype                                                                                                                   | Why                                                                                                |
| ------------------------------ | ----------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| MCQ test                       | All professionals, 3 phases (70/75/80%)                                                         | Same 3 phases for nurses, student nurses AND doctors                                                                                         | Founder decision. Gives every clinician a visible knowledge check.                                 |
| Video interview                | Not in v3.0                                                                                     | New: nurses and student nurses record or upload a video of up to 2 minutes explaining a type of care to a patient. Not required for doctors. | Shows communication and bedside manner, which an MCQ cannot. A strong demo moment.                 |
| Student nurses                 | Founder diagram allowed fast-track approval while the verification letter was pending           | No go-live before every document is verified. Supervised services only. Always labelled "Student Nurse (supervised)".                        | A fast-track contradicts "credibility first". Judges will ask.                                     |
| Nurse types                    | Nurse "levels" (Student, Graduate, RN, Specialist, LHV) in the diagram vs service types in v3.0 | Use v3.0 service types as roles: Home Visit, Dedicated, Hospital Companion, Hospital Navigator; plus Student Nurse. Levels are not built.    | One consistent story. Matches the founder's "role-specific profile" request.                       |
| Doctor types                   | Diagram has 4 levels                                                                            | General Physician and Specialist only (v3.0)                                                                                                 | House Officer and Medical Officer have no rules or prices yet.                                     |
| Registering bodies             | v3.0 says PMC                                                                                   | Use PMDC for doctors and PNC for nurses; confirm against each person's actual certificate                                                    | The founder's own diagram uses PMDC; PMC was replaced. Do not state a wrong body on stage.         |
| Hospital Companion / Navigator | Care Support Worker diagram: non-clinical, Matric allowed, no PNC                               | Keep them as NURSE roles with PNC (v3.0)                                                                                                     | Their duties include tracking medication and speaking to doctors. Documents must match the duties. |
| Q&A community                  | Not in v3.0                                                                                     | Not built. Roadmap slide.                                                                                                                    | High effort, low credibility gain.                                                                 |
| Badges                         | v3.0 "Top Rated"; older doc "Excellence"                                                        | Certified (all phases passed), Excellence (every phase at least 85%), Elite (every phase at least 95%)                                       | These can be computed from test scores today. "Top Rated" needs ratings volume.                    |

## 3. Real-data rules (privacy and credibility)

1. Real data (names, photos, CNIC, registration numbers, document scans, interview videos, clinic details) is entered on the demo device through the app's own screens. It is stored only in that browser (localStorage and IndexedDB).
2. Nothing real is written into source files, `seed.ts`, the repository, screenshots posted online, or the deployed build. The Vercel site is public.
3. CNIC is displayed masked (`*****-*******-1`). The full number is never shown on a projected screen.
4. Written consent for each real person and facility is already held by the founder. Keep the messages.
5. A register check shown on stage is labelled "Demo" unless the presenter actually performs the lookup live on the public register.
6. The demo patient is fictional. No real person's health data.
7. Rehearsal and the real pitch use the same device and the same browser profile. Do not clear site data, and do not press Reset after entering real data.

## 4. Demo cast (who is real, who is fictional)

| Account                                          | Real or fictional                        | Created by                                                  |
| ------------------------------------------------ | ---------------------------------------- | ----------------------------------------------------------- |
| Nurse A (Home Visit / Dedicated)                 | Real, consented                          | Entered live on the device through the Get Verified screens |
| Student nurse                                    | Real, consented                          | Same                                                        |
| Doctor (GP)                                      | Real, consented                          | Same                                                        |
| Clinic                                           | Real, consented                          | Admin "Add facility" form                                   |
| Hospital                                         | Real, consented                          | Admin "Add facility" form                                   |
| Lab, pharmacy, equipment provider                | Fictional demo partners in seed data     | `seed.ts`                                                   |
| Patient and family                               | Fictional                                | `seed.ts`                                                   |
| Seed professionals (Ayesha, Fatima, Hina, Bilal) | Fictional; moved to Islamabad/Rawalpindi | `seed.ts`                                                   |

---

## 5. Work packages

Each package states: WHY, WHAT WE BUILD, SCREENS, DATA, RULES, FILES, DONE WHEN.

### WP0 Foundation

**Why.** Everything else needs somewhere to store files and a way to recover from a bad rehearsal.

**What we build.**

- Bump the storage key `homigo-care-v2` to `homigo-care-v3`, so old browser state is ignored.
- `resetDemo()` in the store restores the seed state. Wired to a "Reset demo data" link on the landing page and in Settings, behind a confirm dialog that says real data on this device will be erased.
- IndexedDB helper for files (documents, photos, interview videos), since localStorage cannot hold them. If IndexedDB is unavailable, keep files in memory for the session and show a small notice.
- New state arrays: `facilities`, `orders`, `incidents`.

**Data.**

```ts
// src/lib/pro/blobs.ts
export async function putBlob(id: string, file: Blob): Promise<void>;
export async function getBlobUrl(id: string): Promise<string | null>; // object URL
export async function deleteBlob(id: string): Promise<void>;
```

**Files.** `src/lib/pro/store.ts`, new `src/lib/pro/blobs.ts`, `src/routes/index.tsx`, `src/routes/settings.tsx`.

**Done when.** Reload keeps uploaded files; Reset returns the seed state and clears blobs.

---

### WP1 Splash screen and three onboarding screens

**Why.** The founder asked for it, and first impressions matter in a pitch hall. It also states the three promises: professional, verified, safe.

**What we build.** New route `/welcome`:

1. Splash: teal gradient, logo, "Because Care Begins at Home", loading dots, 2 seconds.
2. Onboarding 1, "Professional Home Care": "Book verified nurses and doctors to come to your home."
3. Onboarding 2, "Verified & Trusted Professionals": "Every nurse and doctor is document-checked and tested before joining."
4. Onboarding 3, "Your Safety is Our Priority": "Notes are mandatory, records are patient-controlled, and SOS is always one press away." Button: Get Started.

- Progress dots, Skip (top right), Next.
- First visit (flag in localStorage) redirects `/` to `/welcome`; afterwards `/` shows the panel chooser as today.

**Files.** New `src/routes/welcome.tsx`; `src/routes/index.tsx` (redirect); illustrations as inline SVG using the existing teal and orange tokens.

**Done when.** First load shows splash then three screens; Skip and Get Started both reach the panel chooser; the routing test still passes.

---

### WP2 Role-specific documents and profiles

**Why.** The founder wants "role specific profiles for each profession". Today every professional uploads the same four documents. Judges looking for credibility will check that a nurse's and a doctor's requirements differ and match real regulation.

**What we build.**

Roles:

```ts
type ProRole =
  | "Home Visit Nurse"
  | "Dedicated Nurse"
  | "Hospital Companion Nurse"
  | "Hospital Navigator Nurse"
  | "Student Nurse"
  | "General Physician"
  | "Specialist Doctor";
```

Document lists (`DOC_LISTS[role]`, from v3.0 section 2.3, plus the student list from the founder's diagram):

| Role                                      | Documents                                                                                                                                                                                                                             |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Home Visit, Dedicated, Hospital Companion | CNIC (both sides), PNC registration certificate, nursing degree or diploma, experience letter, character certificate, profile photo, hospital/clinic affiliation proof (with NOC if employed), specialization certificates (optional) |
| Hospital Navigator                        | Same, but a nursing or healthcare-administration degree and experience in hospital or navigation roles                                                                                                                                |
| Student Nurse                             | CNIC, student ID, university bonafide certificate, semester transcript (5th semester or above), verification letter from nursing superintendent or head nurse, profile photo                                                          |
| General Physician                         | CNIC, PMDC certificate, MBBS, experience letters, character certificate, photo, affiliation proof                                                                                                                                     |
| Specialist Doctor                         | GP list plus specialization degree (FCPS, MRCP, MS or equivalent)                                                                                                                                                                     |

Verification steps for the applicant: 1 Credentials, 2 Experience and affiliation, 3 Knowledge test, 4 Video interview (nurses and student nurses only), 5 Admin review.

Role-specific profile layouts (own profile and public profile):

- Home Visit Nurse: services, areas covered, typical visit length.
- Dedicated Nurse: shift lengths (8, 12, 24 hours), overnight availability.
- Hospital Companion: hospitals worked in, ward experience, shift availability.
- Hospital Navigator: hospitals known (PIMS, Polyclinic, Holy Family and similar), languages.
- Student Nurse: semester, institution, supervisor name, a "Supervised services only" notice.
- General Physician: consultation types, clinic affiliation.
- Specialist: specialization, degree, consultation types.

**Data.**

```ts
interface RegisterCheck {
  source: "PNC" | "PMDC" | "HEC" | "HEALTHCARE_COMMISSION";
  number: string; // stored, displayed masked in part
  result: "match" | "no_match";
  checkedBy: string;
  checkedAt: string;
  note?: string;
}
interface CredentialDoc {
  id: string;
  name: string;
  issuer: string;
  kind: "credential" | "employment";
  status: "missing" | "uploaded" | "checking" | "verified" | "rejected";
  fileName?: string;
  blobId?: string;
  uploadedAt?: string;
  expiresAt?: string;
  rejectReason?: string;
  verifiedBy?: string;
  verifiedAt?: string;
  registerCheck?: RegisterCheck;
}
interface Professional {
  // existing fields plus:
  photoBlobId?: string;
  registrationNo?: string;
  affiliation?: { name: string; department?: string };
  roleDetails?: Record<string, string>; // semester, supervisor, shift lengths, etc.
}
```

**Rules.** `createDocs(role)` returns the list for that role. `ROLE_SERVICES` maps each role to the services it may provide. Student Nurse maps only to supervised services (vitals check, supervised wound dressing). Companion and Navigator keep their own services.

**Files.** `rules.ts`, `platform.ts` (`ROLE_SERVICES`), `seed.ts`, `upload.tsx`, `pro.profile.tsx`, `labels.ts`.

**Done when.** Choosing each role at sign-up shows the correct document list; each role shows its own profile layout.

---

### WP3 Knowledge test: three phases for everyone

**Why.** v3.0 defines a 3-phase test; today the code has one 5-question quiz with a 60% pass mark. A real, staged test is a visible credibility mechanism and the founder wants MCQs for nurses, student nurses and doctors.

**What we build.**

| Phase                         | Content                                       | Questions | Pass mark |
| ----------------------------- | --------------------------------------------- | --------- | --------- |
| 1 Basic Knowledge             | Role fundamentals (nurse bank or doctor bank) | 8         | 70%       |
| 2 Practical Scenarios         | Realistic home-visit situations               | 8         | 75%       |
| 3 Ethics and Homigo Standards | Consent, privacy, scope, safety rules         | 8         | 80%       |

- Two question banks: `NURSE_BANK` (all nurse types and student nurses) and `DOCTOR_BANK`. Phase 3 is shared. Student nurses use the nurse bank; phase 2 scenarios for students emphasise working under supervision.
- Phase 2 unlocks after Phase 1; Phase 3 after Phase 2.
- 3 attempts per phase; after a failed attempt a 7-day cooling period is shown. A demo toggle in Settings skips the wait so the presenter can retry on stage.
- Questions are shuffled per attempt.
- Badge computed from the phase scores (section 2).
- Keep the existing wording that an MCQ score is not proof of clinical competence.
- Question content is drafted as a separate file (`question-banks.md`) for your clinical review before it is put in code. Wrong medical questions would damage credibility, so a nurse or doctor on your team should check them.

**Data.**

```ts
interface PhaseResult {
  phase: 1 | 2 | 3;
  attempts: { score: number; at: string }[]; // score 0..1
  passed: boolean;
  nextAttemptAt?: string;
}
interface Assessment {
  phases: PhaseResult[];
  badge?: "Certified" | "Excellence" | "Elite";
}
```

**Files.** `rules.ts` (`MCQ` replaced by banks, `submitAssessment`, `stepState`), `upload.tsx`, `seed.ts` (seed assessments for approved professionals), `src/test/pro-verification.test.ts` (update).

**Done when.** A phase cannot start before the previous one is passed; three failed attempts block the phase; badge appears on the profile after Phase 3.

---

### WP4 Video interview (nurses and student nurses)

**Why.** An MCQ shows knowledge, but patients are won by how a nurse explains care. This is a feature no one else in the hall will have, and it uses the founder's own idea.

**What we build.** Step 4 in Get Verified for every nurse role and for student nurses:

- Prompt on screen: "In up to 2 minutes, explain to a patient how you would carry out [care type]." The care type is chosen from their services (for example injection, wound dressing, vitals check).
- Two ways to submit: record in the browser, or upload a video file.
- Duration is read from the video; anything over 120 seconds is rejected with a clear message. Under 20 seconds is also rejected ("too short to review").
- Preview and re-record before submitting; the saved video is stored in IndexedDB.
- Admin plays the video and scores a rubric (WP5).

**Data.**

```ts
interface Interview {
  prompt: string;
  careType: string;
  blobId: string;
  durationSec: number;
  submittedAt: string;
  review?: {
    clarity: 1 | 2 | 3 | 4 | 5;
    accuracy: 1 | 2 | 3 | 4 | 5;
    empathy: 1 | 2 | 3 | 4 | 5;
    professionalism: 1 | 2 | 3 | 4 | 5;
    note: string;
    by: string;
    at: string;
  };
}
```

**Rules.** `submitForReview` requires an interview for nurse roles and Student Nurse. Doctors skip this step.

**Risks.** Recording needs camera permission and HTTPS (Vercel provides it). On iPhone Safari recording support is limited, so the upload path (with the phone's camera app) is the fallback and must work.

**Files.** `rules.ts`, `upload.tsx`, `blobs.ts`, `admin.verify.tsx`.

**Done when.** A 2-minute upload is accepted, a 3-minute one is rejected, the video replays in the admin screen after a reload.

---

### WP5 Admin verification upgrade

**Why.** This is where credibility becomes visible. Today an admin approves the whole application with one button and every document is silently marked verified. The demo needs to show each document being checked.

**What we build** (`admin.verify.tsx`):

- Queue ordered by waiting time, with colour bands: green under 24 hours, amber 24 to 72 hours, red over 72 hours (the v3.0 bands).
- Applicant screen with five panels:
  1. Documents: each document opens a preview (image or PDF from IndexedDB); buttons Approve and Reject (reason required); expiry date field; status chip.
  2. Register check: form with source (PNC or PMDC), registration number, match or no match, and a "Demo" label unless the presenter says it was a live lookup. Saved against the document with name and time.
  3. Experience and affiliation: employment entries and the affiliation proof.
  4. Assessment: per-phase scores, attempts, badge.
  5. Interview: video player plus the four-part rubric and a note.
- Approve is disabled, with the reason shown, until: every document is verified, the register check is recorded, the three phases are passed, and (nurses and student nurses) the interview is scored.
- "Request more" and "Reject" keep their required note.
- Every action (document approved or rejected, register check saved, interview scored, decision) writes an audit entry visible in `/admin/audit`.

**Rules.** New `reviewDoc(p, docId, decision, reason, admin, registerCheck?)`. `adminDecide` no longer marks every document verified: it checks that they already are. A Student Nurse with any unverified document cannot be approved.

**Files.** `platform.ts`, `rules.ts`, `admin.verify.tsx`, `admin.audit.tsx`, tests in `src/test/pro-verification.test.ts` and `platform.test.ts`.

**Done when.** Approval is impossible with one document unverified; the audit log shows each step with admin name and time.

---

### WP6 Credibility card and public professional profile

**Why.** The patient is the one who needs to see the credibility. Today booking shows only a "Verified" badge and stars. This package turns the admin's work into something the patient can read.

**What we build.** A `CredentialCard` component and a public profile route `/professional/$id`:

- Photo, name, role label (Student Nurse shows "supervised").
- Badges (Certified, Excellence, Elite).
- "Verified by Homigo Care on [date]".
- List of verified items with dates: identity, council registration, degree, experience, affiliation, interview reviewed.
- Register check line: "Checked against the PNC register on [date]" with "Demo" tag where applicable.
- Current hospital or clinic.
- Completed visits count, average rating (existing ratings, hidden ones excluded).
- Services and prices inside the v3.0 ranges.
- "Book" button.

Used in `book.tsx` (replaces the plain badge), `services.tsx`, and booking screens (tap a professional's name to open the profile).

**Files.** New `components/app/credential-card.tsx`, new `routes/professional.$id.tsx`, `book.tsx`, `services.tsx`, `bookings.tsx`.

**Done when.** After the admin approves a nurse, her card appears on the patient side with every verified item and date.

---

### WP7 Service notes and the Health Passport

**Why.** This is the founder's headline feature. The close-lock works in the code, but the Health Passport screen is a hardcoded timeline, so the note a nurse writes never reaches the patient. The patient currently sees only "notes pending".

**What we build.**

Notes (templates by role):

- Nurse note: service delivered, observations, procedures, patient response, follow-up, escalation (existing), plus vitals (BP, temperature, sugar, oxygen, pulse), medicines administered, supplies used, and a "signed" confirmation.
- Doctor note: chief complaint, examination findings, diagnosis, prescription, tests ordered, follow-up date, signed.

Validation:

- Always required: service delivered, observations (existing), and the signature confirmation.
- Vitals required for Vitals check, Injection and IV drip.
- Doctor: diagnosis and prescription required for a doctor consultation.
- The close-lock is unchanged: no note, no completion.

Health Passport (`/file`), rebuilt from real data with tabs:

| Tab        | Content                                                                                                               |
| ---------- | --------------------------------------------------------------------------------------------------------------------- |
| Overview   | Health ID, blood group, allergies, conditions, current medications, critical alert, emergency contact                 |
| Visits     | Every submitted note for the selected family member: professional, role, date, version, "Amended" marker, flag button |
| Documents  | Prescriptions and lab reports (from WP10)                                                                             |
| Vitals     | Graphs from note vitals (blood pressure, sugar, temperature)                                                          |
| Access Log | Who viewed which fields, when, for which booking                                                                      |

- "Flag this note" creates a complaint (`fileComplaint`) and an audit entry. The note is never edited silently.
- Remove the hardcoded timeline and the `passportName` workaround.

**Data.**

```ts
interface Vitals {
  bp?: string;
  temp?: number;
  sugar?: number;
  spo2?: number;
  pulse?: number;
}
interface ServiceNote /* existing fields */ {
  vitals?: Vitals;
  medicines?: string;
  supplies?: string;
  signed: boolean;
  doctor?: {
    complaint: string;
    findings: string;
    diagnosis: string;
    prescription: string;
    testsOrdered?: string;
    followUpDate?: string;
  };
  flags?: { by: string; at: string; reason: string }[];
}
```

**Files.** `rules.ts` (`ServiceNoteFields`, `validateNote`, `submitNotes`, `amendNotes`), `pro.requests.$id.tsx`, `file.tsx`, `panels.tsx`, `bookings.tsx`, `seed.ts`, tests (`pro-requests.test.ts`).

**Done when.** A nurse completes a visit with vitals; the patient opens the Passport and sees the note, the new point on the vitals graph and the flag button.

---

### WP8 Per-booking access code

**Why.** The patient should be in control of who sees their records. Today access is automatic once a booking is accepted. The existing `/consent` screen is a static mock whose PIN accepts any four digits, which a curious judge will test.

**What we build.**

- When a booking is accepted, the system creates a 6-digit code for that booking.
- The patient opens the booking and taps "Reveal code" (confirm step first). The patient also chooses an access level: Basic (allergies and medications) or Full (the fields allowed for that service).
- The professional must enter the code to open patient information. Three wrong attempts lock access for that booking.
- The code stops working when the booking is completed or cancelled.
- Every view still writes to the access log. Seed two sample entries so the log is not empty.
- `/consent` is removed or redirected to the booking screen.

**Data.** `ServiceRequest` gains `accessCode`, `accessLevel: "basic" | "full"`, `accessAttempts: number`, `accessLocked?: boolean`.

**Files.** `rules.ts`, `platform.ts` (`viewPatientInfo`), `bookings.tsx`, `pro.requests.$id.tsx`, `consent.tsx` (remove), `seed.ts`.

**Done when.** The nurse cannot view records with a wrong or expired code; the patient sees the access in the log.

---

### WP9 Facilities: clinic and hospital

**Why.** The founder wants real clinics and hospitals shown, with their services and doctors, to prove the platform handles institutions. v3.0 treats them only as B2B clients, so the prototype adds a simple "facility" concept.

**What we build.**

Admin:

- `/admin/facilities`: add or edit a facility by form (name, kind, area, hours, contact, about, services, linked doctors). Real data is entered here on the demo device.
- Document review for facilities reuses the WP5 component: registration with the healthcare regulator, NTN, business registration, medical director's registration for hospitals.
- Register check form per facility document, with the same audit trail.

Patient:

- `/facilities` list and `/facilities/$id` profile: verified items with dates, services offered, doctors working there (link to their profile), opening hours.
- Facility doctors link to the professional profiles from WP6.

Optional if time allows: a simple facility view for the demo clinic and hospital (services list and incoming requests).

**Data.**

```ts
interface Facility {
  id: string;
  kind: "clinic" | "hospital" | "lab" | "pharmacy" | "equipment";
  name: string;
  area: string;
  hours: string;
  contact: string;
  about: string;
  verification: VerificationStatus;
  docs: CredentialDoc[];
  services: string[];
  doctorIds: string[];
}
```

**Files.** `rules.ts` or new `facility.ts`, `store.ts`, new routes `admin.facilities.tsx`, `facilities.tsx`, `facilities.$id.tsx`, `seed.ts`.

**Done when.** A real clinic entered on the device appears on the patient side with its verified items, services and linked doctor.

---

### WP10 Labs, pharmacy and equipment (patient side)

**Why.** The patient needs to see the whole care loop: nurse visit, lab test, medicine, equipment. Without these, the app looks like a nurse-booking tool only.

**What we build.** One simple flow each, kept to browse, cart, order, status:

| Service   | Catalogue                                                                                                                                        | Special rules                                                                                                                |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| Labs      | Tests with prices (e.g. CBC, HbA1c, lipid profile), home collection yes or no                                                                    | Result appears in the Passport Documents tab and can be shared with a doctor                                                 |
| Pharmacy  | Medicines with prices                                                                                                                            | Prescription-only items need an uploaded prescription or one from a Homigo doctor note; otherwise the order cannot be placed |
| Equipment | Rental items with per day, week and month rates from v3.0 (wheelchair PKR 300 per day, hospital bed PKR 800 per day, oxygen cylinder, nebulizer) | Delivery and collection status                                                                                               |

Order status steps: placed, confirmed, on the way or collected, delivered or done. Status buttons for the demo sit on the admin or facility view so the presenter can move an order forward. Patient receives a notification at each step.

**Data.**

```ts
interface Order {
  id: string;
  kind: "lab" | "pharmacy" | "equipment";
  patientId: string;
  member: string;
  facilityId: string;
  items: { name: string; qty: number; price: number }[];
  rentalDays?: number;
  prescriptionRef?: string;
  status: "placed" | "confirmed" | "in_transit" | "delivered" | "cancelled";
  history: AuditEntry[];
}
```

**Files.** New routes `labs.tsx`, `pharmacy.tsx`, `equipment.tsx`, `orders.tsx`; `platform.ts` (order rules); `seed.ts` (fictional partner catalogues); home screen tiles in `patient.tsx`.

**Done when.** A patient can place one order of each type, the pharmacy blocks a prescription item without a prescription, and a lab result appears in the Passport.

---

### WP11 Patient and doctor demo profiles

**Why.** The founder wants to show how a patient profile, a doctor profile and a nurse profile look.

**What we build.**

- Patient profile (`profile.tsx`): Health ID (`HGC-ISB-2026-xxxxx`), blood group, allergies, chronic conditions, current medications, emergency contact, critical-alert tag, family members with their own passports.
- Doctor: public profile via WP6, own profile, and the doctor note template in WP7.
- Nurse: role-specific profile from WP2.
- The demo patient is fictional and has realistic allergies and conditions.

**Files.** `profile.tsx`, `patient.tsx`, `pro.profile.tsx`, `seed.ts`.

---

### WP12 Data, labels and safety clean-up

**Why.** Small errors destroy credibility in front of local judges: seed data is in Lahore while the market is Islamabad and Rawalpindi; prices fall outside the v3.0 ranges; the council is named wrongly; dead buttons make the app feel fake.

**What we build.**

- `seed.ts`: move to Islamabad and Rawalpindi (areas such as F-10, G-11, Saddar, Bahria Town; hospitals such as PIMS, Polyclinic, Holy Family, Shifa).
- Prices inside the v3.0 ranges. For example home visit PKR 800 to 1,500 and GP home visit PKR 1,500 to 3,000.
- "PNMC" becomes "PNC"; doctors use "PMDC".
- `visit.tsx` is driven by the active accepted booking instead of hardcoded Ahmed and Ayesha.
- SOS creates an `incident` shown as a red banner on `admin.index.tsx` with an audit entry. The wording makes clear it is a prototype and does not call real emergency services.
- Landing page: separate Doctor and Nurse entry points; fix the raw `meta-description` text shown on the page.
- Every simulated element carries a "Demo" label.

**Files.** `seed.ts`, `visit.tsx`, `admin.index.tsx`, `index.tsx`, `who.tsx`, `lib/meta.ts`.

---

### WP13 Questions and answers community: not built

**Why not.** It needs moderation rules, medical-advice safeguards and new data. It does not prove credibility as strongly as verification does.

**What we do instead.** One roadmap slide: verified professionals answer questions and carry their badge; admin moderates; "not medical advice" notice.

---

## 6. Schedule

| When          | Packages                      | Checkpoint                                                                                                           |
| ------------- | ----------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Mon night     | WP0, WP1, WP2                 | Splash and onboarding work; role-specific document lists work                                                        |
| Tue           | WP3, WP4, WP5, WP6, start WP7 | A nurse can go through documents, 3 test phases and interview; admin approves per document; credibility card appears |
| Wed morning   | WP7, WP8                      | Notes with vitals reach the Passport; access code works                                                              |
| Wed afternoon | WP9, WP10, WP11, WP12         | Facilities, orders, clean-up. Freeze at 6 pm. Enter real data and rehearse on the demo device.                       |
| Thu           | Pitch                         | Arrive early; charge the device; test the connection; keep a screen recording as backup                              |

If time runs short, cut in this order: facility view for demo accounts, equipment ordering, access-level choice, family editing, then pharmacy ordering.

## 7. Acceptance checks (run before the freeze)

1. A nurse cannot submit for review without every role-specific document, all three passed test phases and the interview.
2. A student nurse cannot be approved while any document is unverified.
3. Admin cannot approve until every document is individually verified and the register check is recorded.
4. A video longer than 120 seconds is rejected.
5. "Service delivered" leaves the booking open; submitting notes with vitals completes it; the note shows in the patient's Passport with a flag button.
6. A wrong access code three times locks records for that booking; a completed booking's code no longer works.
7. Reset demo data returns the app to the seed state.
8. No real CNIC, photo, registration number or document is in any source file or in the published build.
9. `bun run build`, `bun run test` and `bun run lint` pass on the final code.
10. The full demo script runs from a cold start in under 3 minutes without an error.

## 8. Risks

| Risk                                                                | Plan                                                                                                                                                  |
| ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| The code cannot be built or tested in this environment (no network) | Changes are made carefully and reviewed by reading; the Vercel preview build and `bun run test` are the real check. Deploy to a preview branch first. |
| Too much for three days                                             | Cut order in section 6. WP0 to WP8 are the core.                                                                                                      |
| Browser storage cleared by accident                                 | Do not clear site data; keep a short screen recording of the full demo as a backup.                                                                   |
| Phone browsers limit video recording                                | Upload path must work with the phone camera app.                                                                                                      |
| Wrong medical content in question banks                             | Clinician review of `question-banks.md` before it goes into code.                                                                                     |
| A judge asks "is this verification real?"                           | Say plainly what is real (real documents, real person, real register number) and what is simulated (labelled "Demo").                                 |

## 9. Demo script (about 3 minutes)

1. Onboarding screens, then choose Admin.
2. Open the real nurse's application: documents one by one, register check, test scores, interview video, approve.
3. Patient side: credibility card, book, nurse accepts, patient reveals the access code.
4. Nurse enters the code, views patient information (logged), taps "Service delivered", tries to close, then submits notes with vitals.
5. Patient opens the Health Passport: note, vitals graph, access log.
6. Show the real clinic and hospital profiles, then one lab, pharmacy and equipment order.
7. One roadmap slide: Q&A community, payments, Urdu, live tracking.
