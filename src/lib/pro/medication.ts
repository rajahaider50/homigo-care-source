// Medicine library, reminders and dose logs (WP15). Pure functions only: the app never
// suggests or changes doses; schedules come from a prescription or the patient's own entry.
import { ProRuleError, RX_TIMES, type RxItem } from "./rules";
import { uid } from "./platform";

const fail = (m: string): never => {
  throw new ProRuleError(m);
};

export type MedForm = "tablet" | "capsule" | "syrup" | "injection" | "drops" | "inhaler" | "other";
export interface Medicine {
  id: string;
  brand: string;
  generic: string;
  strength: string;
  form: MedForm;
  usedFor: { en: string; ur: string };
  howToTake: { en: string; ur: string };
  cautions?: { en: string; ur: string } | undefined;
  prescriptionOnly: boolean;
  price: number;
  photoBlobId?: string | undefined;
}
export type WithFood = "with" | "before" | "after" | "any";
export interface Reminder {
  id: string;
  patientId: string;
  member: string;
  medicineId: string;
  dose: string;
  times: string[];
  withFood: WithFood;
  startDate: string;
  days: number;
  notes?: string | undefined;
  source: "manual" | "prescription" | "order";
  sourceRef?: string | undefined;
  active: boolean;
}
export type DoseStatus = "pending" | "taken" | "skipped" | "missed";
export interface DoseLog {
  id: string;
  reminderId: string;
  due: string;
  status: DoseStatus;
  at?: string | undefined;
  snoozedUntil?: string | undefined;
  notified?: boolean | undefined;
}

export const MISSED_AFTER_MIN = 60;
export const SNOOZE_MIN = 10;
export const PRESET_TIMES = { morning: "08:00", noon: "14:00", evening: "18:00", night: "22:00" };

/** Partial match on brand or generic name, case-insensitive. */
export function searchMedicines(list: Medicine[], q: string) {
  const s = q.trim().toLowerCase();
  if (!s) return list;
  return list.filter(
    (m) => m.brand.toLowerCase().includes(s) || m.generic.toLowerCase().includes(s),
  );
}

