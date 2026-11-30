import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { Building2, Plus, Upload, ShieldAlert, Pencil } from "lucide-react";
import { AppHeader, Card, PrimaryButton, Screen, SectionTitle } from "@/components/app/shell";
import { Field, StatusMsg, inputCls, useRun } from "@/components/app/panels";
import { DocReviewCard, type DocReviewActions } from "@/components/app/doc-review";
import { meta } from "@/lib/meta";
import { useProState } from "@/lib/pro/store";
import { ADMIN } from "@/lib/pro/admin";
import { verificationLabel } from "@/lib/pro/labels";
import {
  auditEntry,
  decideFacility,
  facilityBlockers,
  saveFacility,
  type Facility,
  type FacilityInput,
  type FacilityKind,
} from "@/lib/pro/platform";
import { isDoctor, reviewDocIn, saveRegisterCheck } from "@/lib/pro/rules";
import { putBlob, newBlobId } from "@/lib/pro/blobs";

export const Route = createFileRoute("/admin/facilities")({
  head: () =>
    meta("Facilities", "Add clinics and hospitals, review their documents and link their doctors."),
  component: AdminFacilities,
});

const blank: FacilityInput = {
  kind: "clinic",
  name: "",
  area: "",
  hours: "",
  contact: "",
  about: "",
  services: [],
  doctorIds: [],
};

