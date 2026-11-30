// Pure Healthcare Professional workflow rules. No UI, no storage: every action
// returns a new state or throws a ProRuleError with a user-readable message.
import { BANKS, type Question } from "./questions";

export type ProRole =
  | "Home Visit Nurse"
  | "Dedicated Nurse"
  | "Hospital Companion Nurse"
  | "Hospital Navigator Nurse"
  | "Student Nurse"
  | "General Physician"
  | "Specialist Doctor"
  | "Physiotherapist";

export const NURSE_ROLES: ProRole[] = [
  "Home Visit Nurse",
  "Dedicated Nurse",
  "Hospital Companion Nurse",
  "Hospital Navigator Nurse",
  "Student Nurse",
];
export const DOCTOR_ROLES: ProRole[] = ["General Physician", "Specialist Doctor"];
export const ALL_ROLES: ProRole[] = [...NURSE_ROLES, ...DOCTOR_ROLES, "Physiotherapist"];
export const isDoctor = (r: ProRole) => DOCTOR_ROLES.includes(r);
export const isNurse = (r: ProRole) => NURSE_ROLES.includes(r);
/** Nurses and student nurses record a video interview; doctors do not. */
export const needsInterview = (r: ProRole) => isNurse(r);
/** Public label: student nurses are always shown as supervised. */
export const roleLabel = (r: ProRole) => (r === "Student Nurse" ? "Student Nurse (supervised)" : r);

export type VerificationStatus =
  "not_started" | "in_progress" | "submitted" | "more_info" | "approved" | "rejected";
export type DocStatus = "missing" | "uploaded" | "checking" | "verified" | "rejected";
export type DocKind = "credential" | "employment";
export type RegisterSource = "PNC" | "PMDC" | "HEC" | "HEALTHCARE_COMMISSION";

export interface RegisterCheck {
  source: RegisterSource;
  number: string;
  result: "match" | "no_match";
  checkedBy: string;
  checkedAt: string;
  live: boolean;
  note?: string | undefined;
}
export interface CredentialDoc {
  id: string;
  name: string;
  issuer: string;
  kind: DocKind;
  status: DocStatus;
  optional?: boolean | undefined;
  fileName?: string | undefined;
  blobId?: string | undefined;
  uploadedAt?: string | undefined;
  expiresAt?: string | undefined;
  rejectReason?: string | undefined;
  verifiedBy?: string | undefined;
  verifiedAt?: string | undefined;
  registerCheck?: RegisterCheck | undefined;
}
export interface Employment {
  employer: string;
  position: string;
  years: number;
}
export interface PhaseResult {
  phase: 1 | 2 | 3;
  attempts: { score: number; at: string }[];
  passed: boolean;
  nextAttemptAt?: string | undefined;
}
export type Badge = "Certified" | "Excellence" | "Elite";
export interface Assessment {
  phases: PhaseResult[];
  badge?: Badge | undefined;
}
export interface InterviewReview {
  clarity: number;
  accuracy: number;
  empathy: number;
  professionalism: number;
  note: string;
  by: string;
  at: string;
}
export interface Interview {
  prompt: string;
  careType: string;
  blobId: string;
  durationSec: number;
  submittedAt: string;
  review?: InterviewReview | undefined;
}

export interface Professional {
  id: string;
  name: string;
  initials: string;
  role: ProRole;
  experienceYears: number;
  specialization: string;
  qualifications: string[];
  approvedServices: string[];
  verification: VerificationStatus;
  actionNeeded?: string | undefined;
  docs: CredentialDoc[];
  employment: Employment[];
  assessment: Assessment;
  interview?: Interview | undefined;
  suspended?: boolean | undefined;
  reviewNote?: string | undefined;
  reviewedBy?: string | undefined;
  reviewedAt?: string | undefined;
  submittedAt?: string | undefined;
  availability?: Availability | undefined;
  pendingProfile?: { specialization: string; qualifications: string[] } | undefined;
  photoBlobId?: string | undefined;
  registrationNo?: string | undefined;
  cnic?: string | undefined;
  affiliation?: { name: string; department?: string | undefined } | undefined;
  roleDetails?: Record<string, string> | undefined;
}
export interface Availability {
  days: number[];
  from: string;
  to: string;
}
export const DEFAULT_AVAILABILITY: Availability = {
  days: [1, 2, 3, 4, 5, 6],
  from: "09:00",
  to: "18:00",
};

