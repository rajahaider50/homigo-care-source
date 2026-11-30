import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  IdCard,
  GraduationCap,
  Landmark,
  FileText,
  Upload,
  Check,
  BriefcaseBusiness,
  ListChecks,
  Info,
  Lock,
  Video,
  Circle,
  Square,
  RotateCcw,
  Camera,
  UserRound,
  Award,
} from "lucide-react";
import { AppHeader, Card, PrimaryButton, Screen, SectionTitle } from "@/components/app/shell";
import { Field, StatusMsg, inputCls, useRun } from "@/components/app/panels";
import { BlobPreview } from "@/components/app/blob-view";
import { meta } from "@/lib/meta";
import { useProState, act, updatePro, getState } from "@/lib/pro/store";
import { verificationLabel, ROLE_FIELDS } from "@/lib/pro/labels";
import { putBlob, newBlobId, blobsInMemoryOnly } from "@/lib/pro/blobs";
import { ROLE_SERVICES } from "@/lib/pro/platform";
import {
  ALL_ROLES,
  INTERVIEW_MAX_SEC,
  MAX_ATTEMPTS,
  PHASES,
  addEmployment,
  changeRole,
  checkInterviewDuration,
  interviewPrompt,
  needsInterview,
  phaseBlock,
  phaseOf,
  questionsFor,
  stepState,
  submitForReview,
  submitInterview,
  submitPhase,
  uploadDoc,
  roleLabel,
  type DocStatus,
  type ProRole,
} from "@/lib/pro/rules";

export const Route = createFileRoute("/upload")({
  head: () =>
    meta(
      "Get verified",
      "Role-specific professional onboarding: credentials, experience, 3-phase knowledge test, video interview and admin review.",
    ),
  component: UploadDocs,
});

const chip: Record<DocStatus, string> = {
  verified: "bg-success-soft text-success",
  checking: "bg-accent-soft text-accent",
  uploaded: "bg-primary-soft text-primary",
  missing: "bg-muted text-muted-foreground",
  rejected: "bg-destructive-soft text-destructive",
};
const icons: Record<string, typeof IdCard> = {
  cnic: IdCard,
  degree: GraduationCap,
  mbbs: GraduationCap,
  specDegree: GraduationCap,
  pnc: Landmark,
  pmdc: Landmark,
  photo: UserRound,
  studentId: IdCard,
};

const careTypes = (role: ProRole) => {
  const s = ROLE_SERVICES[role];
  return s.length ? s : ["Vitals check"];
};

function videoDuration(file: Blob): Promise<number> {
  return new Promise((resolve) => {
    const v = document.createElement("video");
    v.preload = "metadata";
    const url = URL.createObjectURL(file);
    v.onloadedmetadata = () => {
      // Recorded webm files can report Infinity until seeked to the end.
      if (v.duration === Infinity) {
        v.currentTime = 1e9;
        v.ontimeupdate = () => {
          v.ontimeupdate = null;
          resolve(v.duration);
          URL.revokeObjectURL(url);
        };
      } else {
        resolve(v.duration);
        URL.revokeObjectURL(url);
      }
    };
    v.onerror = () => resolve(NaN);
    v.src = url;
  });
}