function AdminFacilities() {
  const { facilities, pros } = useProState();
  const [edit, setEdit] = useState<string | "new" | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [form, setForm] = useState<FacilityInput>(blank);
  const [svc, setSvc] = useState("");
  const { msg, setMsg, run } = useRun();
  const fileRef = useRef<HTMLInputElement>(null);
  const pendingDoc = useRef("");
  const doctors = pros.filter((p) => isDoctor(p.role) && p.verification === "approved");
  const f = facilities.find((x) => x.id === open);
  const patchF = (s: { facilities: Facility[] }, nf: Facility) =>
    s.facilities.map((x) => (x.id === nf.id ? nf : x));

  if (edit) {
    return (
      <>
        <AppHeader title={edit === "new" ? "Add facility" : "Edit facility"} />
        <Screen>
          <Card className="space-y-3">
            <Field label="Kind">
              <select
                value={form.kind}
                disabled={edit !== "new"}
                onChange={(e) => setForm({ ...form, kind: e.target.value as FacilityKind })}
                className={inputCls}
              >
                {(["clinic", "hospital", "lab", "pharmacy", "equipment"] as const).map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </Field>
            {(["name", "area", "hours", "contact"] as const).map((k) => (
              <Field
                key={k}
                label={
                  { name: "Name", area: "Area", hours: "Opening hours", contact: "Contact" }[k]
                }
              >
                <input
                  value={form[k]}
                  onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                  className={inputCls}
                />
              </Field>
            ))}
            <Field label="About">
              <textarea
                value={form.about}
                rows={3}
                onChange={(e) => setForm({ ...form, about: e.target.value })}
                className={`${inputCls} h-auto py-2`}
              />
            </Field>
            <Field label="Services">
              <div className="flex gap-2">
                <input value={svc} onChange={(e) => setSvc(e.target.value)} className={inputCls} />
                <button
                  onClick={() => {
                    if (svc.trim()) {
                      setForm({ ...form, services: [...form.services, svc.trim()] });
                      setSvc("");
                    }
                  }}
                  className="press shrink-0 rounded-xl bg-primary-soft px-3 text-primary"
                  aria-label="Add service"
                >
                  <Plus className="h-5 w-5" />
                </button>
              </div>
            </Field>
            <div className="flex flex-wrap gap-2">
              {form.services.map((s) => (
                <button
                  key={s}
                  onClick={() =>
                    setForm({ ...form, services: form.services.filter((x) => x !== s) })
                  }
                  className="rounded-full bg-muted px-3 py-1 text-[13px]"
                >
                  {s} ×
                </button>
              ))}
            </div>
            <p className="text-[13px] font-semibold text-primary-deep">Linked doctors</p>
            <div className="flex flex-wrap gap-2">
              {doctors.map((d) => {
                const on = form.doctorIds.includes(d.id);
                return (
                  <button
                    key={d.id}
                    onClick={() =>
                      setForm({
                        ...form,
                        doctorIds: on
                          ? form.doctorIds.filter((x) => x !== d.id)
                          : [...form.doctorIds, d.id],
                      })
                    }
                    className={`press rounded-full px-3 py-1.5 text-[13px] font-semibold ${on ? "bg-primary text-primary-foreground" : "bg-muted text-primary-deep"}`}
                  >
                    {d.name}
                  </button>
                );
              })}
            </div>
            <StatusMsg msg={msg} />
            <PrimaryButton
              tone="primary"
              onClick={() =>
                run(
                  (s) => ({
                    facilities: saveFacility(s.facilities, form, edit === "new" ? undefined : edit),
                    audit: [
                      auditEntry(
                        ADMIN.name,
                        edit === "new" ? "Facility added" : "Facility edited",
                        form.name,
                      ),
                      ...s.audit,
                    ],
                  }),
                  "Facility saved. Upload and review its documents next.",
                  () => setEdit(null),
                )
              }
            >
              Save facility
            </PrimaryButton>
            <button
              onClick={() => setEdit(null)}
              className="w-full py-2 text-[14px] font-semibold text-primary"
            >
              Cancel
            </button>
          </Card>
        </Screen>
      </>
    );
  }

  if (f) {
    const blockers = facilityBlockers(f);
    const regId = f.docs.find((d) => d.id === "hcc" || d.id === "drug" || d.id === "business")?.id;
    const actions: DocReviewActions = {
      approve: (docId, expiresAt) =>
        run(
          (s) => ({
            facilities: patchF(s, {
              ...f,
              docs: reviewDocIn(
                f.docs,
                docId,
                "approve",
                "",
                ADMIN.name,
                expiresAt ? { expiresAt } : {},
              ),
            }),
            audit: [
              auditEntry(ADMIN.name, "Facility document approved", `${f.name} · ${docId}`),
              ...s.audit,
            ],
          }),
          "Document approved.",
        ),
      reject: (docId, reason) =>
        run(
          (s) => ({
            facilities: patchF(s, {
              ...f,
              docs: reviewDocIn(f.docs, docId, "reject", reason, ADMIN.name),
            }),
            audit: [
              auditEntry(
                ADMIN.name,
                "Facility document rejected",
                `${f.name} · ${docId} — ${reason}`,
              ),
              ...s.audit,
            ],
          }),
          "Document rejected.",
        ),
      registerCheck: (docId, c) =>
        run(
          (s) => ({
            facilities: patchF(s, { ...f, docs: saveRegisterCheck(f.docs, docId, c, ADMIN.name) }),
            audit: [
              auditEntry(
                ADMIN.name,
                "Facility register check saved",
                `${f.name} · ${c.result}${c.live ? " · live" : " · demo"}`,
              ),
              ...s.audit,
            ],
          }),
          "Register check recorded.",
        ),
    };
    return (
      <>
        <AppHeader title={f.name} subtitle={`${f.kind} · ${verificationLabel[f.verification].t}`} />
        <Screen>
          <input
            ref={fileRef}
            type="file"
            accept="image/*,application/pdf"
            className="hidden"
            aria-label="Facility document"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              const id = newBlobId("fdoc");
              void putBlob(id, file).then(() =>
                run(
                  (s) => ({
                    facilities: patchF(s, {
                      ...f,
                      docs: f.docs.map((d) =>
                        d.id === pendingDoc.current
                          ? {
                              ...d,
                              status: "uploaded" as const,
                              fileName: file.name,
                              blobId: id,
                              uploadedAt: new Date().toISOString(),
                            }
                          : d,
                      ),
                    }),
                  }),
                  `${file.name} uploaded.`,
                ),
              );
            }}
          />
          <SectionTitle>Documents</SectionTitle>
          {f.docs.map((d) => (
            <div key={d.id} className="space-y-1">
              <DocReviewCard
                doc={d}
                registerSource={d.id === regId ? "HEALTHCARE_COMMISSION" : undefined}
                actions={actions}
                canDecide
              />
              {d.status !== "verified" && (
                <button
                  onClick={() => {
                    pendingDoc.current = d.id;
                    fileRef.current?.click();
                  }}
                  className="flex items-center gap-1 px-2 text-[13px] font-semibold text-primary"
                >
                  <Upload className="h-4 w-4" /> {d.status === "missing" ? "Upload" : "Replace"}{" "}
                  file
                </button>
              )}
            </div>
          ))}
          {blockers.length > 0 && f.verification !== "approved" && (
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
          <StatusMsg msg={msg} />
          {f.verification !== "approved" && (
            <div className="grid grid-cols-2 gap-2">
              <PrimaryButton
                tone="primary"
                disabled={blockers.length > 0}
                className="disabled:opacity-40"
                onClick={() =>
                  run(
                    (s) => ({
                      facilities: patchF(s, decideFacility(f, true, ADMIN.name)),
                      audit: [auditEntry(ADMIN.name, "Facility approved", f.name), ...s.audit],
                    }),
                    "Facility approved. It now shows on the patient side.",
                  )
                }
              >
                Approve
              </PrimaryButton>
              <PrimaryButton
                tone="danger"
                onClick={() =>
                  run(
                    (s) => ({
                      facilities: patchF(s, decideFacility(f, false, ADMIN.name)),
                      audit: [auditEntry(ADMIN.name, "Facility rejected", f.name), ...s.audit],
                    }),
                    "Facility rejected.",
                  )
                }
              >
                Reject
              </PrimaryButton>
            </div>
          )}
          <PrimaryButton
            tone="outline"
            onClick={() => {
              setForm({
                kind: f.kind,
                name: f.name,
                area: f.area,
                hours: f.hours,
                contact: f.contact,
                about: f.about,
                services: f.services,
                doctorIds: f.doctorIds,
              });
              setEdit(f.id);
            }}
          >
            <Pencil className="h-5 w-5" /> Edit details & doctors
          </PrimaryButton>
          <button
            onClick={() => {
              setOpen(null);
              setMsg(null);
            }}
            className="w-full py-2 text-[14px] font-semibold text-primary"
          >
            Back to facilities
          </button>
        </Screen>
      </>
    );
  }

  return (
    <>
      <AppHeader title="Facilities" subtitle="Clinics, hospitals and partners" />
      <Screen>
        <PrimaryButton
          onClick={() => {
            setForm(blank);
            setEdit("new");
            setMsg(null);
          }}
        >
          <Plus className="h-5 w-5" /> Add facility
        </PrimaryButton>
        <p className="px-1 text-[12px] text-muted-foreground">
          Real clinic and hospital details are entered here on the demo device and stay on this
          device.
        </p>
        <StatusMsg msg={msg} />
        {facilities.map((x) => {
          const v = verificationLabel[x.verification];
          return (
            <button
              key={x.id}
              onClick={() => {
                setOpen(x.id);
                setMsg(null);
              }}
              className="press block w-full text-start"
            >
              <Card className="grid grid-cols-[40px_minmax(0,1fr)_auto] items-center gap-3">
                <Building2 className="h-8 w-8 text-primary" />
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-semibold text-primary-deep">{x.name}</p>
                  <p className="truncate text-[12px] capitalize text-muted-foreground">
                    {x.kind} · {x.area} · {x.docs.filter((d) => d.status === "verified").length}/
                    {x.docs.length} docs
                  </p>
                </div>
                <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${v.tone}`}>
                  {v.t}
                </span>
              </Card>
            </button>
          );
        })}
      </Screen>
    </>
  );
}