export type RequestStatus =
  "pending" | "accepted" | "rejected" | "cancelled" | "notes_required" | "completed";
export interface AuditEntry {
  at: string;
  by: string;
  action: string;
}
export interface Vitals {
  bp?: string | undefined;
  temp?: number | undefined;
  sugar?: number | undefined;
  spo2?: number | undefined;
  pulse?: number | undefined;
}
export interface RxItem {
  medicine: string;
  strength: string;
  dose: string;
  frequency: RxFrequency;
  days: number;
  instructions: string;
}
export type RxFrequency = "Once daily" | "Twice daily" | "Three times daily" | "At bedtime";
export const RX_TIMES: Record<RxFrequency, string[]> = {
  "Once daily": ["08:00"],
  "Twice daily": ["08:00", "20:00"],
  "Three times daily": ["08:00", "14:00", "20:00"],
  "At bedtime": ["22:00"],
};
export interface DoctorNote {
  complaint: string;
  findings: string;
  diagnosis: string;
  prescription: string;
  testsOrdered?: string | undefined;
  followUpDate?: string | undefined;
}
export interface ServiceNoteFields {
  serviceDelivered: string;
  observations: string;
  procedures: string;
  response: string;
  followUp: string;
  escalation: string;
  vitals?: Vitals | undefined;
  medicines?: string | undefined;
  supplies?: string | undefined;
  signed?: boolean | undefined;
  doctor?: DoctorNote | undefined;
  rx?: RxItem[] | undefined;
}
export interface NoteFlag {
  by: string;
  at: string;
  reason: string;
}
export interface ServiceNote extends ServiceNoteFields {
  version: number;
  submittedBy: string;
  submittedAt: string;
  amendReason?: string;
  role?: ProRole | undefined;
  flags?: NoteFlag[] | undefined;
}
export interface ServiceRequest {
  id: string;
  patientName: string;
  patientInitials: string;
  service: string;
  date: string;
  start: string;
  durationMin: number;
  area: string;
  status: RequestStatus;
  assignedTo?: string | undefined;
  version: number;
  patientId?: string | undefined;
  requestedProId?: string | undefined;
  cancelReason?: string | undefined;
  history: AuditEntry[];
  notes: ServiceNote[];
  accessCode?: string | undefined;
  accessLevel?: "basic" | "full" | undefined;
  accessAttempts?: number | undefined;
  accessLocked?: boolean | undefined;
  accessGranted?: boolean | undefined;
  codeRevealed?: boolean | undefined;
  rxImported?: boolean | undefined;
}

export class ProRuleError extends Error {}
const fail = (msg: string): never => {
  throw new ProRuleError(msg);
};
const now = () => new Date().toISOString();

/* ---------- Role-specific documents (WP2) ---------- */

type DocTpl = Omit<CredentialDoc, "status">;
const d = (
  id: string,
  name: string,
  issuer: string,
  kind: DocKind = "credential",
  optional = false,
): DocTpl => ({ id, name, issuer, kind, ...(optional ? { optional: true } : {}) });

const NURSE_DOCS = (navigator = false): DocTpl[] => [
  d("cnic", "CNIC (both sides)", "NADRA"),
  d("pnc", "PNC registration certificate", "Pakistan Nursing Council (PNC)"),
  navigator
    ? d("degree", "Nursing or healthcare-administration degree", "HEC-recognised institution")
    : d("degree", "Nursing degree or diploma", "HEC-recognised institution"),
  d("character", "Character certificate", "Police / gazetted officer"),
  d("photo", "Profile photo", "Applicant"),
  navigator
    ? d("experience", "Experience letter (hospital or navigation roles)", "Employer", "employment")
    : d("experience", "Experience letter", "Previous employer", "employment"),
  d("affiliation", "Hospital/clinic affiliation proof (NOC if employed)", "Employer", "employment"),
  d("specialization", "Specialization certificates", "Issuing body", "credential", true),
];
const DOCTOR_DOCS: DocTpl[] = [
  d("cnic", "CNIC (both sides)", "NADRA"),
  d("pmdc", "PMDC registration certificate", "Pakistan Medical & Dental Council (PMDC)"),
  d("mbbs", "MBBS degree", "HEC-recognised medical college"),
  d("character", "Character certificate", "Police / gazetted officer"),
  d("photo", "Profile photo", "Applicant"),
  d("experience", "Experience letters", "Previous employers", "employment"),
  d("affiliation", "Hospital/clinic affiliation proof", "Employer", "employment"),
];

