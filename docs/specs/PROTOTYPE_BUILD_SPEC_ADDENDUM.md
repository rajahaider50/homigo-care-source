# Build Spec Addendum: Urdu, Read-Aloud and Medicine Reminders

Adds two work packages to `PROTOTYPE_BUILD_SPEC_v2.md`: WP14 (Urdu and read-aloud) and WP15 (pharmacy medicine box and reminder system). Section 2 decisions and section 3 real-data rules of v2 still apply.

---

## WP14 Urdu language and read-aloud speaker button

**Why.** v3.0 requires Urdu (right-to-left) from the start, and the founder's original problem is patients who cannot read English well or at all. A speaker button that explains each screen in Urdu shows this is built for real Pakistani families, not just English-speaking users.

### 14.1 Language switch

- A language toggle (English / اردو) on the welcome screen, in the app header menu and in Settings. Choice is remembered on the device.
- Switching to Urdu sets `dir="rtl"` and `lang="ur"` on the page.
- Urdu font: Noto Nastaliq Urdu for headings and short labels, Noto Sans Arabic for dense text and numbers (Nastaliq needs extra line height). Loaded from Google Fonts with a system fallback.
- New `src/lib/i18n.ts`: a `t(key)` function with two dictionaries (`en`, `ur`) and a `useLang()` hook. Missing Urdu strings fall back to English, so nothing shows blank.
- Layout fixes for right-to-left: replace left/right spacing classes (for example `ml-auto`, `left-[23px]`) with logical ones (`ms-auto`, `start-[23px]`) in `shell.tsx`, `file.tsx` and other shared components; mirror back arrows.

### 14.2 Scope of translation (3-day reality)

| Translate to Urdu                                                                                                                                                          | Stay English                                                     |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Welcome and onboarding; patient home; services; booking; bookings; Health Passport; profile; credential card; labs; pharmacy; medicine reminders; equipment; notifications | Nurse, doctor and admin screens; clinical note fields; audit log |

- Medical terms use common Urdu usage with the English term in brackets where patients know it (for example "بلڈ پریشر (BP)").
- A native Urdu speaker reviews all Urdu text before the freeze.

### 14.3 Speaker button

- One speaker icon in the shared screen header (`AppHeader` in `shell.tsx`), so it appears on every screen without per-screen work. It reads the current language.
- Each screen has a `helpKey` (derived from the route). Descriptions live in `src/lib/help-text.ts` as `{ en, ur }` per key (about 35 to 45 words each, around 20 seconds spoken).
- Playback order:
  1. If an audio clip exists for `helpKey` and the language (`public/audio/ur/<key>.mp3`, `public/audio/en/<key>.mp3`), play it.
  2. Otherwise use the browser voice (`speechSynthesis`) with `lang = "ur-PK"` or `"en-US"` if a matching voice is installed.
  3. If neither works, show the description as text in a bottom sheet with a note "Audio not available on this device".
- Controls: tap to play, tap again to stop; the icon shows a playing state. Only one clip plays at a time; leaving the screen stops playback.
- Audio files are recorded by a native Urdu speaker from `urdu-audio-scripts.md` (13 clips). Format: mp3, mono, under 300 KB each, normalised volume.
- Do not use autoplay; audio plays only after a tap (browsers block autoplay and it is also better for patients).

**Files.** New `src/lib/i18n.ts`, `src/lib/help-text.ts`, `src/components/app/speaker-button.tsx`, `public/audio/{ur,en}/*.mp3`; edits to `shell.tsx`, `__root.tsx` (dir and lang), `styles.css` (fonts), and each patient-side route for `t()` strings.

**Done when.** Toggling to Urdu flips the layout and translates all patient screens; the speaker plays the recorded clip on each screen; on a device with no Urdu voice and no clip the text fallback appears.

---

## WP15 Pharmacy: medicine box and medication reminders

**Why.** The founder identified this as a core feature. Patients, especially elderly and low-literacy patients, recognise a medicine by its box, not its name. Seeing the real box and being reminded to take it on time closes the care loop (nurse visit, doctor prescription, pharmacy order, taking the medicine) and shows impact beyond booking.

### 15.1 Medicine library and search by name

- Search by medicine name (brand or generic), with partial matching. Results show a card per medicine: photo of the real box, brand name, generic name, strength, form (tablet, syrup, injection), what it is used for (English and Urdu), and whether a prescription is required.
- Medicine detail page: large box photo, how to take (with food, before food, at bedtime), common cautions in plain words, and a clear line: "Follow your doctor's prescription. This app does not change your dose."
- The speaker button reads the medicine description in Urdu or English.
- Box photos: the founder supplies photos of real medicine boxes. They are added on the demo device through an "Add medicine" form in the admin or pharmacy view (name, strength, photo upload, description), so photos stay on the device and out of the public repository. A default placeholder image (`src/assets/medicine-box.jpg`) is used where no photo is added.

### 15.2 Reminders

