// Patient + Admin + shared (messages, notices, privacy) rules. Pure functions; throw ProRuleError.
import {
  ProRuleError,
  DEFAULT_AVAILABILITY,
  canProvide,
  overlaps,
  toMin,
  type Professional,
  type ServiceRequest,
  approvalBlockers,
  type CredentialDoc,
  type ProRole,
  type VerificationStatus,
  type AuditEntry,
} from "./rules";

const fail = (m: string): never => {
  throw new ProRuleError(m);
};
const now = () => new Date().toISOString();
export const uid = (p: string) =>
  `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/* ---------- Service catalog ---------- */
export type Category =
  | "Home nursing"
  | "Doctor consultation"
  | "Hospital Companion Nurse"
  | "Hospital Navigator Nurse"
  | "Physiotherapy"
  | "Laboratory"
  | "Pharmacy"
  | "Nutrition support";
export interface ServiceDef {
  name: string;
  category: Category;
  price: number;
  durationMin: number;
  active: boolean;
  about: string;
  scope?: string;
}

/* ---------- Patients & Digital Health Passport ---------- */
export interface PatientAccount {
  id: string;
  name: string;
  phone: string;
  city: string;
  members: string[];
  restricted?: boolean | undefined;
}
export type RecordField =
  "allergies" | "medications" | "conditions" | "careInstructions" | "labs" | "discharge";
export const FIELD_LABEL: Record<RecordField, string> = {
  allergies: "Allergies & alerts",
  medications: "Current medications",
  conditions: "Medical history",
  careInstructions: "Care instructions",
  labs: "Lab reports",
  discharge: "Discharge summary & follow-up",
};
export interface HealthRecord extends Record<RecordField, string> {
  member: string;
  patientId: string;
  healthId?: string | undefined;
  bloodGroup?: string | undefined;
  relation?: string | undefined;
  age?: number | undefined;
  emergencyContact?: string | undefined;
  criticalAlert?: string | undefined;
}
export interface AccessEntry {
  id: string;
  at: string;
  by: string;
  byRole: string;
  member: string;
  fields: RecordField[];
  purpose: string;
}

/** Minimum-necessary access: which parts of the passport each service may see. */
export const ACCESS_BY_SERVICE: Record<string, RecordField[]> = {
  "Wound dressing": ["allergies", "medications", "conditions", "careInstructions"],
  Injection: ["allergies", "medications"],
  "IV drip": ["allergies", "medications", "conditions"],
  "Vitals check": ["conditions", "medications"],
  "Doctor consultation": ["allergies", "medications", "conditions", "labs", "discharge"],
  "Hospital Companion Nurse": ["allergies", "conditions", "careInstructions"],
  "Hospital Navigator Nurse": ["conditions", "labs", "discharge"],
  "Physiotherapy session": ["conditions", "careInstructions"],
  "Supervised wound dressing": ["allergies", "medications", "careInstructions"],
  "Dedicated nurse shift": ["allergies", "medications", "conditions", "careInstructions"],
  "Specialist consultation": ["allergies", "medications", "conditions", "labs", "discharge"],
};
export const BASIC_FIELDS: RecordField[] = ["allergies", "medications"];

/** Access exists only while this professional is assigned to an active visit. */
export function allowedFields(r: ServiceRequest, p: Professional): RecordField[] {
  if (r.assignedTo !== p.id || p.suspended) return [];
  if (r.status !== "accepted" && r.status !== "notes_required") return [];
  return ACCESS_BY_SERVICE[r.service] ?? ["allergies"];
}
/** Fields the professional can open now: needs the patient's code; level chosen by the patient. */
export function unlockedFields(r: ServiceRequest, p: Professional): RecordField[] {
  if (!r.accessGranted || r.accessLocked) return [];
  const f = allowedFields(r, p);
  return r.accessLevel === "full" ? f : f.filter((x) => BASIC_FIELDS.includes(x));
}

export function viewPatientInfo(r: ServiceRequest, p: Professional, records: HealthRecord[]) {
  if (!allowedFields(r, p).length)
    fail(
      "You have no active care assignment for this patient, so their records are not available.",
    );
  const fields = unlockedFields(r, p);
  if (!fields.length) fail("Enter the patient's access code for this booking first.");
  const rec = records.find((x) => x.member === r.patientName);
  const data = Object.fromEntries(fields.map((f) => [f, rec?.[f] || "Not recorded"])) as Partial<
    Record<RecordField, string>
  >;
  const entry: AccessEntry = {
    id: uid("ax"),
    at: now(),
    by: p.name,
    byRole: p.role,
    member: r.patientName,
    fields,
    purpose: `${r.service} · request ${r.id}`,
  };
  return { data, entry };
}

/* ---------- Booking (patient) ---------- */
export const availabilityOf = (p: Professional) => p.availability ?? DEFAULT_AVAILABILITY;
const hhmm = (m: number) =>
  `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