export const DOC_LISTS: Record<ProRole, DocTpl[]> = {
  "Home Visit Nurse": NURSE_DOCS(),
  "Dedicated Nurse": NURSE_DOCS(),
  "Hospital Companion Nurse": NURSE_DOCS(),
  "Hospital Navigator Nurse": NURSE_DOCS(true),
  "Student Nurse": [
    d("cnic", "CNIC", "NADRA"),
    d("studentId", "Student ID card", "Nursing college"),
    d("bonafide", "University bonafide certificate", "University"),
    d("transcript", "Semester transcript (5th semester or above)", "University"),
    d(
      "supervisorLetter",
      "Verification letter from nursing superintendent / head nurse",
      "Supervising hospital",
      "employment",
    ),
    d("photo", "Profile photo", "Applicant"),
  ],
  "General Physician": DOCTOR_DOCS,
  "Specialist Doctor": [
    ...DOCTOR_DOCS,
    d("specDegree", "Specialization degree (FCPS, MRCP, MS or equivalent)", "CPSP / Royal College"),
  ],
  Physiotherapist: [
    d("cnic", "CNIC (both sides)", "NADRA"),
    d("degree", "DPT degree", "HEC-recognised institution"),
    d("photo", "Profile photo", "Applicant"),
    d("experience", "Experience letter", "Previous employer", "employment"),
  ],
};
/** The document an admin checks against a public register, and which register. */
export const REGISTER_DOC: Record<ProRole, { docId: string; source: RegisterSource }> = {
  "Home Visit Nurse": { docId: "pnc", source: "PNC" },
  "Dedicated Nurse": { docId: "pnc", source: "PNC" },
  "Hospital Companion Nurse": { docId: "pnc", source: "PNC" },
  "Hospital Navigator Nurse": { docId: "pnc", source: "PNC" },
  "Student Nurse": { docId: "bonafide", source: "HEC" },
  "General Physician": { docId: "pmdc", source: "PMDC" },
  "Specialist Doctor": { docId: "pmdc", source: "PMDC" },
  Physiotherapist: { docId: "degree", source: "HEC" },
};

export function createDocs(role: ProRole, status: DocStatus = "missing"): CredentialDoc[] {
  return DOC_LISTS[role].map((t) => ({
    ...t,
    status: t.optional && status === "missing" ? "missing" : status,
  }));
}
export const requiredDocs = (p: Professional) => p.docs.filter((x) => !x.optional);

/** Applicant changes role before submitting: documents reset to the new role's list. */
export function changeRole(p: Professional, role: ProRole): Professional {
  if (p.verification === "approved" || p.verification === "submitted")
    fail("Your role cannot change while your application is under review or approved.");
  return { ...p, role, docs: createDocs(role), interview: undefined, approvedServices: [] };
}

/* ---------- Knowledge test: three phases (WP3) ---------- */

export const PHASES: { phase: 1 | 2 | 3; title: string; pass: number }[] = [
  { phase: 1, title: "Basic knowledge", pass: 0.7 },
  { phase: 2, title: "Practical scenarios", pass: 0.75 },
  { phase: 3, title: "Ethics & Homigo standards", pass: 0.8 },
];
export const MAX_ATTEMPTS = 3;
export const COOLDOWN_DAYS = 7;

