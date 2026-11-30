import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Siren, Navigation, Check, Phone } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { AppHeader, Avatar, Card, Screen, SectionTitle } from "@/components/app/shell";
import { StatusMsg, useRun } from "@/components/app/panels";
import { DemoTag } from "@/components/app/doc-review";
import { useProState } from "@/lib/pro/store";
import { PATIENT_ID } from "@/lib/pro/seed";
import { auditEntry, notice, raiseIncident } from "@/lib/pro/platform";
import { roleLabel } from "@/lib/pro/rules";
import { meta } from "@/lib/meta";

export const Route = createFileRoute("/visit")({
  head: () =>
    meta(
      "Visit in progress",
      "Track your nurse live, follow the visit checklist and reach SOS instantly.",
    ),
  component: Visit,
});

const CHECKLIST: Record<string, string[]> = {
  "Wound dressing": [
    "Check blood pressure & pulse",
    "Clean and inspect wound",
    "Apply fresh dressing",
    "Submit notes to the Health Passport",
  ],
  Injection: [
    "Confirm identity and allergies",
    "Check vitals",
    "Give injection as prescribed",
    "Submit notes to the Health Passport",
  ],
  "Vitals check": [
    "Blood pressure & pulse",
    "Temperature & oxygen",
    "Blood sugar",
    "Submit notes to the Health Passport",
  ],
};
const DEFAULT_LIST = [
  "Confirm identity and consent",
  "Check vitals",
  "Provide the booked care",
  "Submit notes to the Health Passport",
];

function Visit() {
  const { requests, pros, patients } = useProState();
  const me = patients.find((p) => p.id === PATIENT_ID)!;
  const { msg, run } = useRun();
  // The visit screen follows the family's next active accepted booking.
  const r = requests
    .filter(
      (x) =>
        x.patientId === PATIENT_ID && (x.status === "accepted" || x.status === "notes_required"),
    )
    .sort((a, b) => `${a.date}${a.start}`.localeCompare(`${b.date}${b.start}`))[0];
  const pro = pros.find((p) => p.id === r?.assignedTo);
  const [tasks, setTasks] = useState(() =>
    (CHECKLIST[r?.service ?? ""] ?? DEFAULT_LIST).map((t, i) => ({ t, d: i === 0 })),
  );
  const sos = () =>
    run((s) => {
      const inc = raiseIncident(me.id, r?.patientName ?? me.name, r?.id);
      return {
        incidents: [inc, ...s.incidents],
        notices: [
          notice("admin", "SOS alert", `${inc.member}${r ? ` · ${r.service}` : ""}`, me.name),
          ...s.notices,
        ],
        audit: [
          auditEntry(me.name, "SOS raised", `${inc.member}${r ? ` · booking ${r.id}` : ""}`),
          ...s.audit,
        ],
      };
    }, "SOS sent to the HOMIGO CARE team (prototype). For an ambulance call 1122 now.");
  const done = tasks.filter((t) => t.d).length;
  return (
    <>
      <AppHeader
        title="Visit in progress"
        subtitle={r ? `${r.service} · ${r.patientName}` : "No active visit"}
      />
      <Screen>
        {!r && (
          <Card className="text-center">
            <p className="text-[14px] text-muted-foreground">
              No accepted visit right now. You can still use SOS below.
            </p>
            <Link to="/book" className="mt-2 block font-semibold text-primary">
              Book care
            </Link>
          </Card>
        )}
        <div className="relative h-64 overflow-hidden rounded-3xl bg-primary-soft shadow-card">
          <svg
            viewBox="0 0 360 260"
            className="absolute inset-0 h-full w-full"
            preserveAspectRatio="xMidYMid slice"
          >
            <g className="stroke-surface" strokeWidth="14" fill="none" strokeLinecap="round">
              <path d="M-10 60 H380" />
              <path d="M-10 170 H380" />
              <path d="M80 -10 V280" />
              <path d="M250 -10 V280" />
              <path d="M-10 250 L200 -10" />
            </g>
            <rect x="100" y="80" width="130" height="70" rx="10" className="fill-success-soft" />
            <path
              d="M80 220 V170 H250 V75"
              className="stroke-primary animate-route"
              strokeWidth="5"
              fill="none"
              strokeLinecap="round"
            />
          </svg>
          <div className="absolute left-[18%] top-[80%] -translate-x-1/2 -translate-y-1/2">
            <span className="animate-ping-dot absolute inset-0 rounded-full bg-primary/40" />
            <span className="relative grid h-9 w-9 place-items-center rounded-full bg-primary text-primary-foreground ring-4 ring-surface">
              <Navigation className="h-4 w-4" />
            </span>
          </div>
          <div className="absolute left-[70%] top-[27%] -translate-x-1/2 -translate-y-1/2 grid h-9 w-9 place-items-center rounded-full bg-accent font-bold text-accent-foreground ring-4 ring-surface text-[12px]">
            H
          </div>
          <div className="absolute left-3 right-3 top-3 flex items-center justify-between rounded-2xl bg-surface/95 px-4 py-3 backdrop-blur">
            <div>
              <p className="text-[12px] text-muted-foreground">
                Arriving in <DemoTag />
              </p>
              <p className="font-display text-[22px] font-bold text-primary-deep">7 min</p>
            </div>
            <p className="text-[13px] text-muted-foreground">2.1 km away</p>
          </div>
        </div>
        <Card className="flex items-center gap-3">
          <Avatar initials={pro?.initials ?? "?"} />
          <div className="min-w-0 flex-1">
            <p className="text-[16px] font-semibold text-primary-deep">
              {pro?.name ?? "Professional not assigned"}
            </p>
            <p className="text-[13px] text-muted-foreground">{pro ? roleLabel(pro.role) : "—"}</p>
          </div>
          <button
            aria-label="Call nurse"
            className="press grid h-11 w-11 place-items-center rounded-full bg-primary-soft text-primary"
          >
            <Phone className="h-5 w-5" />
          </button>
        </Card>
        <SectionTitle
          action={
            <span className="text-[13px] font-semibold text-primary">
              {done}/{tasks.length} done
            </span>
          }
        >
          Visit checklist
        </SectionTitle>
        <Card className="space-y-1 p-2">
          {tasks.map((t, i) => (
            <button
              key={t.t}
              onClick={() => setTasks(tasks.map((x, j) => (j === i ? { ...x, d: !x.d } : x)))}
              className="flex w-full items-center gap-3 rounded-xl px-2 py-3 text-left"
            >
              <span
                className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg transition ${t.d ? "bg-success text-primary-foreground" : "ring-2 ring-border"}`}
              >
                {t.d && <Check className="h-4 w-4" strokeWidth={3} />}
              </span>
              <span
                className={`text-[15px] ${t.d ? "text-muted-foreground line-through" : "text-foreground"}`}
              >
                {t.t}
              </span>
            </button>
          ))}
        </Card>
        <StatusMsg msg={msg} />
        <button
          onClick={sos}
          className="press sos-gradient animate-sos flex h-16 w-full items-center justify-center gap-3 rounded-2xl text-[18px] font-bold text-destructive-foreground"
        >
          <Siren className="h-6 w-6" /> SOS · Emergency
        </button>
        <p className="text-center text-[12px] text-muted-foreground">
          Prototype: SOS alerts the HOMIGO CARE admin team only and does not call emergency
          services. For an ambulance call 1122.
        </p>
      </Screen>
    </>
  );
}