export function availableSlots(
  p: Professional,
  date: string,
  durationMin: number,
  list: ServiceRequest[],
): string[] {
  const a = availabilityOf(p);
  if (!a.days.includes(new Date(`${date}T00:00:00`).getDay())) return [];
  const out: string[] = [];
  for (let m = toMin(a.from); m + durationMin <= toMin(a.to); m += 30) {
    const probe = { date, start: hhmm(m), durationMin } as ServiceRequest;
    const busy = list.some(
      (x) =>
        ((x.assignedTo === p.id && (x.status === "accepted" || x.status === "notes_required")) ||
          (x.requestedProId === p.id && x.status === "pending")) &&
        overlaps(x, probe),
    );
    if (!busy) out.push(hhmm(m));
  }
  return out;
}

export interface BookingInput {
  patientId: string;
  member: string;
  service: string;
  date: string;
  start: string;
  proId: string;
  area: string;
  today: string;
}
export function createBooking(
  list: ServiceRequest[],
  services: ServiceDef[],
  pros: Professional[],
  i: BookingInput,
): ServiceRequest {
  const svc = services.find((s) => s.name === i.service) ?? fail("Service not found.");
  if (!svc.active) fail(`${svc.name} is not available for booking yet.`);
  if (!i.member.trim()) fail("Choose who the care is for.");
  if (i.date < i.today) fail("Choose a date from today onwards.");
  const pro = pros.find((p) => p.id === i.proId) ?? fail("Choose a professional.");
  if (!canProvide(pro, svc.name)) fail(`${pro.name} is not available for ${svc.name}.`);
  if (!availableSlots(pro, i.date, svc.durationMin, list).includes(i.start))
    fail("That time is no longer available. Pick another slot.");
  if (
    list.some(
      (r) =>
        r.patientId === i.patientId &&
        r.patientName === i.member &&
        r.service === svc.name &&
        r.date === i.date &&
        r.start === i.start &&
        (r.status === "pending" || r.status === "accepted"),
    )
  )
    fail("You already requested this booking.");
  return {
    id: uid("r"),
    patientId: i.patientId,
    patientName: i.member,
    patientInitials: i.member
      .split(" ")
      .map((w) => w[0])
      .join("")
      .slice(0, 2),
    service: svc.name,
    date: i.date,
    start: i.start,
    durationMin: svc.durationMin,
    area: i.area,
    status: "pending",
    requestedProId: pro.id,
    version: 1,
    notes: [],
    history: [{ at: now(), by: i.member, action: `Booking requested with ${pro.name}` }],
  };
}