export function questionsFor(role: ProRole, phase: 1 | 2 | 3): Question[] {
  if (phase === 3) return BANKS.shared3;
  const bank = isDoctor(role) ? BANKS.doctor : BANKS.nurse;
  if (phase === 1) return bank.p1;
  return role === "Student Nurse" ? BANKS.student2 : bank.p2;
}
export const emptyAssessment = (): Assessment => ({
  phases: PHASES.map((x) => ({ phase: x.phase, attempts: [], passed: false })),
});
export const phaseOf = (p: Professional, phase: 1 | 2 | 3): PhaseResult =>
  p.assessment.phases.find((x) => x.phase === phase) ?? { phase, attempts: [], passed: false };

export function computeBadge(a: Assessment): Badge | undefined {
  const best = PHASES.map((ph) => {
    const r = a.phases.find((x) => x.phase === ph.phase);
    return r?.passed ? Math.max(...r.attempts.map((t) => t.score)) : -1;
  });
  if (best.some((b) => b < 0)) return undefined;
  if (best.every((b) => b >= 0.95)) return "Elite";
  if (best.every((b) => b >= 0.85)) return "Excellence";
  return "Certified";
}

/** Why a phase cannot be started right now, or null when it can. */
export function phaseBlock(p: Professional, phase: 1 | 2 | 3, at = now(), skipWait = false) {
  const r = phaseOf(p, phase);
  if (r.passed) return "Already passed.";
  if (phase > 1 && !phaseOf(p, (phase - 1) as 1 | 2).passed)
    return `Pass phase ${phase - 1} first.`;
  if (r.attempts.length >= MAX_ATTEMPTS) return "All 3 attempts used. Contact HOMIGO CARE admin.";
  if (!skipWait && r.nextAttemptAt && r.nextAttemptAt > at)
    return `Next attempt available on ${r.nextAttemptAt.slice(0, 10)}.`;
  return null;
}

export function scorePhase(qs: Question[], answers: Record<string, number>) {
  return qs.filter((q) => answers[q.id] === q.a).length / qs.length;
}

export function submitPhase(
  p: Professional,
  phase: 1 | 2 | 3,
  answers: Record<string, number>,
  opts: { at?: string; skipWait?: boolean } = {},
): Professional {
  const at = opts.at ?? now();
  if (p.verification === "approved" || p.verification === "submitted")
    fail("Your application is locked while it is under review.");
  const block = phaseBlock(p, phase, at, opts.skipWait);
  if (block) fail(block);
  const qs = questionsFor(p.role, phase);
  if (qs.some((q) => answers[q.id] === undefined)) fail("Answer every question before submitting.");
  const score = scorePhase(qs, answers);
  const passMark = PHASES.find((x) => x.phase === phase)!.pass;
  const passed = score >= passMark;
  const cur = phaseOf(p, phase);
  const next: PhaseResult = {
    phase,
    attempts: [...cur.attempts, { score, at }],
    passed,
    ...(passed
      ? {}
      : { nextAttemptAt: new Date(Date.parse(at) + COOLDOWN_DAYS * 864e5).toISOString() }),
  };
  const phases = PHASES.map((x) => (x.phase === phase ? next : phaseOf(p, x.phase)));
  const assessment: Assessment = { phases };
  const badge = computeBadge(assessment);
  return {
    ...p,
    verification: p.verification === "not_started" ? "in_progress" : p.verification,
    assessment: badge ? { phases, badge } : assessment,
  };
}

/* ---------- Video interview (WP4) ---------- */

export const INTERVIEW_MIN_SEC = 20;
export const INTERVIEW_MAX_SEC = 120;
export const interviewPrompt = (careType: string) =>
  `In up to 2 minutes, explain to a patient how you would carry out ${careType.toLowerCase()}.`;

export function checkInterviewDuration(sec: number) {
  if (!Number.isFinite(sec) || sec <= 0) fail("Could not read the video length. Try another file.");
  if (sec > INTERVIEW_MAX_SEC)
    fail(`The video is ${Math.round(sec)} seconds. The limit is 2 minutes (120 seconds).`);
  if (sec < INTERVIEW_MIN_SEC) fail("The video is too short to review (minimum 20 seconds).");
}

