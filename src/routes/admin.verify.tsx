import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  Check,
  BriefcaseBusiness,
  ListChecks,
  Award,
  Video,
  Clock,
  ShieldAlert,
} from "lucide-react";
import {
  AppHeader,
  Avatar,
  Card,
  PrimaryButton,
  Screen,
  SectionTitle,
} from "@/components/app/shell";
import { StatusMsg, inputCls, useRun } from "@/components/app/panels";
import { DocReviewCard, type DocReviewActions } from "@/components/app/doc-review";
import { BlobPreview } from "@/components/app/blob-view";
import { meta } from "@/lib/meta";
import { useProState, updatePro } from "@/lib/pro/store";
import { verificationLabel, fmtStamp } from "@/lib/pro/labels";
import { ADMIN } from "@/lib/pro/admin";
import {
  ROLE_SERVICES,
  adminDecide,
  auditEntry,
  notice,
  maskCnic,
  type Decision,
} from "@/lib/pro/platform";
import {
  PHASES,
  REGISTER_DOC,
  approvalBlockers,
  needsInterview,
  phaseOf,
  reviewDocIn,
  reviewInterview,
  roleLabel,
  saveRegisterCheck,
  type Professional,
} from "@/lib/pro/rules";

export const Route = createFileRoute("/admin/verify")({
  head: () =>
    meta(
      "Verification queue",
      "Review each document, record register checks, scores and interviews before approving professionals.",
    ),
  component: Admin,
});

const ORDER = ["submitted", "more_info", "in_progress", "not_started", "approved", "rejected"];

/** v3.0 waiting bands: green under 24 h, amber 24–72 h, red over 72 h. */
function waitBand(p: Professional) {
  if (p.verification !== "submitted" || !p.submittedAt) return null;
  const h = (Date.now() - Date.parse(p.submittedAt)) / 36e5;
  const tone =
    h < 24
      ? "bg-success-soft text-success"
      : h <= 72
        ? "bg-accent-soft text-accent"
        : "bg-destructive-soft text-destructive";
  return { h, tone, label: h < 1 ? "< 1 h" : `${Math.floor(h)} h` };
}