/** Patient (own booking) or admin (with reason) can cancel before the service is delivered. */
export function cancelBooking(
  list: ServiceRequest[],
  id: string,
  by: { name: string; patientId?: string; admin?: boolean },
  reason: string,
) {
  const r = list.find((x) => x.id === id) ?? fail("Booking not found.");
  if (!by.admin && r.patientId !== by.patientId) fail("You can only cancel your own bookings.");
  if (r.status !== "pending" && r.status !== "accepted")
    fail("Only pending or accepted bookings can be cancelled.");
  if (by.admin && reason.trim().length < 5) fail("Admin cancellations need a reason.");
  return list.map((x) =>
    x.id === id
      ? {
          ...x,
          status: "cancelled" as const,
          cancelReason: reason || "Cancelled by patient",
          version: x.version + 1,
          history: [
            ...x.history,
            { at: now(), by: by.name, action: `Cancelled${reason ? `: ${reason}` : ""}` },
          ],
        }
      : x,
  );
}

/* ---------- Ratings & complaints ---------- */
export interface Rating {
  id: string;
  requestId: string;
  proId: string;
  patientId: string;
  stars: number;
  text: string;
  at: string;
  hidden?: boolean | undefined;
  hiddenReason?: string | undefined;
}
export interface Complaint {
  id: string;
  fromId: string;
  fromName: string;
  about: string;
  text: string;
  at: string;
  status: "open" | "resolved";
  outcome?: string | undefined;
  resolvedBy?: string | undefined;
}

export function rateService(
  ratings: Rating[],
  r: ServiceRequest,
  patientId: string,
  stars: number,
  text: string,
): Rating {
  if (r.patientId !== patientId) fail("You can only rate your own bookings.");
  if (r.status !== "completed" || !r.assignedTo)
    fail("You can rate after the service is completed.");
  if (ratings.some((x) => x.requestId === r.id)) fail("You already rated this service.");
  if (!(stars >= 1 && stars <= 5)) fail("Choose 1 to 5 stars.");
  return {
    id: uid("rt"),
    requestId: r.id,
    proId: r.assignedTo!,
    patientId,
    stars,
    text: text.trim().slice(0, 500),
    at: now(),
  };
}
/** Moderation hides, never deletes or edits: the original stays for audit. */
export function moderateRating(ratings: Rating[], id: string, hide: boolean, reason: string) {
  if (hide && reason.trim().length < 5) fail("Give a moderation reason.");
  return ratings.map((x) =>
    x.id === id ? { ...x, hidden: hide, hiddenReason: hide ? reason : undefined } : x,
  );
}
export function fileComplaint(
  fromId: string,
  fromName: string,
  about: string,
  text: string,
): Complaint {
  if (text.trim().length < 10) fail("Describe the problem in a few words (10+ characters).");
  return { id: uid("cp"), fromId, fromName, about, text: text.trim(), at: now(), status: "open" };
}
export function resolveComplaint(list: Complaint[], id: string, admin: string, outcome: string) {
  if (outcome.trim().length < 5) fail("Record the outcome.");
  return list.map((c) =>
    c.id === id ? { ...c, status: "resolved" as const, outcome, resolvedBy: admin } : c,
  );
}