- "Add reminder" from a medicine, from a pharmacy order that was delivered, or automatically from a doctor's prescription (below).
- Reminder fields: family member, medicine, dose (for example 1 tablet), times per day (preset morning / noon / evening / night, or exact times), with or without food, start date, number of days, and notes.
- "Today" screen (`/reminders`): doses due now and later today, each with the box photo, name, dose, time and big buttons Taken, Snooze 10 minutes, Skip. Past doses show taken, skipped or missed. A dose becomes "missed" 60 minutes after its time.
- Adherence summary: percentage of doses taken in the last 7 days.
- If a dose is missed, a notification goes to the family member account that manages this profile (existing notice system).
- Reminder alerts: an in-app banner and, if the browser permits and the app is open, a browser notification with sound. A "Demo: trigger a reminder now" button lets the presenter show the alert on stage.

### 15.3 Doctor prescription creates the schedule

- The doctor note template (WP7) gets a structured prescription list: medicine, strength, dose, frequency, number of days, instructions.
- After the doctor submits the note, the patient receives a prompt "Add these reminders?" and one tap creates the schedule from the prescription. This is the main demo link: doctor writes, pharmacy delivers, the patient's reminder shows the real box.
- The patient can only turn a prescription into reminders; the app never suggests or changes doses by itself.

### 15.4 Pharmacy order link

- In WP10, a delivered pharmacy order offers "Set reminders for these medicines".
- Prescription-only medicines still require an uploaded prescription or a prescription from a Homigo doctor note (WP10 rule).

### 15.5 Health Passport link

- The Passport Overview "Current medications" is built from active reminders, with the box photo thumbnail.

### 15.6 Data

```ts
interface Medicine {
  id: string;
  brand: string;
  generic: string;
  strength: string;
  form: "tablet" | "capsule" | "syrup" | "injection" | "drops" | "inhaler" | "other";
  usedFor: { en: string; ur: string };
  howToTake: { en: string; ur: string };
  prescriptionOnly: boolean;
  photoBlobId?: string;
}
interface Reminder {
  id: string;
  patientId: string;
  member: string;
  medicineId: string;
  dose: string;
  times: string[]; // "08:00", "20:00"
  withFood: "with" | "before" | "after" | "any";
  startDate: string;
  days: number;
  notes?: string;
  source: "manual" | "prescription" | "order";
  sourceRef?: string; // note id or order id
  active: boolean;
}
interface DoseLog {
  id: string;
  reminderId: string;
  due: string; // ISO date-time
  status: "pending" | "taken" | "skipped" | "missed";
  at?: string;
}
```

Pure functions in `src/lib/pro/medication.ts`: `dosesFor(reminder, date)`, `dueNow(logs, now)`, `markTaken`, `snooze`, `adherence(logs, days)`, `fromPrescription(note)`.

### 15.7 Files

New `src/lib/pro/medication.ts`, routes `medicines.tsx`, `medicines.$id.tsx`, `reminders.tsx`; `store.ts` (new arrays and a once-a-minute timer that checks due doses while the app is open); `seed.ts` (a handful of fictional medicines such as paracetamol 500 mg, metformin 500 mg, amlodipine 5 mg, omeprazole 20 mg, with default box image); `pharmacy.tsx` (WP10) and `file.tsx` (WP7) links; `rules.ts` (doctor note prescription list); tests in a new `src/test/medication.test.ts`.

### 15.8 Done when

1. Searching "Panadol", "paracetamol" or part of a name finds the medicine and shows its box photo.
2. A doctor note with a prescription creates reminders in one tap.
3. The Today screen shows due doses with the box photo; Taken, Snooze and Skip work; a dose unattended for 60 minutes becomes Missed and notifies the family account.
4. The adherence percentage updates after doses are marked.
5. Reminders survive a reload; Reset demo data clears them.

---

## Revised schedule (adds WP14 and WP15)

| When          | Packages                                                                                                |
| ------------- | ------------------------------------------------------------------------------------------------------- |
| Mon night     | WP0, WP1 (onboarding), WP14.1 and 14.3 infrastructure (language switch, speaker button, help text), WP2 |
| Tue           | WP3, WP4, WP5, WP6, start WP7                                                                           |
| Wed morning   | WP7 (including prescription list), WP8, WP15                                                            |
| Wed afternoon | WP9, WP10, WP11, WP12, WP14.2 Urdu strings, drop in audio clips. Freeze at 6 pm. Rehearse.              |
| Thu           | Pitch                                                                                                   |

Cut order if time runs short (earliest first): facility demo views, equipment ordering, access-level choice, family editing, Urdu for labs and equipment screens, pharmacy ordering UI (keep the medicine library and reminders, since those are the founder's priority).

## Risks (short form to read out)

1. Reminders ring only while the app is open in this prototype; real background alerts need a server and push notifications.
2. The app does not give medical advice, calculate doses or check drug interactions. Schedules come only from a doctor's prescription or the patient's own entry.
3. A wrong schedule could cause a missed or doubled dose, so the patient confirms every reminder and the screen says to follow the doctor's prescription.
4. Medicine box photos are our own photos, shown for identification, not endorsement.
5. The Urdu voice depends on the device, so recorded clips are the main plan and the browser voice is only the backup.
6. Urdu translations and medical terms need review by a native speaker before the pitch.
7. Real people's data is stored only on the demo device, with their consent, and never in the public code.
8. Anything simulated, such as the register check, is labelled "Demo" on screen.
9. This is a three-day prototype: one device, no real accounts, no real payments.
10. The code could not be built in the editing environment, so it must pass a preview build and tests before the demo.