export function submitInterview(
  p: Professional,
  v: { careType: string; blobId: string; durationSec: number },
): Professional {
  if (!needsInterview(p.role)) fail("Doctors do not record a video interview.");
  if (p.verification === "approved" || p.verification === "submitted")
    fail("Your application is locked while it is under review.");
  checkInterviewDuration(v.durationSec);
  return {
    ...p,
    verification: p.verification === "not_started" ? "in_progress" : p.verification,
    interview: {
      prompt: interviewPrompt(v.careType),
      careType: v.careType,
      blobId: v.blobId,
      durationSec: Math.round(v.durationSec),
      submittedAt: now(),
    },
  };
}

export function reviewInterview(p: Professional, r: Omit<InterviewReview, "at">): Professional {
  if (!p.interview) fail("No interview video to review.");
  const scores = [r.clarity, r.accuracy, r.empathy, r.professionalism];
  if (scores.some((s) => !(s >= 1 && s <= 5))) fail("Score every rubric item from 1 to 5.");
  return { ...p, interview: { ...p.interview!, review: { ...r, at: now() } } };
}

/* ---------- Onboarding steps ---------- */

export function uploadDoc(
  p: Professional,
  docId: string,
  fileName: string,
  blobId?: string,
): Professional {
  if (p.verification === "approved" || p.verification === "submitted")
    fail("Your application is locked while it is under review.");
  if (!fileName.trim()) fail("Choose a file to upload.");
  const doc = p.docs.find((x) => x.id === docId) ?? fail("Document not found.");
  if (doc.status === "verified") fail("This document is already verified.");
  return {
    ...p,
    verification: p.verification === "not_started" ? "in_progress" : p.verification,
    ...(docId === "photo" && blobId ? { photoBlobId: blobId } : {}),
    docs: p.docs.map((x) =>
      x.id === docId
        ? {
            ...x,
            status: "uploaded",
            fileName,
            uploadedAt: now(),
            rejectReason: undefined,
            ...(blobId ? { blobId } : {}),
          }
        : x,
    ),
  };
}

export function addEmployment(p: Professional, e: Employment): Professional {
  if (p.verification === "approved" || p.verification === "submitted")
    fail("Your application is locked while it is under review.");
  if (!e.employer.trim() || !e.position.trim()) fail("Employer and position are required.");
  if (!(e.years > 0 && e.years < 60)) fail("Enter years of experience between 1 and 59.");
  return {
    ...p,
    verification: p.verification === "not_started" ? "in_progress" : p.verification,
    employment: [...p.employment, e],
  };
}

export function stepState(p: Professional) {
  const has = (k: DocKind) =>
    p.docs
      .filter((x) => x.kind === k && !x.optional)
      .every((x) => x.status !== "missing" && x.status !== "rejected");
  return {
    credentials: has("credential"),
    employment: has("employment") && (p.employment.length > 0 || p.role === "Student Nurse"),
    assessment: PHASES.every((x) => phaseOf(p, x.phase).passed),
    interview: needsInterview(p.role) ? !!p.interview : true,
  };
}

/** Sends the application to admins. Never approves: only an admin review can set "approved". */
export function submitForReview(p: Professional): Professional {
  if (p.verification === "approved") fail("You are already approved.");
  if (p.verification === "submitted") fail("Already submitted and waiting for admin review.");
  const s = stepState(p);
  if (!s.credentials) fail("Upload all credential documents (step 1).");
  if (!s.employment) fail("Add your work history and experience documents (step 2).");
  if (!s.assessment) fail("Pass all three phases of the knowledge test (step 3).");
  if (!s.interview) fail("Record or upload your video interview (step 4).");
  return {
    ...p,
    verification: "submitted",
    submittedAt: now(),
    actionNeeded: undefined,
    docs: p.docs.map((x) => (x.status === "uploaded" ? { ...x, status: "checking" } : x)),
  };
}

/* ---------- Admin document review (WP5) ---------- */