/* ---------- Admin: verification & accounts ---------- */
export const ROLE_SERVICES: Record<ProRole, string[]> = {
  "Home Visit Nurse": ["Wound dressing", "Injection", "Vitals check", "IV drip"],
  "Dedicated Nurse": ["Dedicated nurse shift", "Vitals check", "Injection"],
  "Hospital Companion Nurse": ["Hospital Companion Nurse"],
  "Hospital Navigator Nurse": ["Hospital Navigator Nurse"],
  "Student Nurse": ["Vitals check", "Supervised wound dressing"],
  "General Physician": ["Doctor consultation"],
  "Specialist Doctor": ["Specialist consultation", "Doctor consultation"],
  Physiotherapist: ["Physiotherapy session"],
};
export type Decision = "approve" | "more_info" | "reject";
export function adminDecide(
  p: Professional,
  d: Decision,
  note: string,
  services: string[],
  admin: string,
): Professional {
  if (p.verification !== "submitted")
    fail("Only applications submitted for review can be decided.");
  const stamp = { reviewedBy: admin, reviewedAt: now(), reviewNote: note };
  if (d === "approve") {
    const blockers = approvalBlockers(p);
    if (blockers.length) fail(`Cannot approve yet: ${blockers.join(" ")}`);
    if (!services.length) fail("Choose at least one service the professional may provide.");
    const allowed = ROLE_SERVICES[p.role];
    if (services.some((x) => !allowed.includes(x)))
      fail(`A ${p.role} may only provide: ${allowed.join(", ")}.`);
    return {
      ...p,
      ...stamp,
      verification: "approved",
      approvedServices: services,
      actionNeeded: undefined,
    };
  }
  if (note.trim().length < 5) fail("Write what the applicant needs to know.");
  if (d === "more_info")
    return {
      ...p,
      ...stamp,
      verification: "more_info",
      actionNeeded: note,
      docs: p.docs.map((x) => (x.status === "checking" ? { ...x, status: "uploaded" } : x)),
    };
  return { ...p, ...stamp, verification: "rejected", actionNeeded: note };
}
export function setSuspended(p: Professional, on: boolean, reason: string): Professional {
  if (on && reason.trim().length < 5) fail("Give a reason for restricting the account.");
  return { ...p, suspended: on };
}
export function requestProfileUpdate(
  p: Professional,
  specialization: string,
  qualifications: string[],
): Professional {
  if (!specialization.trim()) fail("Specialization is required.");
  return {
    ...p,
    pendingProfile: {
      specialization: specialization.trim(),
      qualifications: qualifications.map((q) => q.trim()).filter(Boolean),
    },
  };
}
export function reviewProfileUpdate(p: Professional, approve: boolean): Professional {
  if (!p.pendingProfile) fail("No profile change is waiting for review.");
  return approve
    ? { ...p, ...p.pendingProfile, pendingProfile: undefined }
    : { ...p, pendingProfile: undefined };
}
export function setAvailability(
  p: Professional,
  a: { days: number[]; from: string; to: string },
): Professional {
  if (!a.days.length) fail("Choose at least one working day.");
  if (toMin(a.from) >= toMin(a.to)) fail("End time must be after start time.");
  return { ...p, availability: a };
}

/* ---------- Messages & notices ---------- */
export interface Thread {
  id: string;
  subject: string;
  participants: string[];
  names: Record<string, string>;
  requestId?: string | undefined;
}
export interface Message {
  id: string;
  threadId: string;
  from: string;
  fromName: string;
  text: string;
  at: string;
}
export type Audience = "all" | "patients" | "pros" | "admin" | (string & {});
export interface Notice {
  id: string;
  to: Audience;
  title: string;
  body: string;
  at: string;
  from: string;
}
export interface AdminAudit {
  id: string;
  at: string;
  by: string;
  action: string;
  context: string;
}

export function openThread(
  threads: Thread[],
  a: { id: string; name: string },
  b: { id: string; name: string },
  subject: string,
  requestId?: string,
) {
  const found = threads.find(
    (t) =>
      (requestId ? t.requestId === requestId : !t.requestId) &&
      t.participants.includes(a.id) &&
      t.participants.includes(b.id),
  );
  if (found) return { threads, id: found.id };
  const t: Thread = {
    id: uid("t"),
    subject,
    participants: [a.id, b.id],
    names: { [a.id]: a.name, [b.id]: b.name },
    requestId,
  };
  return { threads: [t, ...threads], id: t.id };
}
export function sendMessage(
  threads: Thread[],
  threadId: string,
  me: { id: string; name: string },
  text: string,
): Message {
  const t = threads.find((x) => x.id === threadId) ?? fail("Conversation not found.");
  if (!t.participants.includes(me.id)) fail("You are not part of this conversation.");
  const body = text.trim();
  if (!body) fail("Type a message.");
  if (body.length > 1000) fail("Message is too long (max 1000 characters).");
  return { id: uid("m"), threadId, from: me.id, fromName: me.name, text: body, at: now() };
}
export const notice = (to: Audience, title: string, body: string, from: string): Notice => ({
  id: uid("n"),
  to,
  title,
  body,
  at: now(),
  from,
});
export const noticesFor = (list: Notice[], meId: string, group: "patients" | "pros" | "admin") =>
  list.filter((n) => n.to === "all" || n.to === group || n.to === meId);