function UploadDocs() {
  const { pro, skipCooldown } = useProState();
  const [tab, setTab] = useState(0);
  const { msg, setMsg, run } = useRun();
  const [job, setJob] = useState({ employer: "", position: "", years: "" });
  const fileRef = useRef<HTMLInputElement>(null);
  const pending = useRef<string>("");
  const s = stepState(pro);
  const interview = needsInterview(pro.role);
  const steps = [
    "Credentials",
    "Experience",
    "Knowledge test",
    ...(interview ? ["Interview"] : []),
    "Admin review",
  ];
  const done = [
    s.credentials,
    s.employment,
    s.assessment,
    ...(interview ? [s.interview] : []),
    pro.verification === "approved",
  ];
  const locked = pro.verification === "submitted" || pro.verification === "approved";
  const v = verificationLabel[pro.verification];

  const onFile = async (f: File) => {
    const id = newBlobId("doc");
    await putBlob(id, f);
    run(
      (_, p) => updatePro(uploadDoc(p, pending.current, f.name, id)),
      `${f.name} uploaded and stored on this device.`,
    );
  };

  const docsOf = (kind: "credential" | "employment") =>
    pro.docs
      .filter((d) => d.kind === kind)
      .map((d) => {
        const I = icons[d.id] ?? FileText;
        return (
          <Card key={d.id} className="space-y-2">
            <div className="grid grid-cols-[48px_minmax(0,1fr)_auto] items-center gap-3">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-primary-soft text-primary">
                <I className="h-6 w-6" />
              </span>
              <div className="min-w-0">
                <p className="text-[15px] font-semibold leading-tight text-primary-deep">
                  {d.name}
                  {d.optional && (
                    <span className="ms-1 text-[12px] font-normal text-muted-foreground">
                      (optional)
                    </span>
                  )}
                </p>
                <p className="truncate text-[13px] text-muted-foreground">
                  {d.fileName ?? d.issuer}
                </p>
              </div>
              {(d.status === "missing" || d.status === "rejected" || d.status === "uploaded") &&
              !locked ? (
                <button
                  onClick={() => {
                    pending.current = d.id;
                    fileRef.current?.click();
                  }}
                  className="press flex items-center gap-1 rounded-full bg-accent px-3 py-1.5 text-[13px] font-semibold text-accent-foreground"
                >
                  <Upload className="h-4 w-4" /> {d.status === "uploaded" ? "Replace" : "Upload"}
                </button>
              ) : (
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-semibold capitalize ${chip[d.status]}`}
                >
                  {d.status === "checking" ? (
                    <span className="h-2 w-2 animate-pulse rounded-full bg-accent" />
                  ) : (
                    <Check className="h-3.5 w-3.5" strokeWidth={3} />
                  )}
                  {d.status}
                </span>
              )}
            </div>
            {d.status === "rejected" && d.rejectReason && (
              <p className="rounded-xl bg-destructive-soft px-3 py-2 text-[12px] font-medium text-destructive">
                Rejected: {d.rejectReason}
              </p>
            )}
          </Card>
        );
      });

  return (
    <>
      <AppHeader title="Get verified" subtitle={`${roleLabel(pro.role)} · ${v.t}`}>
        <div
          className="mt-5 grid gap-1.5"
          style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}
        >
          {steps.map((st, i) => (
            <button
              key={st}
              onClick={() => i < steps.length - 1 && setTab(i)}
              className="text-start"
            >
              <div className="h-1.5 overflow-hidden rounded-full bg-primary-foreground/20">
                <div
                  className={`h-full rounded-full bg-accent transition-all ${done[i] ? "w-full" : tab === i ? "w-1/2" : "w-0"}`}
                />
              </div>
              <p
                className={`mt-1.5 text-[11px] font-medium ${tab === i || done[i] ? "text-primary-foreground" : "text-primary-foreground/60"}`}
              >
                {i + 1}. {st}
              </p>
            </button>
          ))}
        </div>
      </AppHeader>
      <Screen>
        <input
          ref={fileRef}
          type="file"
          accept="image/*,application/pdf"
          className="hidden"
          aria-label="Choose document file"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) void onFile(f);
          }}
        />

        <Card className={`flex gap-3 shadow-none ${v.tone}`}>
          <Info className="h-5 w-5 shrink-0" />
          <p className="text-[13px] font-medium">{pro.actionNeeded ?? v.d}</p>
        </Card>
        {blobsInMemoryOnly && (
          <p className="rounded-xl bg-accent-soft px-3 py-2 text-[12px] text-primary-deep">
            File storage is not available in this browser. Files are kept only until you close the
            app.
          </p>
        )}

        {tab === 0 && (
          <>
            <SectionTitle>Your role</SectionTitle>
            <Card className="space-y-2">
              <select
                value={pro.role}
                disabled={locked}
                aria-label="Professional role"
                onChange={(e) =>
                  run(
                    (_, p) => updatePro(changeRole(p, e.target.value as ProRole)),
                    "Role changed. Your document list was updated.",
                  )
                }
                className={inputCls}
              >
                {ALL_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {roleLabel(r)}
                  </option>
                ))}
              </select>
              <p className="text-[12px] text-muted-foreground">
                Each role has its own documents, services and profile. Services for this role:{" "}
                {ROLE_SERVICES[pro.role].join(", ")}.
              </p>
              {pro.role === "Student Nurse" && (
                <p className="rounded-xl bg-accent-soft px-3 py-2 text-[12px] font-medium text-primary-deep">
                  Student nurses go live only after every document is verified, provide supervised
                  services only, and are always shown as "Student Nurse (supervised)".
                </p>
              )}
            </Card>
            <RoleDetails locked={locked} />
            <SectionTitle>Step 1 · Credential documents</SectionTitle>
            <div className="space-y-3">{docsOf("credential")}</div>
            <p className="px-1 text-[12px] text-muted-foreground">
              Documents are checked one by one by the admin team with the issuing bodies. Uploading
              does not mean verified. Files stay on this device.
            </p>
            <PrimaryButton tone="primary" onClick={() => setTab(1)}>
              Next: experience
            </PrimaryButton>
          </>
        )}

        {tab === 1 && (
          <>
            <SectionTitle>Step 2 · Experience & affiliation</SectionTitle>
            {pro.employment.map((e, i) => (
              <Card key={i} className="flex items-center gap-3">
                <BriefcaseBusiness className="h-6 w-6 shrink-0 text-primary" />
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold text-primary-deep">{e.position}</p>
                  <p className="text-[13px] text-muted-foreground">
                    {e.employer} · {e.years} yrs
                  </p>
                </div>
              </Card>
            ))}
            {!locked && pro.role !== "Student Nurse" && (
              <Card className="space-y-2">
                {(["employer", "position", "years"] as const).map((k) => (
                  <input
                    key={k}
                    value={job[k]}
                    onChange={(e) => setJob({ ...job, [k]: e.target.value })}
                    inputMode={k === "years" ? "numeric" : undefined}
                    placeholder={
                      {
                        employer: "Hospital / clinic name",
                        position: "Your position",
                        years: "Years worked",
                      }[k]
                    }
                    aria-label={k}
                    className={inputCls}
                  />
                ))}
                <PrimaryButton
                  tone="outline"
                  onClick={() =>
                    run(
                      (_, p) =>
                        updatePro(
                          addEmployment(p, {
                            employer: job.employer,
                            position: job.position,
                            years: Number(job.years),
                          }),
                        ),
                      "Work history added.",
                      () => setJob({ employer: "", position: "", years: "" }),
                    )
                  }
                >
                  Add work history
                </PrimaryButton>
              </Card>
            )}
            <div className="space-y-3">{docsOf("employment")}</div>
            <PrimaryButton tone="primary" onClick={() => setTab(2)}>
              Next: knowledge test
            </PrimaryButton>
          </>
        )}

        {tab === 2 && <KnowledgeTest locked={locked} skipWait={skipCooldown} onMsg={setMsg} />}
        {tab === 3 && interview && <InterviewStep locked={locked} onMsg={setMsg} />}

        <StatusMsg msg={msg} />

        {!locked && (
          <PrimaryButton
            onClick={() =>
              run(
                (_, p) => updatePro(submitForReview(p)),
                "Submitted. The admin team will review each document.",
              )
            }
          >
            Submit for admin review
          </PrimaryButton>
        )}
      </Screen>
    </>
  );
}

function RoleDetails({ locked }: { locked: boolean }) {
  const { pro } = useProState();
  const fields = ROLE_FIELDS[pro.role];
  const [vals, setVals] = useState<Record<string, string>>(pro.roleDetails ?? {});
  const [aff, setAff] = useState(pro.affiliation?.name ?? "");
  const [cnic, setCnic] = useState("");
  const [reg, setReg] = useState(pro.registrationNo ?? "");
  const { msg, run } = useRun();
  useEffect(() => {
    setVals(pro.roleDetails ?? {});
  }, [pro.id, pro.role]); // eslint-disable-line react-hooks/exhaustive-deps
  if (locked) return null;
  return (
    <>
      <SectionTitle>Profile for this role</SectionTitle>
      <Card className="space-y-3">
        {fields.map(([k, label]) => (
          <Field key={k} label={label}>
            <input
              value={vals[k] ?? ""}
              onChange={(e) => setVals({ ...vals, [k]: e.target.value })}
              className={inputCls}
            />
          </Field>
        ))}
        <Field label="Current hospital / clinic">
          <input value={aff} onChange={(e) => setAff(e.target.value)} className={inputCls} />
        </Field>
        <Field label="Council / registration number">
          <input value={reg} onChange={(e) => setReg(e.target.value)} className={inputCls} />
        </Field>
        <Field label="CNIC number (always shown masked)">
          <input
            value={cnic}
            onChange={(e) => setCnic(e.target.value)}
            inputMode="numeric"
            placeholder={pro.cnic ? "Saved · enter again to change" : "13 digits"}
            className={inputCls}
            autoComplete="off"
          />
        </Field>
        <StatusMsg msg={msg} />
        <PrimaryButton
          tone="outline"
          onClick={() =>
            run(
              (_, p) =>
                updatePro({
                  ...p,
                  roleDetails: vals,
                  ...(aff.trim() ? { affiliation: { name: aff.trim() } } : {}),
                  ...(reg.trim() ? { registrationNo: reg.trim() } : {}),
                  ...(cnic.trim() ? { cnic: cnic.replace(/\D/g, "") } : {}),
                }),
              "Profile details saved.",
              () => setCnic(""),
            )
          }
        >
          Save profile details
        </PrimaryButton>
      </Card>
    </>
  );
}

function shuffle<T>(a: T[]) {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j]!, b[i]!];
  }
  return b;
}

function KnowledgeTest({
  locked,
  skipWait,
  onMsg,
}: {
  locked: boolean;
  skipWait: boolean;
  onMsg: (m: { ok: boolean; t: string }) => void;
}) {
  const { pro } = useProState();
  const [active, setActive] = useState<1 | 2 | 3 | null>(null);
  const [order, setOrder] = useState<ReturnType<typeof questionsFor>>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const start = (ph: 1 | 2 | 3) => {
    // Questions and options are shuffled for every attempt.
    setOrder(
      shuffle(questionsFor(pro.role, ph)).map(
        (q) => ({ ...q, order: shuffle(q.o.map((_, i) => i)) }) as typeof q & { order: number[] },
      ),
    );
    setAnswers({});
    setActive(ph);
  };
  return (
    <>
      <SectionTitle
        action={
          pro.assessment.badge && (
            <span className="flex items-center gap-1 text-[13px] font-semibold text-accent">
              <Award className="h-4 w-4" /> {pro.assessment.badge}
            </span>
          )
        }
      >
        Step 3 · Knowledge test
      </SectionTitle>
      <p className="px-1 text-[12px] text-muted-foreground">
        Three phases, unlocked one after another. {MAX_ATTEMPTS} attempts per phase; after a failed
        attempt there is a 7-day wait. This test is part of HOMIGO CARE onboarding review; it is not
        proof of clinical competence.
      </p>
      {PHASES.map((ph) => {
        const r = phaseOf(pro, ph.phase);
        const block = phaseBlock(pro, ph.phase, undefined, skipWait);
        const best = r.attempts.length ? Math.max(...r.attempts.map((a) => a.score)) : null;
        return (
          <Card key={ph.phase} className="space-y-2">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
              <div className="min-w-0">
                <p className="text-[15px] font-semibold text-primary-deep">
                  Phase {ph.phase} · {ph.title}
                </p>
                <p className="text-[12px] text-muted-foreground">
                  8 questions · pass mark {ph.pass * 100}% · attempts {r.attempts.length}/
                  {MAX_ATTEMPTS}
                  {best !== null && ` · best ${Math.round(best * 100)}%`}
                </p>
              </div>
              {r.passed ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2.5 py-1 text-[12px] font-semibold text-success">
                  <Check className="h-3.5 w-3.5" /> Passed
                </span>
              ) : block || locked ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-[12px] font-semibold text-muted-foreground">
                  <Lock className="h-3.5 w-3.5" /> Locked
                </span>
              ) : (
                <button
                  onClick={() => start(ph.phase)}
                  className="press rounded-full bg-primary px-3 py-1.5 text-[13px] font-semibold text-primary-foreground"
                >
                  Start
                </button>
              )}
            </div>
            {!r.passed && block && <p className="text-[12px] text-muted-foreground">{block}</p>}
          </Card>
        );
      })}
      {active && !locked && (
        <>
          <SectionTitle>Phase {active} questions</SectionTitle>
          {order.map((m, qi) => {
            const ord = (m as typeof m & { order: number[] }).order;
            return (
              <Card key={m.id} className="space-y-2">
                <p className="text-[15px] font-semibold text-primary-deep">
                  <ListChecks className="me-1 inline h-4 w-4 text-primary" />
                  {qi + 1}. {m.q}
                </p>
                {ord.map((oi) => (
                  <button
                    key={oi}
                    onClick={() => setAnswers({ ...answers, [m.id]: oi })}
                    className={`press w-full rounded-xl px-3 py-2.5 text-start text-[14px] ${answers[m.id] === oi ? "bg-primary-soft font-semibold text-primary ring-2 ring-primary" : "bg-muted text-foreground"}`}
                  >
                    {m.o[oi]}
                  </button>
                ))}
              </Card>
            );
          })}
          <PrimaryButton
            tone="outline"
            onClick={() => {
              const ph = active;
              const e = act((s, p) =>
                updatePro(submitPhase(p, ph, answers, { skipWait: s.skipCooldown })),
              );
              if (e) return onMsg({ ok: false, t: e });
              setActive(null);
              const saved = getState().pros.find((x) => x.id === pro.id);
              const r = saved ? phaseOf(saved, ph) : null;
              const score = Math.round((r?.attempts.at(-1)?.score ?? 0) * 100);
              onMsg(
                r?.passed
                  ? { ok: true, t: `Phase ${ph} passed with ${score}%.` }
                  : {
                      ok: false,
                      t: `Phase ${ph} not passed (${score}%). Next attempt after the waiting period.`,
                    },
              );
            }}
          >
            Submit phase {active}
          </PrimaryButton>
        </>
      )}
    </>
  );
}

function InterviewStep({
  locked,
  onMsg,
}: {
  locked: boolean;
  onMsg: (m: { ok: boolean; t: string }) => void;
}) {
  const { pro } = useProState();
  const types = careTypes(pro.role);
  const [care, setCare] = useState(pro.interview?.careType ?? types[0]!);
  const [draft, setDraft] = useState<{ blob: Blob; url: string; sec: number } | null>(null);
  const [rec, setRec] = useState<MediaRecorder | null>(null);
  const [secs, setSecs] = useState(0);
  const live = useRef<HTMLVideoElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const timer = useRef<number | null>(null);

  const takeFile = async (blob: Blob) => {
    const sec = await videoDuration(blob);
    try {
      checkInterviewDuration(sec);
    } catch (e) {
      return onMsg({ ok: false, t: (e as Error).message });
    }
    setDraft({ blob, url: URL.createObjectURL(blob), sec });
  };
  const startRec = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      if (live.current) {
        live.current.srcObject = stream;
        void live.current.play();
      }
      const r = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      r.ondataavailable = (e) => chunks.push(e.data);
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        if (timer.current) window.clearInterval(timer.current);
        void takeFile(new Blob(chunks, { type: r.mimeType || "video/webm" }));
        setRec(null);
      };
      r.start();
      setRec(r);
      setSecs(0);
      timer.current = window.setInterval(() => {
        setSecs((x) => {
          if (x + 1 >= INTERVIEW_MAX_SEC) r.stop();
          return x + 1;
        });
      }, 1000);
    } catch {
      onMsg({
        ok: false,
        t: "Camera not available. Use 'Upload a video' with your phone's camera app instead.",
      });
    }
  };

  return (
    <>
      <SectionTitle>Step 4 · Video interview</SectionTitle>
      <Card className="space-y-3">
        <Field label="Type of care to explain">
          <select
            value={care}
            onChange={(e) => setCare(e.target.value)}
            disabled={locked}
            className={inputCls}
          >
            {types.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
        <p className="rounded-xl bg-primary-soft px-3 py-2.5 text-[14px] font-medium text-primary-deep">
          <Video className="me-1 inline h-4 w-4" /> {interviewPrompt(care)}
        </p>
        <p className="text-[12px] text-muted-foreground">
          Between 20 seconds and 2 minutes. The admin team scores clarity, accuracy, empathy and
          professionalism.
        </p>
      </Card>
      {pro.interview && !draft && (
        <Card className="space-y-2">
          <p className="text-[14px] font-semibold text-primary-deep">
            Submitted · {pro.interview.careType} · {pro.interview.durationSec}s
          </p>
          <BlobPreview id={pro.interview.blobId || undefined} name="Interview video" />
          {pro.interview.review && <p className="text-[13px] text-success">Reviewed by admin.</p>}
        </Card>
      )}
      {!locked && (
        <>
          <video
            ref={live}
            muted
            playsInline
            className={`w-full rounded-2xl bg-black ${rec ? "" : "hidden"}`}
          />
          {rec ? (
            <PrimaryButton tone="danger" onClick={() => rec.stop()}>
              <Square className="h-5 w-5 fill-current" /> Stop recording · {secs}s /{" "}
              {INTERVIEW_MAX_SEC}s
            </PrimaryButton>
          ) : draft ? (
            <Card className="space-y-3">
              <video src={draft.url} controls playsInline className="w-full rounded-xl bg-black" />
              <p className="text-[13px] text-muted-foreground">
                Length {Math.round(draft.sec)} seconds. Watch it, then submit or record again.
              </p>
              <div className="grid grid-cols-2 gap-2">
                <PrimaryButton tone="outline" onClick={() => setDraft(null)}>
                  <RotateCcw className="h-5 w-5" /> Re-record
                </PrimaryButton>
                <PrimaryButton
                  tone="primary"
                  onClick={() => {
                    const id = newBlobId("vid");
                    void putBlob(id, draft.blob).then(() => {
                      const e = act((_, p) =>
                        updatePro(
                          submitInterview(p, {
                            careType: care,
                            blobId: id,
                            durationSec: draft.sec,
                          }),
                        ),
                      );
                      onMsg(e ? { ok: false, t: e } : { ok: true, t: "Interview saved." });
                      if (!e) setDraft(null);
                    });
                  }}
                >
                  Submit video
                </PrimaryButton>
              </div>
            </Card>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <PrimaryButton tone="primary" onClick={() => void startRec()}>
                <Circle className="h-5 w-5 fill-destructive text-destructive" /> Record
              </PrimaryButton>
              <PrimaryButton tone="outline" onClick={() => fileRef.current?.click()}>
                <Camera className="h-5 w-5" /> Upload a video
              </PrimaryButton>
            </div>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="video/*"
            capture="user"
            className="hidden"
            aria-label="Choose interview video"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) void takeFile(f);
            }}
          />
        </>
      )}
    </>
  );
}