/** Works on any document list (professionals and facilities). */
export function reviewDocIn(
  docs: CredentialDoc[],
  docId: string,
  decision: "approve" | "reject",
  reason: string,
  admin: string,
  extra: {
    expiresAt?: string;
    registerCheck?: Omit<RegisterCheck, "checkedBy" | "checkedAt">;
  } = {},
): CredentialDoc[] {
  const doc = docs.find((x) => x.id === docId) ?? fail("Document not found.");
  if (doc.status === "missing") fail("This document has not been uploaded yet.");
  if (decision === "reject" && reason.trim().length < 5) fail("Give a reason for rejecting.");
  return docs.map((x) => {
    if (x.id !== docId) return x;
    const base = { ...x, ...(extra.expiresAt ? { expiresAt: extra.expiresAt } : {}) };
    if (extra.registerCheck) {
      if (!extra.registerCheck.number.trim()) fail("Enter the registration number checked.");
      base.registerCheck = { ...extra.registerCheck, checkedBy: admin, checkedAt: now() };
    }
    return decision === "approve"
      ? {
          ...base,
          status: "verified" as const,
          verifiedBy: admin,
          verifiedAt: now(),
          rejectReason: undefined,
        }
      : { ...base, status: "rejected" as const, rejectReason: reason.trim() };
  });
}
export function saveRegisterCheck(
  docs: CredentialDoc[],
  docId: string,
  c: Omit<RegisterCheck, "checkedBy" | "checkedAt">,
  admin: string,
): CredentialDoc[] {
  if (!c.number.trim()) fail("Enter the registration number checked.");
  const doc = docs.find((x) => x.id === docId) ?? fail("Document not found.");
  if (doc.status === "missing") fail("Upload the document before the register check.");
  return docs.map((x) =>
    x.id === docId ? { ...x, registerCheck: { ...c, checkedBy: admin, checkedAt: now() } } : x,
  );
}
export function reviewDoc(
  p: Professional,
  docId: string,
  decision: "approve" | "reject",
  reason: string,
  admin: string,
  registerCheck?: Omit<RegisterCheck, "checkedBy" | "checkedAt">,
): Professional {
  return {
    ...p,
    docs: reviewDocIn(
      p.docs,
      docId,
      decision,
      reason,
      admin,
      registerCheck ? { registerCheck } : {},
    ),
  };
}

/** Everything that still blocks approval; an empty list means the admin may approve. */
export function approvalBlockers(p: Professional): string[] {
  const out: string[] = [];
  const unverified = requiredDocs(p).filter((x) => x.status !== "verified");
  if (unverified.length) out.push(`Verify every document (${unverified.length} left).`);
  const opt = p.docs.filter((x) => x.optional && x.status !== "missing" && x.status !== "verified");
  if (opt.length) out.push("Approve or reject the optional documents that were uploaded.");
  const reg = REGISTER_DOC[p.role];
  const regDoc = p.docs.find((x) => x.id === reg.docId);
  if (!regDoc?.registerCheck) out.push(`Record the ${reg.source} register check.`);
  else if (regDoc.registerCheck.result !== "match") out.push("The register check did not match.");
  if (!PHASES.every((x) => phaseOf(p, x.phase).passed))
    out.push("All three knowledge test phases must be passed.");
  if (needsInterview(p.role) && !p.interview?.review) out.push("Score the video interview.");
  return out;
}

/* ---------- Service requests ---------- */

export const toMin = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h! * 60 + m!;
};
export const overlaps = (a: ServiceRequest, b: ServiceRequest) =>
  a.date === b.date &&
  toMin(a.start) < toMin(b.start) + b.durationMin &&
  toMin(b.start) < toMin(a.start) + a.durationMin;

export function canProvide(p: Professional, service: string) {
  return p.verification === "approved" && !p.suspended && p.approvedServices.includes(service);
}

/** Pending requests this professional may see: sent to them, or open requests for a service they are approved for. */
export function incomingFor(p: Professional, list: ServiceRequest[]) {
  if (p.verification !== "approved" || p.suspended) return [];
  return list.filter(
    (r) =>
      r.status === "pending" &&
      (r.requestedProId ? r.requestedProId === p.id : p.approvedServices.includes(r.service)),
  );
}