export const auditEntry = (by: string, action: string, context: string): AdminAudit => ({
  id: uid("au"),
  at: now(),
  by,
  action,
  context,
});

/* ---------- Facilities: clinics, hospitals and partners (WP9) ---------- */
export type FacilityKind = "clinic" | "hospital" | "lab" | "pharmacy" | "equipment";
export interface Facility {
  id: string;
  kind: FacilityKind;
  name: string;
  area: string;
  hours: string;
  contact: string;
  about: string;
  verification: VerificationStatus;
  docs: CredentialDoc[];
  services: string[];
  doctorIds: string[];
  demo?: boolean | undefined;
  verifiedAt?: string | undefined;
  verifiedBy?: string | undefined;
}
export const FACILITY_DOCS: Record<FacilityKind, Omit<CredentialDoc, "status">[]> = {
  clinic: [
    {
      id: "hcc",
      name: "Registration with the healthcare regulator",
      issuer: "Islamabad Healthcare Regulatory Authority / Punjab Healthcare Commission",
      kind: "credential",
    },
    { id: "ntn", name: "NTN certificate", issuer: "FBR", kind: "credential" },
    {
      id: "business",
      name: "Business registration",
      issuer: "SECP / registrar",
      kind: "credential",
    },
  ],
  hospital: [
    {
      id: "hcc",
      name: "Registration with the healthcare regulator",
      issuer: "Islamabad Healthcare Regulatory Authority / Punjab Healthcare Commission",
      kind: "credential",
    },
    { id: "ntn", name: "NTN certificate", issuer: "FBR", kind: "credential" },
    {
      id: "business",
      name: "Business registration",
      issuer: "SECP / registrar",
      kind: "credential",
    },
    {
      id: "director",
      name: "Medical director's PMDC registration",
      issuer: "PMDC",
      kind: "credential",
    },
  ],
  lab: [
    {
      id: "hcc",
      name: "Registration with the healthcare regulator",
      issuer: "Healthcare commission",
      kind: "credential",
    },
    { id: "ntn", name: "NTN certificate", issuer: "FBR", kind: "credential" },
  ],
  pharmacy: [
    {
      id: "drug",
      name: "Drug sale licence",
      issuer: "Provincial drug authority",
      kind: "credential",
    },
    { id: "ntn", name: "NTN certificate", issuer: "FBR", kind: "credential" },
  ],
  equipment: [
    {
      id: "business",
      name: "Business registration",
      issuer: "SECP / registrar",
      kind: "credential",
    },
    { id: "ntn", name: "NTN certificate", issuer: "FBR", kind: "credential" },
  ],
};
export interface FacilityInput {
  kind: FacilityKind;
  name: string;
  area: string;
  hours: string;
  contact: string;
  about: string;
  services: string[];
  doctorIds: string[];
}
export function saveFacility(list: Facility[], f: FacilityInput, id?: string): Facility[] {
  if (f.name.trim().length < 3) fail("Enter the facility name.");
  if (!f.area.trim()) fail("Enter the area.");
  if (id) {
    const cur = list.find((x) => x.id === id) ?? fail("Facility not found.");
    return list.map((x) => (x.id === id ? { ...cur, ...f, name: f.name.trim() } : x));
  }
  const nf: Facility = {
    ...f,
    id: uid("fac"),
    name: f.name.trim(),
    verification: "in_progress",
    docs: FACILITY_DOCS[f.kind].map((x) => ({ ...x, status: "missing" })),
  };
  return [nf, ...list];
}
export function facilityBlockers(f: Facility): string[] {
  const out: string[] = [];
  const left = f.docs.filter((x) => x.status !== "verified").length;
  if (left) out.push(`Verify every document (${left} left).`);
  const reg = f.docs.find((x) => x.id === "hcc" || x.id === "drug" || x.id === "business");
  if (reg && !reg.registerCheck) out.push("Record the register check.");
  return out;
}
export function decideFacility(f: Facility, approve: boolean, admin: string): Facility {
  if (approve) {
    const b = facilityBlockers(f);
    if (b.length) fail(`Cannot approve yet: ${b.join(" ")}`);
    return { ...f, verification: "approved", verifiedAt: now(), verifiedBy: admin };
  }
  return { ...f, verification: "rejected" };
}

