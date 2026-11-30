import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  CalendarClock,
  MapPin,
  History,
  FileCheck2,
  AlertTriangle,
  ShieldAlert,
  KeyRound,
  Plus,
  Trash2,
  Flag,
} from "lucide-react";
import {
  DOCTOR_SERVICES,
  RX_TIMES,
  VITALS_REQUIRED,
  isDoctor,
  tryAccessCode,
  type RxItem,
  type RxFrequency,
  type Vitals,
} from "@/lib/pro/rules";
import { AppHeader, Card, PrimaryButton, Screen, SectionTitle } from "@/components/app/shell";
import { meta } from "@/lib/meta";
import { useProState, act } from "@/lib/pro/store";
import { fmtDate, fmtStamp, requestLabel } from "@/lib/pro/labels";
import {
  notice,
  viewPatientInfo,
  allowedFields,
  unlockedFields,
  FIELD_LABEL,
  type RecordField,
} from "@/lib/pro/platform";
import { startThread } from "@/components/app/panels";
import { useNavigate } from "@tanstack/react-router";
import {
  acceptRequest,
  amendNotes,
  canProvide,
  markDelivered,
  rejectRequest,
  submitNotes,
  type ServiceNoteFields,
} from "@/lib/pro/rules";

export const Route = createFileRoute("/pro/requests/$id")({
  head: () =>
    meta(
      "Request details",
      "Accept or decline a request, record the visit and submit the required service notes.",
    ),
  component: RequestDetail,
});

const empty: ServiceNoteFields = {
  serviceDelivered: "",
  observations: "",
  procedures: "",
  response: "",
  followUp: "",
  escalation: "",
};
type TextKey =
  | "serviceDelivered"
  | "observations"
  | "procedures"
  | "response"
  | "followUp"
  | "escalation"
  | "medicines"
  | "supplies";
const emptyDoctor = {
  complaint: "",
  findings: "",
  diagnosis: "",
  prescription: "",
  testsOrdered: "",
  followUpDate: "",
};
const emptyRx: RxItem = {
  medicine: "",
  strength: "",
  dose: "1 tablet",
  frequency: "Twice daily",
  days: 5,
  instructions: "",
};
const VITAL_FIELDS: [keyof Vitals, string, string][] = [
  ["bp", "Blood pressure", "120/80"],
  ["pulse", "Pulse /min", "78"],
  ["temp", "Temperature °F", "98.6"],
  ["sugar", "Sugar mg/dL", "110"],
  ["spo2", "Oxygen SpO2 %", "98"],
];
const fields: [TextKey, string, boolean][] = [
  ["serviceDelivered", "Service delivered", true],
  ["observations", "Relevant observations", true],
  ["procedures", "Care / procedures performed", false],
  ["response", "Patient response or outcome", false],
  ["followUp", "Follow-up advice (within your scope)", false],
  ["escalation", "Concern to escalate to the clinical team", false],
  ["medicines", "Medicines administered", false],
  ["supplies", "Supplies used", false],
];