function Admin() {
  const { pros, services } = useProState();
  const [open, setOpen] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [rub, setRub] = useState({
    clarity: 0,
    accuracy: 0,
    empathy: 0,
    professionalism: 0,
    note: "",
  });
  const { msg, setMsg, run } = useRun();
  const p = pros.find((x) => x.id === open);
  const sorted = [...pros].sort((a, b) => {
    const o = ORDER.indexOf(a.verification) - ORDER.indexOf(b.verification);
    if (o) return o;
    return (a.submittedAt ?? "z").localeCompare(b.submittedAt ?? "z");
  });

  if (p) {
    const v = verificationLabel[p.verification];
    const blockers = approvalBlockers(p);
    const reg = REGISTER_DOC[p.role];
    const canDecide = p.verification === "submitted";
    const log =
      (action: string, context: string) => (s: { audit: ReturnType<typeof auditEntry>[] }) => [
        auditEntry(ADMIN.name, action, context),
        ...s.audit,
      ];
    const actions: DocReviewActions = {
      approve: (docId, expiresAt) =>
        run(
          (s) => ({
            ...updatePro({
              ...p,
              docs: reviewDocIn(
                p.docs,
                docId,
                "approve",
                "",
                ADMIN.name,
                expiresAt ? { expiresAt } : {},
              ),
            }),
            audit: log(
              "Document approved",
              `${p.name} · ${p.docs.find((d) => d.id === docId)?.name}`,
            )(s),
          }),
          "Document approved.",
        ),
      reject: (docId, reason) =>
        run(
          (s) => ({
            ...updatePro({ ...p, docs: reviewDocIn(p.docs, docId, "reject", reason, ADMIN.name) }),
            audit: log(
              "Document rejected",
              `${p.name} · ${p.docs.find((d) => d.id === docId)?.name} — ${reason}`,
            )(s),
            notices: [
              notice(
                p.id,
                "Document rejected",
                `${p.docs.find((d) => d.id === docId)?.name}: ${reason}`,
                "Admin",
              ),
              ...s.notices,
            ],
          }),
          "Document rejected. The applicant was told why.",
        ),
      registerCheck: (docId, c) =>
        run(
          (s) => ({
            ...updatePro({ ...p, docs: saveRegisterCheck(p.docs, docId, c, ADMIN.name) }),
            audit: log(
              "Register check saved",
              `${p.name} · ${c.source} · ${c.result === "match" ? "match" : "no match"}${c.live ? " · live lookup" : " · demo"}`,
            )(s),
          }),
          "Register check recorded.",
        ),
    };
    const decide = (d: Decision, label: string) =>
      run(
        (s) => ({
          ...updatePro(adminDecide(p, d, note, picked, ADMIN.name)),
          notices: [
            notice(
              p.id,
              `Verification: ${label}`,
              note || "Your application was reviewed.",
              "Admin",
            ),
            ...s.notices,
          ],
          audit: [
            auditEntry(ADMIN.name, `Verification ${label}`, `${p.name}${note ? ` — ${note}` : ""}`),
            ...s.audit,
          ],
        }),
        `${p.name}: ${label}. The professional has been notified.`,
        () => setNote(""),
      );
    return (
      <>
        <AppHeader title={p.name} subtitle={`${roleLabel(p.role)} · ${v.t}`} />
        <Screen>
          <Card className="grid grid-cols-2 gap-2 text-[13px]">
            <p className="text-muted-foreground">CNIC</p>
            <p className="font-semibold text-primary-deep">{maskCnic(p.cnic)}</p>
            <p className="text-muted-foreground">Registration no.</p>
            <p className="font-semibold text-primary-deep">
              {p.registrationNo ? `••••${p.registrationNo.slice(-3)}` : "—"}
            </p>
            <p className="text-muted-foreground">Affiliation</p>
            <p className="font-semibold text-primary-deep">{p.affiliation?.name ?? "—"}</p>
          </Card>

          <SectionTitle>1 · Documents</SectionTitle>
          {p.docs.map((d) => (
            <DocReviewCard
              key={d.id}
              doc={d}
              registerSource={d.id === reg.docId ? reg.source : undefined}
              actions={actions}
              canDecide={canDecide}
            />
          ))}

          <SectionTitle>2 · Experience & affiliation</SectionTitle>
          <Card className="space-y-2">
            {p.employment.length === 0 && (
              <p className="text-[14px] text-muted-foreground">No work history added.</p>
            )}
            {p.employment.map((e, i) => (
              <p key={i} className="flex items-center gap-2 text-[14px]">
                <BriefcaseBusiness className="h-4 w-4 shrink-0 text-primary" />
                {e.position} · {e.employer} · {e.years} yrs
              </p>
            ))}
            {Object.entries(p.roleDetails ?? {}).map(([k, val]) => (
              <p key={k} className="text-[13px] text-muted-foreground">
                {k}: <span className="text-foreground">{val}</span>
              </p>
            ))}
          </Card>

          <SectionTitle>3 · Knowledge test</SectionTitle>
          <Card className="space-y-2">
            {PHASES.map((ph) => {
              const r = phaseOf(p, ph.phase);
              return (
                <p key={ph.phase} className="flex items-center gap-2 text-[14px]">
                  <ListChecks className="h-4 w-4 shrink-0 text-primary" />
                  Phase {ph.phase} ·{" "}
                  {r.attempts.map((a) => `${Math.round(a.score * 100)}%`).join(", ") || "not taken"}
                  {r.passed && <Check className="h-4 w-4 text-success" />}
                </p>
              );
            })}
            {p.assessment.badge && (
              <p className="flex items-center gap-2 text-[14px] font-semibold text-accent">
                <Award className="h-4 w-4" /> {p.assessment.badge}
              </p>
            )}
            <p className="text-[12px] text-muted-foreground">
              An MCQ score supports the review; it is not proof of clinical competence.
            </p>
          </Card>

          {needsInterview(p.role) && (
            <>
              <SectionTitle>4 · Video interview</SectionTitle>
              <Card className="space-y-3">
                {!p.interview ? (
                  <p className="text-[14px] text-muted-foreground">No interview submitted.</p>
                ) : (
                  <>
                    <p className="flex items-center gap-2 text-[14px] text-primary-deep">
                      <Video className="h-4 w-4 text-primary" /> {p.interview.careType} ·{" "}
                      {p.interview.durationSec}s
                    </p>
                    <p className="text-[12px] text-muted-foreground">{p.interview.prompt}</p>
                    <BlobPreview id={p.interview.blobId || undefined} name="Interview video" />
                    {p.interview.review ? (
                      <p className="text-[13px] text-success">
                        Scored: clarity {p.interview.review.clarity}, accuracy{" "}
                        {p.interview.review.accuracy}, empathy {p.interview.review.empathy},
                        professionalism {p.interview.review.professionalism} ·{" "}
                        {p.interview.review.by} · {fmtStamp(p.interview.review.at)}
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {(["clarity", "accuracy", "empathy", "professionalism"] as const).map(
                          (k) => (
                            <div
                              key={k}
                              className="grid grid-cols-[110px_minmax(0,1fr)] items-center gap-2"
                            >
                              <span className="text-[13px] capitalize text-foreground">{k}</span>
                              <div className="grid grid-cols-5 gap-1">
                                {[1, 2, 3, 4, 5].map((n) => (
                                  <button
                                    key={n}
                                    onClick={() => setRub({ ...rub, [k]: n })}
                                    className={`press h-9 rounded-lg text-[13px] font-semibold ${rub[k] === n ? "bg-primary text-primary-foreground" : "bg-muted text-primary-deep"}`}
                                  >
                                    {n}
                                  </button>
                                ))}
                              </div>
                            </div>
                          ),
                        )}
                        <input
                          value={rub.note}
                          onChange={(e) => setRub({ ...rub, note: e.target.value })}
                          placeholder="Reviewer note"
                          aria-label="Interview note"
                          className={inputCls}
                        />
                        <PrimaryButton
                          tone="outline"
                          onClick={() =>
                            run(
                              (s) => ({
                                ...updatePro(reviewInterview(p, { ...rub, by: ADMIN.name })),
                                audit: [
                                  auditEntry(
                                    ADMIN.name,
                                    "Interview scored",
                                    `${p.name} · ${rub.clarity}/${rub.accuracy}/${rub.empathy}/${rub.professionalism}`,
                                  ),
                                  ...s.audit,
                                ],
                              }),
                              "Interview scored.",
                            )
                          }
                        >
                          Save interview score
                        </PrimaryButton>
                      </div>
                    )}
                  </>
                )}
              </Card>
            </>
          )}

          <SectionTitle>{needsInterview(p.role) ? "5" : "4"} · Decision</SectionTitle>
          {p.reviewedBy && (
            <p className="px-1 text-[12px] text-muted-foreground">
              Last decision by {p.reviewedBy} · {p.reviewedAt && fmtStamp(p.reviewedAt)}
              {p.reviewNote && ` · "${p.reviewNote}"`}
            </p>
          )}
          {canDecide ? (
            <>
              <div className="flex flex-wrap gap-2">
                {services
                  .filter((s) => ROLE_SERVICES[p.role].includes(s.name))
                  .map((s) => (
                    <button
                      key={s.name}
                      onClick={() =>
                        setPicked(
                          picked.includes(s.name)
                            ? picked.filter((x) => x !== s.name)
                            : [...picked, s.name],
                        )
                      }
                      className={`press flex items-center gap-1 rounded-full px-3 py-1.5 text-[13px] font-semibold ${picked.includes(s.name) ? "bg-primary text-primary-foreground" : "bg-card text-primary-deep shadow-card"}`}
                    >
                      {picked.includes(s.name) && <Check className="h-3.5 w-3.5" />}
                      {s.name}
                    </button>
                  ))}
              </div>
              {blockers.length > 0 && (
                <Card className="space-y-1 bg-destructive-soft shadow-none">
                  <p className="flex items-center gap-2 text-[13px] font-semibold text-destructive">
                    <ShieldAlert className="h-4 w-4" /> Approve is disabled until:
                  </p>
                  {blockers.map((b) => (
                    <p key={b} className="text-[13px] text-destructive">
                      • {b}
                    </p>
                  ))}
                </Card>
              )}
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={2}
                placeholder="Review note (required for request more / reject). Internal notes are never shown publicly."
                aria-label="Review note"
                className={`${inputCls} h-auto py-2`}
              />
              <StatusMsg msg={msg} />
              <PrimaryButton
                tone="primary"
                disabled={blockers.length > 0}
                className="disabled:opacity-40"
                onClick={() => decide("approve", "approved")}
              >
                Approve
              </PrimaryButton>
              <div className="grid grid-cols-2 gap-3">
                <PrimaryButton
                  tone="outline"
                  onClick={() => decide("more_info", "more information needed")}
                >
                  Request more
                </PrimaryButton>
                <PrimaryButton tone="danger" onClick={() => decide("reject", "not approved")}>
                  Reject
                </PrimaryButton>
              </div>
            </>
          ) : (
            <>
              <StatusMsg msg={msg} />
              <Card className="bg-muted shadow-none">
                <p className="text-[13px] text-muted-foreground">
                  Decisions are possible once the applicant submits every step for review.
                </p>
              </Card>
            </>
          )}
          <button
            onClick={() => {
              setOpen(null);
              setMsg(null);
            }}
            className="w-full py-2 text-[14px] font-semibold text-primary"
          >
            Back to queue
          </button>
        </Screen>
      </>
    );
  }
  return (
    <>
      <AppHeader
        title="Verification queue"
        subtitle={`${pros.filter((x) => x.verification === "submitted").length} waiting for review`}
      />
      <Screen>
        <p className="flex flex-wrap gap-2 px-1 text-[12px] text-muted-foreground">
          <Clock className="h-4 w-4" /> Waiting:
          <span className="rounded-full bg-success-soft px-2 text-success">under 24 h</span>
          <span className="rounded-full bg-accent-soft px-2 text-accent">24–72 h</span>
          <span className="rounded-full bg-destructive-soft px-2 text-destructive">over 72 h</span>
        </p>
        {sorted.map((x) => {
          const v = verificationLabel[x.verification];
          const band = waitBand(x);
          return (
            <button
              key={x.id}
              onClick={() => {
                setOpen(x.id);
                setPicked(ROLE_SERVICES[x.role]);
                setRub({ clarity: 0, accuracy: 0, empathy: 0, professionalism: 0, note: "" });
                setMsg(null);
              }}
              className="press block w-full text-start"
            >
              <Card className="grid grid-cols-[48px_minmax(0,1fr)_auto] items-center gap-3">
                <Avatar initials={x.initials} />
                <div className="min-w-0">
                  <p className="truncate text-[16px] font-semibold text-primary-deep">{x.name}</p>
                  <p className="truncate text-[13px] text-muted-foreground">
                    {roleLabel(x.role)} · {x.docs.filter((d) => d.status === "verified").length}/
                    {x.docs.length} verified
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${v.tone}`}>
                    {v.t}
                  </span>
                  {band && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${band.tone}`}
                    >
                      {band.label}
                    </span>
                  )}
                </div>
              </Card>
            </button>
          );
        })}
      </Screen>
    </>
  );
}
