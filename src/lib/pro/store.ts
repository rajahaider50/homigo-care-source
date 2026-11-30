// Prototype store shared by the Patient, Professional and Admin panels, saved on this device.
// Every panel reads and writes the same state, so admin updates and messages show up everywhere.
// All changes go through the pure rules in ./rules and ./platform so the checks can move to a server later.
import { useSyncExternalStore } from "react";
import { ProRuleError, type Professional, type ServiceRequest } from "./rules";
import type {
  AccessEntry,
  AdminAudit,
  Complaint,
  HealthRecord,
  Message,
  Notice,
  PatientAccount,
  Rating,
  ServiceDef,
  Thread,
  Facility,
  Order,
  Incident,
  LabResult,
} from "./platform";
import type { DoseLog, Medicine, Reminder } from "./medication";
import { syncDoses } from "./medication";
import { notice } from "./platform";
import { clearBlobs } from "./blobs";
import {
  seedComplaints,
  seedMessages,
  seedNotices,
  seedPatients,
  seedPros,
  seedRatings,
  seedRecords,
  seedRequests,
  seedServices,
  seedThreads,
  seedAccessLog,
  seedFacilities,
  seedMedicines,
  PATIENT_ID,
} from "./seed";

export interface ProState {
  currentProId: string;
  pros: Professional[];
  requests: ServiceRequest[];
  patients: PatientAccount[];
  records: HealthRecord[];
  services: ServiceDef[];
  threads: Thread[];
  messages: Message[];
  notices: Notice[];
  accessLog: AccessEntry[];
  ratings: Rating[];
  complaints: Complaint[];
  audit: AdminAudit[];
  facilities: Facility[];
  orders: Order[];
  incidents: Incident[];
  labResults: LabResult[];
  medicines: Medicine[];
  reminders: Reminder[];
  doseLogs: DoseLog[];
  /** Demo toggle: skip the 7-day wait after a failed test phase. */
  skipCooldown: boolean;
}
const KEY = "homigo-care-v3";
const seed: ProState = {
  currentProId: "pro-ayesha",
  pros: seedPros,
  requests: seedRequests,
  patients: seedPatients,
  records: seedRecords,
  services: seedServices,
  threads: seedThreads,
  messages: seedMessages,
  notices: seedNotices,
  accessLog: seedAccessLog,
  ratings: seedRatings,
  complaints: seedComplaints,
  audit: [],
  facilities: seedFacilities,
  orders: [],
  incidents: [],
  labResults: [],
  medicines: seedMedicines,
  reminders: [],
  doseLogs: [],
  skipCooldown: false,
};
let state: ProState | null = null;
const listeners = new Set<() => void>();

function get(): ProState {
  if (state) return state;
  try {
    const raw = localStorage.getItem(KEY);
    state = raw ? { ...seed, ...(JSON.parse(raw) as Partial<ProState>) } : seed;
  } catch {
    state = seed;
  }
  return state;
}
function set(next: ProState) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage full or blocked */
  }
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  // Other open tabs (e.g. admin in one tab, patient in another) stay in sync.
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      state = null;
      listeners.forEach((x) => x());
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
};

export function useProState() {
  const s = useSyncExternalStore(subscribe, get, () => seed);
  const pro = s.pros.find((p) => p.id === s.currentProId) ?? s.pros[0]!;
  return { ...s, pro };
}

/** Runs a rule; returns an error message instead of throwing so screens can show it. */
export function act(fn: (s: ProState, pro: Professional) => Partial<ProState>): string | null {
  const s = get();
  const pro = s.pros.find((p) => p.id === s.currentProId) ?? s.pros[0]!;
  try {
    set({ ...s, ...fn(s, pro) });
    return null;
  } catch (e) {
    if (e instanceof ProRuleError) return e.message;
    throw e;
  }
}
export const updatePro = (p: Professional): Partial<ProState> => ({
  pros: get().pros.map((x) => (x.id === p.id ? p : x)),
});
export const switchPro = (id: string) => set({ ...get(), currentProId: id });
/** Restores the seed state and erases every file stored on this device. */
export const resetDemo = async () => {
  await clearBlobs();
  set(seed);
};
export const getState = get;

/**
 * Called about once a minute while the app is open: creates today's doses and marks doses
 * missed 60 minutes after they were due, notifying the family account that manages the profile.
 */
export function tickReminders(now = new Date()) {
  const s = get();
  const r = syncDoses(s.reminders, s.doseLogs, now);
  if (!r.changed) return;
  const notices = r.missed.map((l) => {
    const rem = s.reminders.find((x) => x.id === l.reminderId);
    const m = s.medicines.find((x) => x.id === rem?.medicineId);
    return notice(
      rem?.patientId ?? PATIENT_ID,
      "Missed dose",
      `${rem?.member ?? ""} did not take ${m?.brand ?? "a medicine"} at ${new Date(l.due).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}.`,
      "Medicine reminders",
    );
  });
  set({ ...s, doseLogs: r.logs, notices: [...notices, ...s.notices] });
}