function RequestDetail() {
  const { id } = Route.useParams();
  const { pro, requests } = useProState();
  const nav = useNavigate();
  const [info, setInfo] = useState<Partial<Record<RecordField, string>> | null>(null);
  const r = requests.find((x) => x.id === id);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [form, setForm] = useState<ServiceNoteFields>(empty);
  const [amending, setAmending] = useState(false);
  const [reason, setReason] = useState("");
  const [code, setCode] = useState("");
  if (!r)
    return (
      <>
        <AppHeader title="Request" />
        <Screen>
          <p className="text-center text-muted-foreground">Request not found.</p>
          <Link to="/pro/requests" className="block text-center font-semibold text-primary">
            Back to requests
          </Link>
        </Screen>
      </>
    );

  const run = (fn: Parameters<typeof act>[0], ok: string, after?: () => void) => {
    const e = act(fn);
    setMsg(e ? { ok: false, t: e } : { ok: true, t: ok });
    if (!e) after?.();
  };
  const latest = r.notes.at(-1);
  const tell = (s: { notices: ReturnType<typeof notice>[] }, title: string) =>
    r.patientId
      ? [
          notice(
            r.patientId,
            title,
            `${r.service} for ${r.patientName} · ${fmtDate(r.date)} ${r.start}`,
            pro.name,
          ),
          ...s.notices,
        ]
      : s.notices;
  const fieldsAllowed = allowedFields(r, pro);
  const mine = r.assignedTo === pro.id;
  const l = requestLabel[r.status];
  const doctorNote = DOCTOR_SERVICES.includes(r.service) || isDoctor(pro.role);
  const vitalsReq = VITALS_REQUIRED.includes(r.service);
  const doc = { ...emptyDoctor, ...form.doctor };
  const rx = form.rx ?? [];
  const setRx = (list: RxItem[]) => setForm({ ...form, rx: list });
  const area = (k: TextKey, label: string, req: boolean) => (
    <label key={k} className="block">
      <span className="text-[13px] font-semibold text-primary-deep">
        {label}
        {req && <span className="text-destructive"> *</span>}
      </span>
      <textarea
        value={form[k] ?? ""}
        onChange={(e) => setForm({ ...form, [k]: e.target.value })}
        rows={2}
        className="mt-1 w-full rounded-xl bg-muted px-3 py-2 text-[14px] outline-none ring-primary focus:ring-2"
      />
    </label>
  );
  const noteForm = (
    <Card className="space-y-2.5">
      {(doctorNote
        ? fields.filter(
            ([k]) =>
              k === "serviceDelivered" ||
              k === "observations" ||
              k === "followUp" ||
              k === "escalation",
          )
        : fields
      ).map(([k, label, req]) => area(k, label, req))}
      <p className="pt-1 text-[13px] font-semibold text-primary-deep">
        Vitals {vitalsReq && <span className="text-destructive">* (BP and pulse required)</span>}
      </p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {VITAL_FIELDS.map(([k, label, ph]) => (
          <label key={k} className="block">
            <span className="text-[12px] text-muted-foreground">{label}</span>
            <input
              value={form.vitals?.[k] ?? ""}
              inputMode={k === "bp" ? "text" : "decimal"}
              placeholder={ph}
              onChange={(e) => {
                const raw = e.target.value;
                const v = { ...form.vitals } as Record<string, string | number>;
                if (!raw) delete v[k];
                else v[k] = k === "bp" ? raw : Number(raw);
                setForm({ ...form, vitals: v as Vitals });
              }}
              className="h-11 w-full rounded-xl bg-muted px-3 text-[14px] outline-none ring-primary focus:ring-2"
            />
          </label>
        ))}
      </div>
      {doctorNote && (
        <>
          <p className="pt-2 text-[13px] font-semibold text-primary-deep">Doctor note</p>
          {(
            [
              ["complaint", "Chief complaint", false],
              ["findings", "Examination findings", false],
              ["diagnosis", "Diagnosis", true],
              ["prescription", "Prescription (free text)", true],
              ["testsOrdered", "Tests ordered", false],
            ] as const
          ).map(([k, label, req]) => (
            <label key={k} className="block">
              <span className="text-[13px] font-semibold text-primary-deep">
                {label}
                {req && <span className="text-destructive"> *</span>}
              </span>
              <textarea
                value={doc[k]}
                rows={2}
                onChange={(e) => setForm({ ...form, doctor: { ...doc, [k]: e.target.value } })}
                className="mt-1 w-full rounded-xl bg-muted px-3 py-2 text-[14px] outline-none ring-primary focus:ring-2"
              />
            </label>
          ))}
          <label className="block">
            <span className="text-[13px] font-semibold text-primary-deep">Follow-up date</span>
            <input
              type="date"
              value={doc.followUpDate}
              onChange={(e) =>
                setForm({ ...form, doctor: { ...doc, followUpDate: e.target.value } })
              }
              className="mt-1 h-11 w-full rounded-xl bg-muted px-3 text-[14px]"
            />
          </label>
          <p className="pt-2 text-[13px] font-semibold text-primary-deep">
            Structured prescription (creates patient reminders)
          </p>
          {rx.map((x, i) => (
            <div key={i} className="space-y-2 rounded-xl bg-muted p-3">
              <div className="grid grid-cols-2 gap-2">
                {(["medicine", "strength", "dose", "instructions"] as const).map((k) => (
                  <input
                    key={k}
                    value={x[k]}
                    placeholder={
                      {
                        medicine: "Medicine",
                        strength: "Strength e.g. 500 mg",
                        dose: "Dose e.g. 1 tablet",
                        instructions: "Instructions",
                      }[k]
                    }
                    aria-label={k}
                    onChange={(e) =>
                      setRx(rx.map((y, j) => (j === i ? { ...y, [k]: e.target.value } : y)))
                    }
                    className="h-10 w-full rounded-lg bg-surface px-2 text-[13px]"
                  />
                ))}
                <select
                  value={x.frequency}
                  aria-label="Frequency"
                  onChange={(e) =>
                    setRx(
                      rx.map((y, j) =>
                        j === i ? { ...y, frequency: e.target.value as RxFrequency } : y,
                      ),
                    )
                  }
                  className="h-10 rounded-lg bg-surface px-2 text-[13px]"
                >
                  {(Object.keys(RX_TIMES) as RxFrequency[]).map((f) => (
                    <option key={f}>{f}</option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  value={x.days}
                  aria-label="Days"
                  onChange={(e) =>
                    setRx(rx.map((y, j) => (j === i ? { ...y, days: Number(e.target.value) } : y)))
                  }
                  className="h-10 rounded-lg bg-surface px-2 text-[13px]"
                />
              </div>
              <button
                onClick={() => setRx(rx.filter((_, j) => j !== i))}
                className="flex items-center gap-1 text-[12px] font-semibold text-destructive"
              >
                <Trash2 className="h-3.5 w-3.5" /> Remove
              </button>
            </div>
          ))}
          <button
            onClick={() => setRx([...rx, { ...emptyRx }])}
            className="press flex items-center gap-1 rounded-full bg-primary-soft px-3 py-1.5 text-[13px] font-semibold text-primary"
          >
            <Plus className="h-4 w-4" /> Add medicine
          </button>
        </>
      )}
      <label className="flex items-start gap-2 rounded-xl bg-primary-soft p-3 text-[13px] font-medium text-primary-deep">
        <input
          type="checkbox"
          checked={!!form.signed}
          onChange={(e) => setForm({ ...form, signed: e.target.checked })}
          className="mt-0.5 h-4 w-4"
        />
        I confirm this note is accurate and I sign it as {pro.name}.{" "}
        <span className="text-destructive">*</span>
      </label>
      <p className="text-[12px] text-muted-foreground">
        Record only care within your scope. No independent diagnosis, prescribing or treatment
        changes.
      </p>
    </Card>
  );
  const unlocked = unlockedFields(r, pro);

  return (
    <>
      <AppHeader title={r.service} subtitle={`${r.patientName} · ${l.t}`} />
      <Screen>
        <Card className="space-y-2">
          <span
            className={`inline-block rounded-full px-2.5 py-1 text-[12px] font-semibold ${l.tone}`}
          >
            {l.t}
          </span>
          <p className="flex items-center gap-2 text-[15px] text-foreground">
            <CalendarClock className="h-5 w-5 text-primary" />
            {fmtDate(r.date)} · {r.start} · {r.durationMin} min
          </p>
          <p className="flex items-center gap-2 text-[15px] text-foreground">
            <MapPin className="h-5 w-5 text-primary" />
            {r.status === "pending" ? r.area.split(",").slice(-1)[0]?.trim() : r.area}
          </p>
          {r.status === "pending" && (
            <p className="text-[12px] text-muted-foreground">
              Full address and patient details are shared only after you accept.
            </p>
          )}
        </Card>

        {msg && (
          <div
            role="status"
            className={`animate-screen rounded-2xl p-4 text-[14px] font-semibold ${msg.ok ? "bg-success-soft text-success" : "bg-destructive-soft text-destructive"}`}
          >
            {msg.t}
          </div>
        )}

        {r.status === "pending" && (
          <>
            {!canProvide(pro, r.service) && (
              <Card className="flex gap-3 bg-destructive-soft shadow-none">
                <ShieldAlert className="h-5 w-5 shrink-0 text-destructive" />
                <p className="text-[13px] font-medium text-destructive">
                  {pro.verification !== "approved"
                    ? "Only approved professionals can accept requests."
                    : `"${r.service}" is not in your approved services.`}
                </p>
              </Card>
            )}
            <PrimaryButton
              tone="primary"
              onClick={() =>
                run(
                  (s, p) => ({
                    requests: acceptRequest(s.requests, r.id, p, r.version),
                    notices: tell(s, `Booking accepted by ${p.name}`),
                  }),
                  "Request accepted. It is now in your upcoming visits.",
                )
              }
            >
              Accept request
            </PrimaryButton>
            <PrimaryButton
              tone="danger"
              onClick={() =>
                run(
                  (s, p) => ({
                    requests: rejectRequest(s.requests, r.id, p, r.version),
                    notices: tell(s, `${p.name} could not take this booking`),
                  }),
                  "Request declined. The patient has been informed.",
                )
              }
            >
              Decline
            </PrimaryButton>
          </>
        )}

        {mine && fieldsAllowed.length > 0 && (
          <>
            <SectionTitle>Patient information</SectionTitle>
            <Card className="space-y-2">
              <p className="text-[12px] text-muted-foreground">
                Only what is needed for {r.service}
                {r.accessGranted &&
                  ` · ${r.accessLevel === "full" ? "full" : "basic"} access chosen by the patient`}
                :{" "}
                {(r.accessGranted ? unlocked : fieldsAllowed).map((f) => FIELD_LABEL[f]).join(", ")}
                . Every view is logged and visible to the patient.
              </p>
              {!r.accessGranted ? (
                <div className="space-y-2 rounded-xl bg-muted p-3">
                  <p className="flex items-center gap-2 text-[13px] font-semibold text-primary-deep">
                    <KeyRound className="h-4 w-4 text-primary" /> Ask the patient for this booking's
                    6-digit access code.
                  </p>
                  {r.accessLocked ? (
                    <p className="text-[13px] font-semibold text-destructive">
                      Locked after 3 wrong codes.
                    </p>
                  ) : (
                    <div className="flex gap-2">
                      <input
                        value={code}
                        onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                        inputMode="numeric"
                        placeholder="000000"
                        aria-label="Access code"
                        className="h-12 w-full rounded-xl bg-surface px-3 text-center font-display text-[20px] tracking-[0.4em]"
                      />
                      <button
                        onClick={() => {
                          let err: string | null = null;
                          act((s, p) => {
                            const res = tryAccessCode(s.requests, r.id, p, code);
                            err = res.error;
                            return { requests: res.list };
                          });
                          setMsg(err ? { ok: false, t: err } : { ok: true, t: "Code accepted." });
                          setCode("");
                        }}
                        className="press shrink-0 rounded-xl bg-primary px-4 text-[14px] font-semibold text-primary-foreground"
                      >
                        Unlock
                      </button>
                    </div>
                  )}
                  {!!r.accessAttempts && !r.accessLocked && (
                    <p className="text-[12px] text-muted-foreground">
                      {3 - r.accessAttempts} attempt(s) left.
                    </p>
                  )}
                </div>
              ) : info ? (
                unlocked.map((f) => (
                  <div key={f}>
                    <p className="text-[12px] font-semibold text-muted-foreground">
                      {FIELD_LABEL[f]}
                    </p>
                    <p className="text-[14px] text-foreground">{info[f]}</p>
                  </div>
                ))
              ) : (
                <PrimaryButton
                  tone="outline"
                  onClick={() =>
                    run((s, p) => {
                      const v = viewPatientInfo(r, p, s.records);
                      setInfo(v.data);
                      return { accessLog: [v.entry, ...s.accessLog] };
                    }, "Access recorded in the patient's log.")
                  }
                >
                  View patient information
                </PrimaryButton>
              )}
            </Card>
            {r.patientId && (
              <PrimaryButton
                tone="outline"
                onClick={() => {
                  startThread(
                    { id: pro.id, name: pro.name },
                    { id: r.patientId!, name: r.patientName },
                    `${r.service} · ${r.patientName}`,
                    r.id,
                  );
                  void nav({ to: "/pro/messages" });
                }}
              >
                Message patient
              </PrimaryButton>
            )}
          </>
        )}

        {r.status === "accepted" && mine && (
          <>
            <Card className="bg-primary-soft shadow-none">
              <p className="text-[13px] text-primary-deep">
                After the visit, mark it delivered. The request stays open until you submit service
                notes.
              </p>
            </Card>
            <PrimaryButton
              onClick={() =>
                run(
                  (s, p) => ({ requests: markDelivered(s.requests, r.id, p) }),
                  "Marked delivered. Please submit your service notes.",
                )
              }
            >
              Service delivered
            </PrimaryButton>
          </>
        )}

        {r.status === "notes_required" && mine && (
          <>
            <Card className="flex gap-3 bg-destructive-soft shadow-none">
              <AlertTriangle className="h-5 w-5 shrink-0 text-destructive" />
              <p className="text-[13px] font-medium text-destructive">
                This request cannot be closed until required service notes are submitted.
              </p>
            </Card>
            <SectionTitle>Service notes</SectionTitle>
            {noteForm}
            <PrimaryButton
              onClick={() =>
                run(
                  (s, p) => ({
                    requests: submitNotes(s.requests, r.id, p, form),
                    notices: tell(s, "Service completed — you can now rate it"),
                  }),
                  "Notes submitted. Request completed.",
                  () => setForm(empty),
                )
              }
            >
              Submit notes & complete
            </PrimaryButton>
          </>
        )}

        {latest && (
          <>
            <SectionTitle
              action={
                <span className="text-[13px] font-semibold text-primary">v{latest.version}</span>
              }
            >
              Service notes
            </SectionTitle>
            <Card className="space-y-2">
              {fields
                .filter(([k]) => latest[k])
                .map(([k, label]) => (
                  <div key={k}>
                    <p className="text-[12px] font-semibold text-muted-foreground">{label}</p>
                    <p className="text-[14px] text-foreground">{latest[k]}</p>
                  </div>
                ))}
              {latest.vitals && Object.keys(latest.vitals).length > 0 && (
                <p className="text-[13px] text-foreground">
                  Vitals:{" "}
                  {VITAL_FIELDS.filter(([k]) => latest.vitals?.[k] !== undefined)
                    .map(([k, l]) => `${l} ${latest.vitals?.[k]}`)
                    .join(" · ")}
                </p>
              )}
              {latest.doctor && (
                <p className="text-[13px] text-foreground">
                  Diagnosis: {latest.doctor.diagnosis} · Prescription: {latest.doctor.prescription}
                </p>
              )}
              {latest.rx?.map((x, i) => (
                <p key={i} className="text-[13px] text-foreground">
                  Rx: {x.medicine} {x.strength} · {x.dose} · {x.frequency} · {x.days} days
                </p>
              ))}
              {latest.flags?.map((f, i) => (
                <p key={i} className="flex gap-1 text-[12px] font-semibold text-destructive">
                  <Flag className="h-3.5 w-3.5" /> Flagged by {f.by}: {f.reason}
                </p>
              ))}
              <p className="flex items-center gap-1 pt-1 text-[12px] text-muted-foreground">
                <FileCheck2 className="h-4 w-4 text-success" />
                By {latest.submittedBy} · {fmtStamp(latest.submittedAt)}
                {latest.amendReason && ` · Amended: ${latest.amendReason}`}
              </p>
            </Card>
            {r.notes.length > 1 && (
              <p className="px-1 text-[12px] text-muted-foreground">
                {r.notes.length - 1} earlier version(s) kept in history.
              </p>
            )}
            {mine && !amending && (
              <PrimaryButton
                tone="outline"
                onClick={() => {
                  setForm({ ...latest, signed: false });
                  setAmending(true);
                }}
              >
                Amend notes
              </PrimaryButton>
            )}
            {mine && amending && (
              <>
                {noteForm}
                <input
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Reason for amendment (required)"
                  aria-label="Reason for amendment"
                  className="h-12 w-full rounded-xl bg-card px-3 text-[15px] shadow-card outline-none ring-primary focus:ring-2"
                />
                <PrimaryButton
                  onClick={() =>
                    run(
                      (s, p) => ({ requests: amendNotes(s.requests, r.id, p, form, reason) }),
                      "Amendment saved as a new version.",
                      () => {
                        setAmending(false);
                        setReason("");
                      },
                    )
                  }
                >
                  Save amendment
                </PrimaryButton>
              </>
            )}
          </>
        )}

        <SectionTitle>Activity log</SectionTitle>
        <Card className="space-y-2.5">
          {[...r.history].reverse().map((h, i) => (
            <div key={i} className="flex gap-2.5">
              <History className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
              <div>
                <p className="text-[14px] text-foreground">{h.action}</p>
                <p className="text-[12px] text-muted-foreground">
                  {h.by} · {fmtStamp(h.at)}
                </p>
              </div>
            </div>
          ))}
        </Card>
      </Screen>
    </>
  );
}