const addDays = (iso: string, n: number) => {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
/** Local date-time of each dose on a given day ("YYYY-MM-DD"), or none outside the course. */
export function dosesFor(r: Reminder, date: string): string[] {
  if (!r.active) return [];
  if (date < r.startDate || date > addDays(r.startDate, r.days - 1)) return [];
  return r.times.map((t) => new Date(`${date}T${t}:00`).toISOString());
}

export interface ReminderInput {
  patientId: string;
  member: string;
  medicineId: string;
  dose: string;
  times: string[];
  withFood: WithFood;
  startDate: string;
  days: number;
  notes?: string;
  source?: Reminder["source"];
  sourceRef?: string;
}
export function createReminder(i: ReminderInput): Reminder {
  if (!i.member.trim()) fail("Choose the family member.");
  if (!i.medicineId) fail("Choose a medicine.");
  if (!i.dose.trim()) fail("Enter the dose, for example 1 tablet.");
  if (!i.times.length) fail("Choose at least one time of day.");
  if (i.times.some((t) => !/^\d{2}:\d{2}$/.test(t))) fail("Times must look like 08:00.");
  if (!(i.days >= 1 && i.days <= 365)) fail("Number of days must be between 1 and 365.");
  return {
    id: uid("rem"),
    patientId: i.patientId,
    member: i.member,
    medicineId: i.medicineId,
    dose: i.dose.trim(),
    times: [...new Set(i.times)].sort(),
    withFood: i.withFood,
    startDate: i.startDate,
    days: i.days,
    ...(i.notes?.trim() ? { notes: i.notes.trim() } : {}),
    source: i.source ?? "manual",
    ...(i.sourceRef ? { sourceRef: i.sourceRef } : {}),
    active: true,
  };
}

const effective = (l: DoseLog) => l.snoozedUntil ?? l.due;

/**
 * Brings the logs up to date: creates today's doses that are missing and marks a pending dose
 * missed 60 minutes after it was due. Returns the logs and the doses that just became missed.
 */
export function syncDoses(reminders: Reminder[], logs: DoseLog[], now: Date) {
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const have = new Set(logs.map((l) => `${l.reminderId}|${l.due}`));
  const created: DoseLog[] = [];
  for (const r of reminders)
    for (const due of dosesFor(r, today))
      if (!have.has(`${r.id}|${due}`))
        created.push({ id: uid("dose"), reminderId: r.id, due, status: "pending" });
  const missed: DoseLog[] = [];
  const cutoff = now.getTime() - MISSED_AFTER_MIN * 60000;
  const next = [...logs, ...created].map((l) => {
    if (l.status === "pending" && Date.parse(effective(l)) <= cutoff) {
      const m = { ...l, status: "missed" as const };
      missed.push(m);
      return m;
    }
    return l;
  });
  return { logs: next, missed, changed: created.length > 0 || missed.length > 0 };
}

export const dueNow = (logs: DoseLog[], now: Date) =>
  logs.filter((l) => l.status === "pending" && Date.parse(effective(l)) <= now.getTime());

const setStatus = (logs: DoseLog[], id: string, status: DoseStatus, now: Date) => {
  const l = logs.find((x) => x.id === id) ?? fail("Dose not found.");
  if (l.status !== "pending") fail("This dose is already recorded.");
  return logs.map((x) => (x.id === id ? { ...x, status, at: now.toISOString() } : x));
};
export const markTaken = (logs: DoseLog[], id: string, now: Date) =>
  setStatus(logs, id, "taken", now);
export const markSkipped = (logs: DoseLog[], id: string, now: Date) =>
  setStatus(logs, id, "skipped", now);
export function snooze(logs: DoseLog[], id: string, now: Date) {
  const l = logs.find((x) => x.id === id) ?? fail("Dose not found.");
  if (l.status !== "pending") fail("This dose is already recorded.");
  const until = new Date(now.getTime() + SNOOZE_MIN * 60000).toISOString();
  return logs.map((x) => (x.id === id ? { ...x, snoozedUntil: until, notified: false } : x));
}

/** Share of recorded doses taken over the last N days (pending doses are not counted). */
export function adherence(logs: DoseLog[], days: number, now: Date) {
  const from = now.getTime() - days * 864e5;
  const done = logs.filter(
    (l) =>
      l.status !== "pending" && Date.parse(l.due) >= from && Date.parse(l.due) <= now.getTime(),
  );
  if (!done.length) return null;
  return done.filter((l) => l.status === "taken").length / done.length;
}

/** Turns a doctor's prescription into reminders. Unknown medicines are added to the library. */
export function fromPrescription(
  rx: RxItem[],
  o: { patientId: string; member: string; startDate: string; noteRef: string },
  library: Medicine[],
) {
  const added: Medicine[] = [];
  const reminders = rx.map((x) => {
    const name = x.medicine.trim().toLowerCase();
    let med =
      [...library, ...added].find(
        (m) => m.brand.toLowerCase() === name || m.generic.toLowerCase() === name,
      ) ?? searchMedicines([...library, ...added], name)[0];
    if (!med) {
      med = {
        id: uid("med"),
        brand: x.medicine.trim(),
        generic: x.medicine.trim(),
        strength: x.strength,
        form: "tablet",
        usedFor: { en: "As prescribed by your doctor", ur: "ڈاکٹر کے نسخے کے مطابق" },
        howToTake: { en: x.instructions || "As prescribed", ur: "نسخے کے مطابق" },
        prescriptionOnly: true,
        price: 0,
      };
      added.push(med);
    }
    return createReminder({
      patientId: o.patientId,
      member: o.member,
      medicineId: med.id,
      dose: x.dose,
      times: RX_TIMES[x.frequency],
      withFood: "any",
      startDate: o.startDate,
      days: x.days,
      ...(x.instructions ? { notes: x.instructions } : {}),
      source: "prescription",
      sourceRef: o.noteRef,
    });
  });
  return { reminders, added };
}
