import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  Flag,
  FileCheck2,
  FlaskConical,
  FileText,
  Eye,
  ShieldCheck,
  TriangleAlert,
  Pill,
  Droplet,
  Phone,
} from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AppHeader, Card, PrimaryButton, Screen, SectionTitle } from "@/components/app/shell";
import { StatusMsg, inputCls, useRun } from "@/components/app/panels";
import { BlobImage } from "@/components/app/blob-view";
import { RxPrompt } from "@/components/app/rx-prompt";
import { meta } from "@/lib/meta";
import { useProState } from "@/lib/pro/store";
import { PATIENT_ID } from "@/lib/pro/seed";
import { fmtDate, fmtStamp } from "@/lib/pro/labels";
import { FIELD_LABEL, auditEntry, fileComplaint, notice } from "@/lib/pro/platform";
import { flagNote, roleLabel } from "@/lib/pro/rules";
import { useLang } from "@/lib/i18n";
import box from "@/assets/medicine-box.jpg";

export const Route = createFileRoute("/file")({
  head: () =>
    meta(
      "Health Passport",
      "Every visit note, lab result, vitals graph and record access for each family member.",
    ),
  component: FileScreen,
});

const TABS = ["Overview", "Visits", "Documents", "Vitals", "Access log"] as const;

function FileScreen() {
  const s = useProState();
  const { t } = useLang();
  const me = s.patients.find((p) => p.id === PATIENT_ID)!;
  const [m, setM] = useState(me.members[1] ?? me.name);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Overview");
  const [flagging, setFlagging] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const { msg, run } = useRun();
  const rec = s.records.find((r) => r.member === m);
  const visits = s.requests
    .filter((r) => r.patientId === me.id && r.patientName === m && r.notes.length)
    .sort((a, b) => `${b.date}${b.start}`.localeCompare(`${a.date}${a.start}`));
  const vitals = [...visits]
    .reverse()
    .map((r) => ({ r, v: r.notes.at(-1)?.vitals }))
    .filter((x) => x.v && Object.keys(x.v).length)
    .map(({ r, v }) => ({
      date: fmtDate(r.date),
      systolic: v?.bp ? Number(v.bp.split("/")[0]) || undefined : undefined,
      diastolic: v?.bp ? Number(v.bp.split("/")[1]) || undefined : undefined,
      sugar: v?.sugar,
      temp: v?.temp,
    }));
  const meds = s.reminders.filter((r) => r.patientId === me.id && r.member === m && r.active);
  const results = s.labResults.filter((r) => r.patientId === me.id && r.member === m);
  const rxDocs = visits.filter((r) => r.notes.at(-1)?.doctor || r.notes.at(-1)?.rx?.length);
  const log = s.accessLog.filter((a) => a.member === m);

  return (
    <>
      <AppHeader title="Health Passport" subtitle="Records shared only with your code">
        <div className="mt-4 flex gap-1 overflow-x-auto rounded-2xl bg-primary-deep/40 p-1">
          {me.members.map((x) => (
            <button
              key={x}
              onClick={() => setM(x)}
              className={`flex-1 shrink-0 rounded-xl px-2 py-2 text-[14px] font-semibold transition ${m === x ? "bg-surface text-primary-deep" : "text-primary-foreground/80"}`}
            >
              {x === me.name ? "Myself" : x.split(" ")[0]}
            </button>
          ))}
        </div>
      </AppHeader>
      <Screen>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          {TABS.map((x) => (
            <button
              key={x}
              onClick={() => setTab(x)}
              className={`press shrink-0 rounded-full px-4 py-2 text-[14px] font-semibold ${tab === x ? "bg-primary text-primary-foreground" : "bg-card text-primary-deep shadow-card"}`}
            >
              {t(x)}
            </button>
          ))}
        </div>
        <RxPrompt />
        <StatusMsg msg={msg} />

        {tab === "Overview" && (
          <>
            {rec?.criticalAlert && (
              <Card className="flex gap-3 bg-destructive-soft shadow-none">
                <TriangleAlert className="h-5 w-5 shrink-0 text-destructive" />
                <p className="text-[14px] font-semibold text-destructive">
                  {t("Critical alert")}: {rec.criticalAlert}
                </p>
              </Card>
            )}
            <Card className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-[12px] font-semibold text-muted-foreground">Health ID</p>
                <p className="font-display text-[15px] font-semibold text-primary-deep">
                  {rec?.healthId ?? "—"}
                </p>
              </div>
              <div>
                <p className="flex items-center gap-1 text-[12px] font-semibold text-muted-foreground">
                  <Droplet className="h-3.5 w-3.5" /> {t("Blood group")}
                </p>
                <p className="font-display text-[15px] font-semibold text-primary-deep">
                  {rec?.bloodGroup ?? "—"}
                </p>
              </div>
              <div className="col-span-2">
                <p className="text-[12px] font-semibold text-muted-foreground">{t("Allergies")}</p>
                <p className="text-[14px]">{rec?.allergies || "—"}</p>
              </div>
              <div className="col-span-2">
                <p className="text-[12px] font-semibold text-muted-foreground">{t("Conditions")}</p>
                <p className="text-[14px]">{rec?.conditions || "—"}</p>
              </div>
              <div className="col-span-2">
                <p className="flex items-center gap-1 text-[12px] font-semibold text-muted-foreground">
                  <Phone className="h-3.5 w-3.5" /> {t("Emergency contact")}
                </p>
                <p className="text-[14px]">{rec?.emergencyContact || "—"}</p>
              </div>
            </Card>
            <SectionTitle>{t("Current medications")}</SectionTitle>
            <Card className="space-y-2">
              {meds.length === 0 && (
                <p className="text-[14px] text-muted-foreground">
                  {rec?.medications || "No active reminders."}
                </p>
              )}
              {meds.map((r) => {
                const med = s.medicines.find((x) => x.id === r.medicineId);
                return (
                  <div
                    key={r.id}
                    className="grid grid-cols-[44px_minmax(0,1fr)] items-center gap-3"
                  >
                    <BlobImage
                      id={med?.photoBlobId}
                      fallback={box}
                      alt={`${med?.brand} box`}
                      className="h-11 w-11 rounded-lg object-cover"
                    />
                    <p className="min-w-0 text-[14px]">
                      <b>
                        {med?.brand} {med?.strength}
                      </b>{" "}
                      · {r.dose} · {r.times.join(", ")}
                    </p>
                  </div>
                );
              })}
              <Link
                to="/reminders"
                className="flex items-center gap-1 text-[13px] font-semibold text-primary"
              >
                <Pill className="h-4 w-4" /> {t("Today's medicines")}
              </Link>
            </Card>
            <p className="flex gap-1.5 px-1 text-[12px] text-muted-foreground">
              <ShieldCheck className="h-4 w-4 shrink-0 text-success" /> Professionals see these
              records only with your booking's access code, only the parts needed, and only while
              the booking is active.
            </p>
          </>
        )}

        {tab === "Visits" && (
          <>
            {visits.length === 0 && (
              <p className="py-6 text-center text-muted-foreground">No visit notes for {m} yet.</p>
            )}
            {visits.map((r) => {
              const n = r.notes.at(-1)!;
              return (
                <Card key={r.id} className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-[16px] font-semibold text-primary-deep">{r.service}</p>
                    <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[11px] font-semibold text-primary">
                      v{n.version}
                    </span>
                    {r.notes.length > 1 && (
                      <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-semibold text-accent">
                        Amended
                      </span>
                    )}
                  </div>
                  <p className="text-[12px] text-muted-foreground">
                    {n.submittedBy}
                    {n.role && ` · ${roleLabel(n.role)}`} · {fmtDate(r.date)} {r.start}
                  </p>
                  <p className="text-[14px]">
                    <b>Service:</b> {n.serviceDelivered}
                  </p>
                  <p className="text-[14px]">
                    <b>Observations:</b> {n.observations}
                  </p>
                  {n.procedures && (
                    <p className="text-[14px]">
                      <b>Procedures:</b> {n.procedures}
                    </p>
                  )}
                  {n.response && (
                    <p className="text-[14px]">
                      <b>Response:</b> {n.response}
                    </p>
                  )}
                  {n.medicines && (
                    <p className="text-[14px]">
                      <b>Medicines given:</b> {n.medicines}
                    </p>
                  )}
                  {n.vitals && Object.keys(n.vitals).length > 0 && (
                    <p className="text-[14px]">
                      <b>{t("Vitals")}:</b> {n.vitals.bp && `BP ${n.vitals.bp}`}{" "}
                      {n.vitals.pulse !== undefined && `· Pulse ${n.vitals.pulse}`}{" "}
                      {n.vitals.temp !== undefined && `· Temp ${n.vitals.temp}°F`}{" "}
                      {n.vitals.sugar !== undefined && `· Sugar ${n.vitals.sugar}`}{" "}
                      {n.vitals.spo2 !== undefined && `· SpO2 ${n.vitals.spo2}%`}
                    </p>
                  )}
                  {n.doctor && (
                    <p className="text-[14px]">
                      <b>Diagnosis:</b> {n.doctor.diagnosis} · <b>Prescription:</b>{" "}
                      {n.doctor.prescription}
                      {n.doctor.followUpDate && ` · Follow-up ${n.doctor.followUpDate}`}
                    </p>
                  )}
                  {n.followUp && (
                    <p className="text-[14px]">
                      <b>Follow-up:</b> {n.followUp}
                    </p>
                  )}
                  {n.flags?.map((f, i) => (
                    <p
                      key={i}
                      className="flex items-center gap-1 text-[12px] font-semibold text-destructive"
                    >
                      <Flag className="h-3.5 w-3.5" /> Flagged: {f.reason}
                    </p>
                  ))}
                  <p className="flex items-center gap-1 text-[12px] text-muted-foreground">
                    <FileCheck2 className="h-4 w-4 text-success" /> Signed ·{" "}
                    {fmtStamp(n.submittedAt)}
                  </p>
                  {flagging === r.id ? (
                    <div className="space-y-2">
                      <input
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder="What is wrong with this note?"
                        aria-label="Flag reason"
                        className={inputCls}
                      />
                      <PrimaryButton
                        tone="danger"
                        className="h-11"
                        onClick={() =>
                          run(
                            (st) => ({
                              requests: flagNote(st.requests, r.id, n.version, me.name, reason),
                              complaints: [
                                fileComplaint(
                                  me.id,
                                  me.name,
                                  `Note · ${r.service} · ${r.id}`,
                                  `Flagged note v${n.version}: ${reason}`,
                                ),
                                ...st.complaints,
                              ],
                              audit: [
                                auditEntry(
                                  me.name,
                                  "Note flagged by patient",
                                  `${r.service} · ${r.id} — ${reason}`,
                                ),
                                ...st.audit,
                              ],
                              notices: [
                                notice(
                                  "admin",
                                  "Note flagged",
                                  `${me.name}: ${reason.slice(0, 60)}`,
                                  me.name,
                                ),
                                ...st.notices,
                              ],
                            }),
                            "Note flagged. HOMIGO CARE admin will review it; the note is never silently edited.",
                            () => {
                              setFlagging(null);
                              setReason("");
                            },
                          )
                        }
                      >
                        Send flag
                      </PrimaryButton>
                    </div>
                  ) : (
                    <button
                      onClick={() => setFlagging(r.id)}
                      className="flex items-center gap-1 text-[13px] font-semibold text-destructive"
                    >
                      <Flag className="h-4 w-4" /> {t("Flag this note")}
                    </button>
                  )}
                </Card>
              );
            })}
          </>
        )}

        {tab === "Documents" && (
          <>
            {results.length === 0 && rxDocs.length === 0 && (
              <p className="py-6 text-center text-muted-foreground">
                No prescriptions or lab reports yet.
              </p>
            )}
            {results.map((r) => (
              <Card key={r.id} className="grid grid-cols-[40px_minmax(0,1fr)] items-center gap-3">
                <FlaskConical className="h-8 w-8 text-success" />
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold text-primary-deep">
                    Lab report · {r.test}
                  </p>
                  <p className="text-[14px]">{r.result}</p>
                  <p className="text-[12px] text-muted-foreground">{fmtStamp(r.at)}</p>
                </div>
              </Card>
            ))}
            {rxDocs.map((r) => {
              const n = r.notes.at(-1)!;
              return (
                <Card key={r.id} className="grid grid-cols-[40px_minmax(0,1fr)] items-center gap-3">
                  <FileText className="h-8 w-8 text-accent" />
                  <div className="min-w-0">
                    <p className="text-[15px] font-semibold text-primary-deep">
                      Prescription · {n.submittedBy}
                    </p>
                    <p className="text-[14px]">{n.doctor?.prescription}</p>
                    {n.rx?.map((x, i) => (
                      <p key={i} className="text-[13px]">
                        {x.medicine} {x.strength} · {x.dose} · {x.frequency} · {x.days} days
                      </p>
                    ))}
                    <p className="text-[12px] text-muted-foreground">{fmtDate(r.date)}</p>
                  </div>
                </Card>
              );
            })}
          </>
        )}

        {tab === "Vitals" && (
          <Card className="space-y-3">
            {vitals.length === 0 ? (
              <p className="text-[14px] text-muted-foreground">
                Vitals from visit notes will appear here as graphs.
              </p>
            ) : (
              (
                [
                  [
                    "Blood pressure (BP)",
                    [
                      ["systolic", "var(--color-primary)"],
                      ["diastolic", "var(--color-accent)"],
                    ],
                  ],
                  ["Sugar", [["sugar", "var(--color-success)"]]],
                  ["Temperature", [["temp", "var(--color-destructive)"]]],
                ] as const
              ).map(([label, lines]) => (
                <div key={label}>
                  <p className="text-[13px] font-semibold text-primary-deep">{t(label)}</p>
                  <div className="h-40 w-full" dir="ltr">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={vitals} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                        <XAxis dataKey="date" fontSize={11} />
                        <YAxis fontSize={11} domain={["auto", "auto"]} />
                        <Tooltip />
                        {lines.map(([k, c]) => (
                          <Line
                            key={k}
                            type="monotone"
                            dataKey={k}
                            stroke={c}
                            strokeWidth={2.5}
                            dot
                            connectNulls
                          />
                        ))}
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              ))
            )}
          </Card>
        )}

        {tab === "Access log" && (
          <Card className="space-y-2.5">
            {log.length === 0 && (
              <p className="text-[14px] text-muted-foreground">No one has viewed these records.</p>
            )}
            {log.map((a) => (
              <div key={a.id} className="flex gap-2.5">
                <Eye className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <div>
                  <p className="text-[14px]">
                    {a.by} ({a.byRole})
                  </p>
                  <p className="text-[12px] text-muted-foreground">
                    {a.fields.map((f) => FIELD_LABEL[f]).join(", ")} · {a.purpose} ·{" "}
                    {fmtStamp(a.at)}
                  </p>
                </div>
              </div>
            ))}
          </Card>
        )}
      </Screen>
    </>
  );
}