/* ---------- Orders: labs, pharmacy, equipment (WP10) ---------- */
export type OrderKind = "lab" | "pharmacy" | "equipment";
export type OrderStatus = "placed" | "confirmed" | "in_transit" | "delivered" | "cancelled";
export const ORDER_FLOW: OrderStatus[] = ["placed", "confirmed", "in_transit", "delivered"];
export interface OrderItem {
  name: string;
  qty: number;
  price: number;
  ref?: string | undefined;
}
export interface Order {
  id: string;
  kind: OrderKind;
  patientId: string;
  member: string;
  facilityId: string;
  items: OrderItem[];
  rentalDays?: number | undefined;
  homeCollection?: boolean | undefined;
  prescriptionRef?: string | undefined;
  status: OrderStatus;
  createdAt: string;
  history: AuditEntry[];
  remindersSet?: boolean | undefined;
}
export interface LabResult {
  id: string;
  orderId: string;
  patientId: string;
  member: string;
  test: string;
  result: string;
  at: string;
  sharedWith?: string[] | undefined;
}
export interface LabTest {
  name: string;
  price: number;
  homeCollection: boolean;
  about: string;
}
export interface EquipmentItem {
  name: string;
  perDay: number;
  perWeek: number;
  perMonth: number;
  about: string;
}
/** Cheapest combination of month, week and day rates for a rental period. */
export function rentalPrice(e: EquipmentItem, days: number) {
  if (!(days >= 1)) return 0;
  const months = Math.floor(days / 30);
  const rest = days % 30;
  const weeks = Math.floor(rest / 7);
  const d = rest % 7;
  const mixed = months * e.perMonth + weeks * e.perWeek + d * e.perDay;
  const roundUpWeek = months * e.perMonth + (weeks + 1) * e.perWeek;
  const roundUpMonth = (months + 1) * e.perMonth;
  return Math.min(mixed, d ? roundUpWeek : mixed, roundUpMonth);
}
export interface OrderInput {
  kind: OrderKind;
  patientId: string;
  member: string;
  facilityId: string;
  items: OrderItem[];
  rentalDays?: number;
  homeCollection?: boolean;
  prescriptionRef?: string;
  /** Names of items that need a prescription. */
  rxOnly?: string[];
}
export function placeOrder(i: OrderInput): Order {
  if (!i.member.trim()) fail("Choose who the order is for.");
  if (!i.items.length) fail("Your cart is empty.");
  if (i.items.some((x) => !(x.qty >= 1))) fail("Quantity must be at least 1.");
  if (i.kind === "equipment" && !(i.rentalDays && i.rentalDays >= 1))
    fail("Choose how many days you need the equipment.");
  const needsRx = i.items.filter((x) => i.rxOnly?.includes(x.name));
  if (needsRx.length && !i.prescriptionRef)
    fail(
      `${needsRx.map((x) => x.name).join(", ")} need${needsRx.length > 1 ? "" : "s"} a prescription. Upload one or choose a Homigo doctor's prescription.`,
    );
  return {
    id: uid("ord"),
    kind: i.kind,
    patientId: i.patientId,
    member: i.member,
    facilityId: i.facilityId,
    items: i.items,
    ...(i.rentalDays ? { rentalDays: i.rentalDays } : {}),
    ...(i.homeCollection !== undefined ? { homeCollection: i.homeCollection } : {}),
    ...(i.prescriptionRef ? { prescriptionRef: i.prescriptionRef } : {}),
    status: "placed",
    createdAt: now(),
    history: [{ at: now(), by: i.member, action: "Order placed" }],
  };
}
export const orderTotal = (o: Pick<Order, "items">) =>
  o.items.reduce((a, x) => a + x.price * x.qty, 0);