function patch(
  list: ServiceRequest[],
  r: ServiceRequest,
  by: string,
  action: string,
  change: Partial<ServiceRequest>,
) {
  const next = {
    ...r,
    ...change,
    version: r.version + 1,
    history: [...r.history, { at: now(), by, action }],
  };
  return list.map((x) => (x.id === r.id ? next : x));
}
const find = (list: ServiceRequest[], id: string) =>
  list.find((r) => r.id === id) ?? fail("Request not found.");

/** expectedVersion guards against two professionals accepting the same request at once. */
export function acceptRequest(
  list: ServiceRequest[],
  id: string,
  p: Professional,
  expectedVersion: number,
) {
  const r = find(list, id);
  if (p.verification !== "approved") fail("Only approved professionals can accept requests.");
  if (p.suspended) fail("Your account is restricted by HOMIGO CARE admin.");
  if (r.requestedProId && r.requestedProId !== p.id)
    fail("This request was sent to another professional.");
  if (r.version !== expectedVersion || r.status !== "pending")
    fail("This request is no longer available. It may have been taken or cancelled.");
  if (!p.approvedServices.includes(r.service))
    fail(`You are not approved to provide "${r.service}".`);
  const clash = list.find(
    (x) =>
      x.assignedTo === p.id &&
      (x.status === "accepted" || x.status === "notes_required") &&
      overlaps(x, r),
  );
  if (clash) fail(`Time clash with ${clash.service} for ${clash.patientName} at ${clash.start}.`);
  return patch(list, r, p.name, "Accepted request · access code created", {
    status: "accepted",
    assignedTo: p.id,
    accessCode: newAccessCode(),
    accessLevel: "basic",
    accessAttempts: 0,
    accessLocked: false,
    accessGranted: false,
  });
}

export function rejectRequest(
  list: ServiceRequest[],
  id: string,
  p: Professional,
  expectedVersion: number,
) {
  const r = find(list, id);
  if (r.version !== expectedVersion || r.status !== "pending")
    fail("This request is no longer available.");
  return patch(list, r, p.name, "Declined request", { status: "rejected" });
}

const own = (r: ServiceRequest, p: Professional) => {
  if (r.assignedTo !== p.id) fail("This request is not assigned to you.");
};

/** Visit happened: request stays open until notes are submitted. */
export function markDelivered(list: ServiceRequest[], id: string, p: Professional) {
  const r = find(list, id);
  own(r, p);
  if (r.status !== "accepted") fail("Only accepted visits can be marked as delivered.");
  return patch(list, r, p.name, "Marked service delivered — notes required", {
    status: "notes_required",
  });
}

export const VITALS_REQUIRED = ["Vitals check", "Injection", "IV drip"];
export const DOCTOR_SERVICES = ["Doctor consultation", "Specialist consultation"];

export function validateNote(f: ServiceNoteFields, service = "") {
  if (f.serviceDelivered.trim().length < 3) fail("Describe the service delivered.");
  if (f.observations.trim().length < 3) fail("Add your observations.");
  if (VITALS_REQUIRED.includes(service)) {
    const v = f.vitals ?? {};
    if (!v.bp?.trim() || v.pulse === undefined)
      fail(`Record vitals (at least blood pressure and pulse) for ${service}.`);
  }
  if (DOCTOR_SERVICES.includes(service)) {
    if (!f.doctor?.diagnosis.trim()) fail("Enter the diagnosis.");
    if (!f.doctor?.prescription.trim() && !(f.rx && f.rx.length))
      fail("Enter the prescription (or write 'No medicines prescribed').");
  }
  for (const x of f.rx ?? []) {
    if (!x.medicine.trim() || !x.dose.trim())
      fail("Each prescribed medicine needs a name and dose.");
    if (!(x.days > 0 && x.days <= 365)) fail("Number of days must be between 1 and 365.");
  }
  if (!f.signed) fail("Confirm and sign the note before submitting.");
}

/* ---------- Per-booking access code (WP8) ---------- */
export const newAccessCode = () => String(Math.floor(100000 + Math.random() * 900000));
export const MAX_CODE_ATTEMPTS = 3;
const codeActive = (r: ServiceRequest) => r.status === "accepted" || r.status === "notes_required";

