import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { ArrowRight, Pill, Upload } from "lucide-react";
import { AppHeader, Card, PrimaryButton, Screen, SectionTitle } from "@/components/app/shell";
import { Field, StatusMsg, inputCls, useRun } from "@/components/app/panels";
import { OrderSteps, fmtRs } from "@/components/app/order-bits";
import { meta } from "@/lib/meta";
import { useProState } from "@/lib/pro/store";
import { ADMIN } from "@/lib/pro/admin";
import {
  ORDER_FLOW,
  ORDER_LABEL,
  addLabResult,
  advanceOrder,
  auditEntry,
  notice,
  orderTotal,
  uid,
} from "@/lib/pro/platform";
import { ProRuleError } from "@/lib/pro/rules";
import { putBlob, newBlobId } from "@/lib/pro/blobs";
import type { MedForm, Medicine } from "@/lib/pro/medication";

export const Route = createFileRoute("/admin/orders")({
  head: () =>
    meta(
      "Orders & medicines",
      "Move lab, pharmacy and equipment orders forward, enter lab results and add medicines with box photos.",
    ),
  component: AdminOrders,
});

function AdminOrders() {
  const { orders, labResults } = useProState();
  const { msg, run } = useRun();
  const [result, setResult] = useState<Record<string, string>>({});
  const [med, setMed] = useState({
    brand: "",
    generic: "",
    strength: "",
    form: "tablet" as MedForm,
    usedEn: "",
    usedUr: "",
    howEn: "",
    howUr: "",
    price: "",
    rx: false,
  });
  const [photo, setPhoto] = useState<File | null>(null);
  const photoRef = useRef<HTMLInputElement>(null);
  return (
    <>
      <AppHeader
        title="Orders & medicines"
        subtitle={`${orders.filter((o) => o.status !== "delivered" && o.status !== "cancelled").length} open orders`}
      />
      <Screen>
        <StatusMsg msg={msg} />
        <SectionTitle>Orders (demo controls)</SectionTitle>
        {orders.length === 0 && (
          <p className="px-1 text-[14px] text-muted-foreground">No orders yet.</p>
        )}
        {orders.map((o) => {
          const i = ORDER_FLOW.indexOf(o.status);
          const next = i >= 0 && i < ORDER_FLOW.length - 1 ? ORDER_FLOW[i + 1]! : null;
          const has = labResults.filter((r) => r.orderId === o.id);
          return (
            <Card key={o.id} className="space-y-3">
              <p className="text-[15px] font-semibold text-primary-deep">
                {o.items.map((x) => `${x.name}${x.qty > 1 ? ` ×${x.qty}` : ""}`).join(", ")}
              </p>
              <p className="text-[12px] capitalize text-muted-foreground">
                {o.kind} · {o.member} · {fmtRs(orderTotal(o))}
                {o.prescriptionRef &&
                  ` · prescription: ${o.prescriptionRef.startsWith("note:") ? "Homigo doctor note" : "uploaded"}`}
              </p>
              <OrderSteps o={o} />
              {next && (
                <PrimaryButton
                  tone="outline"
                  className="h-11"
                  onClick={() =>
                    run(
                      (s) => ({
                        orders: advanceOrder(s.orders, o.id, ADMIN.name),
                        notices: [
                          notice(
                            o.patientId,
                            `Order update: ${ORDER_LABEL[o.kind][next]}`,
                            o.items.map((x) => x.name).join(", "),
                            "HOMIGO CARE",
                          ),
                          ...s.notices,
                        ],
                        audit: [
                          auditEntry(
                            ADMIN.name,
                            `Order ${ORDER_LABEL[o.kind][next]}`,
                            `${o.kind} · ${o.member}`,
                          ),
                          ...s.audit,
                        ],
                      }),
                      `Moved to ${ORDER_LABEL[o.kind][next]}. Patient notified.`,
                    )
                  }
                >
                  <ArrowRight className="h-4 w-4 rtl:rotate-180" /> Mark {ORDER_LABEL[o.kind][next]}
                </PrimaryButton>
              )}
              {o.kind === "lab" &&
                o.status === "delivered" &&
                o.items
                  .filter((x) => !has.some((r) => r.test === x.name))
                  .map((x) => (
                    <div key={x.name} className="flex gap-2">
                      <input
                        value={result[`${o.id}|${x.name}`] ?? ""}
                        onChange={(e) =>
                          setResult({ ...result, [`${o.id}|${x.name}`]: e.target.value })
                        }
                        placeholder={`${x.name} result`}
                        aria-label={`${x.name} result`}
                        className={inputCls}
                      />
                      <button
                        onClick={() =>
                          run(
                            (s) => ({
                              labResults: [
                                addLabResult(o, x.name, result[`${o.id}|${x.name}`] ?? ""),
                                ...s.labResults,
                              ],
                              notices: [
                                notice(
                                  o.patientId,
                                  "Lab result ready",
                                  `${x.name} for ${o.member}`,
                                  "HOMIGO CARE",
                                ),
                                ...s.notices,
                              ],
                            }),
                            "Result saved to the patient's Health Passport.",
                          )
                        }
                        className="press shrink-0 rounded-xl bg-primary px-3 text-[13px] font-semibold text-primary-foreground"
                      >
                        Save
                      </button>
                    </div>
                  ))}
            </Card>
          );
        })}

        <SectionTitle>Add medicine (with real box photo)</SectionTitle>
        <Card className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            {(["brand", "generic", "strength", "price"] as const).map((k) => (
              <Field
                key={k}
                label={
                  { brand: "Brand", generic: "Generic", strength: "Strength", price: "Price (Rs)" }[
                    k
                  ]
                }
              >
                <input
                  value={med[k]}
                  inputMode={k === "price" ? "numeric" : undefined}
                  onChange={(e) => setMed({ ...med, [k]: e.target.value })}
                  className={inputCls}
                />
              </Field>
            ))}
          </div>
          <Field label="Form">
            <select
              value={med.form}
              onChange={(e) => setMed({ ...med, form: e.target.value as MedForm })}
              className={inputCls}
            >
              {(
                ["tablet", "capsule", "syrup", "injection", "drops", "inhaler", "other"] as const
              ).map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
          </Field>
          <Field label="Used for (English)">
            <input
              value={med.usedEn}
              onChange={(e) => setMed({ ...med, usedEn: e.target.value })}
              className={inputCls}
            />
          </Field>
          <Field label="Used for (Urdu)">
            <input
              dir="rtl"
              value={med.usedUr}
              onChange={(e) => setMed({ ...med, usedUr: e.target.value })}
              className={inputCls}
            />
          </Field>
          <Field label="How to take (English)">
            <input
              value={med.howEn}
              onChange={(e) => setMed({ ...med, howEn: e.target.value })}
              className={inputCls}
            />
          </Field>
          <Field label="How to take (Urdu)">
            <input
              dir="rtl"
              value={med.howUr}
              onChange={(e) => setMed({ ...med, howUr: e.target.value })}
              className={inputCls}
            />
          </Field>
          <label className="flex items-center gap-2 text-[14px]">
            <input
              type="checkbox"
              checked={med.rx}
              onChange={(e) => setMed({ ...med, rx: e.target.checked })}
              className="h-4 w-4"
            />{" "}
            Prescription only
          </label>
          <button
            onClick={() => photoRef.current?.click()}
            className="press flex items-center gap-2 text-[14px] font-semibold text-primary"
          >
            <Upload className="h-4 w-4" /> {photo ? photo.name : "Upload box photo"}
          </button>
          <input
            ref={photoRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            aria-label="Box photo"
            onChange={(e) => setPhoto(e.target.files?.[0] ?? null)}
          />
          <PrimaryButton
            tone="primary"
            onClick={async () => {
              const blobId = photo ? newBlobId("box") : undefined;
              if (photo && blobId) await putBlob(blobId, photo);
              run(
                (s) => {
                  if (!med.brand.trim() || !med.strength.trim())
                    throw new ProRuleError("Brand and strength are required.");
                  const m: Medicine = {
                    id: uid("med"),
                    brand: med.brand.trim(),
                    generic: med.generic.trim() || med.brand.trim(),
                    strength: med.strength.trim(),
                    form: med.form,
                    usedFor: {
                      en: med.usedEn || "As advised by your doctor",
                      ur: med.usedUr || med.usedEn || "ڈاکٹر کے مشورے کے مطابق",
                    },
                    howToTake: {
                      en: med.howEn || "As prescribed",
                      ur: med.howUr || "نسخے کے مطابق",
                    },
                    prescriptionOnly: med.rx,
                    price: Number(med.price) || 0,
                    ...(blobId ? { photoBlobId: blobId } : {}),
                  };
                  return {
                    medicines: [m, ...s.medicines],
                    audit: [
                      auditEntry(ADMIN.name, "Medicine added", `${m.brand} ${m.strength}`),
                      ...s.audit,
                    ],
                  };
                },
                "Medicine added to the library.",
                () => {
                  setMed({
                    brand: "",
                    generic: "",
                    strength: "",
                    form: "tablet",
                    usedEn: "",
                    usedUr: "",
                    howEn: "",
                    howUr: "",
                    price: "",
                    rx: false,
                  });
                  setPhoto(null);
                },
              );
            }}
          >
            <Pill className="h-5 w-5" /> Add medicine
          </PrimaryButton>
        </Card>
      </Screen>
    </>
  );
}