export const ORDER_LABEL: Record<OrderKind, Record<OrderStatus, string>> = {
  lab: {
    placed: "Placed",
    confirmed: "Confirmed",
    in_transit: "Sample collected",
    delivered: "Result ready",
    cancelled: "Cancelled",
  },
  pharmacy: {
    placed: "Placed",
    confirmed: "Confirmed",
    in_transit: "On the way",
    delivered: "Delivered",
    cancelled: "Cancelled",
  },
  equipment: {
    placed: "Placed",
    confirmed: "Confirmed",
    in_transit: "On the way",
    delivered: "Delivered",
    cancelled: "Cancelled",
  },
};
export function advanceOrder(list: Order[], id: string, by: string): Order[] {
  const o = list.find((x) => x.id === id) ?? fail("Order not found.");
  const i = ORDER_FLOW.indexOf(o.status);
  if (i < 0 || i === ORDER_FLOW.length - 1) fail("This order cannot move forward.");
  const status = ORDER_FLOW[i + 1]!;
  return list.map((x) =>
    x.id === id
      ? {
          ...x,
          status,
          history: [...x.history, { at: now(), by, action: ORDER_LABEL[o.kind][status] }],
        }
      : x,
  );
}
export function cancelOrder(list: Order[], id: string, by: string): Order[] {
  const o = list.find((x) => x.id === id) ?? fail("Order not found.");
  if (o.status !== "placed" && o.status !== "confirmed")
    fail("This order can no longer be cancelled.");
  return list.map((x) =>
    x.id === id
      ? {
          ...x,
          status: "cancelled" as const,
          history: [...x.history, { at: now(), by, action: "Cancelled" }],
        }
      : x,
  );
}
export function addLabResult(o: Order, test: string, result: string): LabResult {
  if (o.kind !== "lab") fail("Only lab orders have results.");
  if (o.status !== "delivered") fail("Mark the result ready first.");
  if (result.trim().length < 2) fail("Enter the result.");
  return {
    id: uid("lr"),
    orderId: o.id,
    patientId: o.patientId,
    member: o.member,
    test,
    result: result.trim(),
    at: now(),
  };
}

/* ---------- SOS incidents (WP12) ---------- */
export interface Incident {
  id: string;
  at: string;
  patientId: string;
  member: string;
  requestId?: string | undefined;
  status: "open" | "resolved";
  resolvedBy?: string | undefined;
  resolvedAt?: string | undefined;
}
export const raiseIncident = (patientId: string, member: string, requestId?: string): Incident => ({
  id: uid("sos"),
  at: now(),
  patientId,
  member,
  ...(requestId ? { requestId } : {}),
  status: "open",
});
export function resolveIncident(list: Incident[], id: string, admin: string): Incident[] {
  return list.map((x) =>
    x.id === id ? { ...x, status: "resolved" as const, resolvedBy: admin, resolvedAt: now() } : x,
  );
}

/** CNIC is always displayed masked on screen. */
export const maskCnic = (c?: string) => {
  const digits = (c ?? "").replace(/\D/g, "");
  return digits ? `*****-*******-${digits.slice(-1)}` : "Not provided";
};
export const maskReg = (n?: string) =>
  n ? `${"•".repeat(Math.max(0, n.length - 3))}${n.slice(-3)}` : "—";