/** Patient reveals the code and chooses what the professional may see. */
export function revealCode(
  list: ServiceRequest[],
  id: string,
  patientId: string,
  level: "basic" | "full",
) {
  const r = find(list, id);
  if (r.patientId !== patientId) fail("You can only manage your own bookings.");
  if (!codeActive(r) || !r.accessCode)
    fail("The access code works only while the booking is active.");
  return patch(list, r, "Patient", `Access code shared · ${level} access`, {
    codeRevealed: true,
    accessLevel: level,
  });
}

/** Wrong codes count towards a lock; the result is returned, not thrown, so attempts are saved. */
export function tryAccessCode(
  list: ServiceRequest[],
  id: string,
  p: Professional,
  code: string,
): { list: ServiceRequest[]; error: string | null } {
  const r = find(list, id);
  own(r, p);
  if (!codeActive(r) || !r.accessCode)
    return { list, error: "This booking is no longer active, so the code has expired." };
  if (r.accessLocked)
    return { list, error: "Access is locked after 3 wrong codes. Ask the patient or admin." };
  if (code.trim() === r.accessCode)
    return {
      list: patch(list, r, p.name, "Entered correct access code", { accessGranted: true }),
      error: null,
    };
  const attempts = (r.accessAttempts ?? 0) + 1;
  const locked = attempts >= MAX_CODE_ATTEMPTS;
  return {
    list: patch(
      list,
      r,
      p.name,
      locked ? "Access locked after 3 wrong codes" : "Wrong access code",
      {
        accessAttempts: attempts,
        accessLocked: locked,
      },
    ),
    error: locked
      ? "Wrong code. Access to this patient's records is now locked for this booking."
      : `Wrong code. ${MAX_CODE_ATTEMPTS - attempts} attempt(s) left.`,
  };
}

/** Patient flags a note: never edits it, only adds a flag. */
export function flagNote(
  list: ServiceRequest[],
  id: string,
  version: number,
  by: string,
  reason: string,
) {
  const r = find(list, id);
  if (reason.trim().length < 5) fail("Say what is wrong with this note.");
  const n = r.notes.find((x) => x.version === version) ?? fail("Note not found.");
  return patch(list, r, by, `Flagged note v${version}: ${reason.trim()}`, {
    notes: r.notes.map((x) =>
      x === n ? { ...x, flags: [...(x.flags ?? []), { by, at: now(), reason: reason.trim() }] } : x,
    ),
  });
}

export function closeRequest(list: ServiceRequest[], id: string, p: Professional) {
  const r = find(list, id);
  own(r, p);
  if (r.notes.length === 0) fail("Service notes are required before this request can be closed.");
  if (r.status !== "notes_required") fail("This request cannot be closed in its current state.");
  return patch(list, r, p.name, "Closed request", { status: "completed" });
}

export function submitNotes(
  list: ServiceRequest[],
  id: string,
  p: Professional,
  f: ServiceNoteFields,
) {
  const r = find(list, id);
  own(r, p);
  if (r.status !== "notes_required") fail("Notes can be submitted after the service is delivered.");
  if (r.notes.length) fail("Notes already submitted. Use an amendment to correct them.");
  validateNote(f, r.service);
  const withNote = patch(list, r, p.name, "Submitted service notes (v1)", {
    notes: [{ ...f, version: 1, submittedBy: p.name, submittedAt: now(), role: p.role }],
  });
  return closeRequest(withNote, id, p);
}

/** Corrections append a new version; earlier versions are never overwritten. */
export function amendNotes(
  list: ServiceRequest[],
  id: string,
  p: Professional,
  f: ServiceNoteFields,
  reason: string,
) {
  const r = find(list, id);
  own(r, p);
  if (!r.notes.length) fail("There are no notes to amend.");
  if (reason.trim().length < 5) fail("Give a reason for the amendment.");
  validateNote(f, r.service);
  const version = r.notes.length + 1;
  return patch(list, r, p.name, `Amended service notes (v${version}): ${reason}`, {
    notes: [
      ...r.notes,
      { ...f, version, submittedBy: p.name, submittedAt: now(), amendReason: reason, role: p.role },
    ],
  });
}
