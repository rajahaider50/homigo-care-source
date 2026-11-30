import { createFileRoute, Link } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { Plus, Minus, FileWarning, Upload, FileCheck2 } from "lucide-react";
import { AppHeader, Card, PrimaryButton, Screen, SectionTitle } from "@/components/app/shell";
import { StatusMsg, useRun } from "@/components/app/panels";
import { BlobImage } from "@/components/app/blob-view";
import { MemberPicker, fmtRs } from "@/components/app/order-bits";
import { meta } from "@/lib/meta";
import { useProState } from "@/lib/pro/store";
import { PATIENT_ID } from "@/lib/pro/seed";
import { notice, placeOrder } from "@/lib/pro/platform";
import { isDoctor } from "@/lib/pro/rules";
import { putBlob, newBlobId } from "@/lib/pro/blobs";
import { searchMedicines } from "@/lib/pro/medication";
import { useLang } from "@/lib/i18n";
import box from "@/assets/medicine-box.jpg";

export const Route = createFileRoute("/pharmacy")({
  head: () =>
    meta(
      "Pharmacy",
      "Order medicines for home delivery; prescription-only medicines need a prescription.",
    ),
  component: Pharmacy,
});

function Pharmacy() {
  const { patients, facilities, medicines, requests } = useProState();
  const { t, lang } = useLang();
  const me = patients.find((p) => p.id === PATIENT_ID)!;
  const shop = facilities.find((f) => f.kind === "pharmacy" && f.verification === "approved");
  const [member, setMember] = useState(me.members[1] ?? me.name);
  const [q, setQ] = useState("");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [rx, setRx] = useState("");
  const [rxName, setRxName] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const { msg, run } = useRun();
  const list = searchMedicines(
    medicines.filter((m) => m.price > 0),
    q,
  );
  const items = medicines.filter((m) => cart[m.id]);
  const needsRx = items.some((m) => m.prescriptionOnly);
  // Prescriptions from Homigo doctor notes for this family member.
  const doctorRx = requests.filter(
    (r) =>
      r.patientId === me.id &&
      r.patientName === member &&
      r.notes.some((n) => n.role && isDoctor(n.role) && (n.doctor?.prescription || n.rx?.length)),
  );
  const total = items.reduce((a, m) => a + m.price * (cart[m.id] ?? 0), 0);
  const qty = (id: string, d: number) =>
    setCart((c) => {
      const n = Math.max(0, (c[id] ?? 0) + d);
      const next = { ...c };
      if (n) next[id] = n;
      else delete next[id];
      return next;
    });
  return (
    <>
      <AppHeader title="Pharmacy" subtitle={shop?.name ?? "No verified pharmacy yet"} />
      <Screen>
        <SectionTitle>{t("Who is the care for?")}</SectionTitle>
        <MemberPicker
          members={me.members}
          value={member}
          onChange={(m) => {
            setMember(m);
            setRx("");
          }}
        />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t("Search medicine by name")}
          aria-label={t("Search medicine by name")}
          className="h-12 w-full rounded-xl bg-card px-3 text-[15px] shadow-card outline-none ring-primary focus:ring-2"
        />
        <div className="grid gap-3 sm:grid-cols-2">
          {list.map((m) => (
            <Card
              key={m.id}
              className="grid grid-cols-[64px_minmax(0,1fr)_auto] items-center gap-3 p-3"
            >
              <BlobImage
                id={m.photoBlobId}
                fallback={box}
                alt={`${m.brand} box`}
                className="h-16 w-16 rounded-xl object-cover"
              />
              <div className="min-w-0">
                <Link
                  to="/medicines/$id"
                  params={{ id: m.id }}
                  className="block truncate text-[15px] font-semibold text-primary-deep"
                >
                  {m.brand} {m.strength}
                </Link>
                <p
                  className={`truncate text-[12px] text-muted-foreground ${lang === "ur" ? "font-urdu" : ""}`}
                >
                  {m.usedFor[lang]}
                </p>
                <p className="text-[13px] font-semibold text-primary">{fmtRs(m.price)}</p>
                {m.prescriptionOnly && (
                  <p className="flex items-center gap-1 text-[11px] font-semibold text-destructive">
                    <FileWarning className="h-3 w-3" /> {t("Prescription required")}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-1">
                {cart[m.id] ? (
                  <>
                    <button
                      aria-label="Less"
                      onClick={() => qty(m.id, -1)}
                      className="press grid h-8 w-8 place-items-center rounded-full bg-muted"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-5 text-center text-[14px] font-semibold">{cart[m.id]}</span>
                  </>
                ) : null}
                <button
                  aria-label={`${t("Add to cart")} ${m.brand}`}
                  onClick={() => qty(m.id, 1)}
                  className="press grid h-8 w-8 place-items-center rounded-full bg-primary text-primary-foreground"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </Card>
          ))}
        </div>
        {items.length > 0 && (
          <>
            <SectionTitle>{t("Cart")}</SectionTitle>
            <Card className="space-y-2">
              {items.map((m) => (
                <p key={m.id} className="flex justify-between text-[14px]">
                  <span>
                    {m.brand} × {cart[m.id]}
                  </span>
                  <span>{fmtRs(m.price * (cart[m.id] ?? 0))}</span>
                </p>
              ))}
              <p className="flex justify-between border-t border-dashed pt-2 text-[17px] font-bold text-primary-deep">
                <span>{t("Total")}</span>
                <span>{fmtRs(total)}</span>
              </p>
            </Card>
            {needsRx && (
              <Card className="space-y-2 ring-2 ring-destructive/40">
                <p className="text-[14px] font-semibold text-primary-deep">
                  Prescription for {member}
                </p>
                {doctorRx.map((r) => (
                  <button
                    key={r.id}
                    onClick={() => {
                      setRx(`note:${r.id}`);
                      setRxName(`${r.service} · ${r.date}`);
                    }}
                    className={`press flex w-full items-center gap-2 rounded-xl p-3 text-start text-[13px] ${rx === `note:${r.id}` ? "bg-primary-soft ring-2 ring-primary" : "bg-muted"}`}
                  >
                    <FileCheck2 className="h-4 w-4 text-success" /> Homigo doctor note · {r.service}{" "}
                    · {r.date} · {r.notes.at(-1)?.submittedBy}
                  </button>
                ))}
                <button
                  onClick={() => fileRef.current?.click()}
                  className="press flex w-full items-center gap-2 rounded-xl bg-muted p-3 text-[13px] font-semibold text-primary"
                >
                  <Upload className="h-4 w-4" /> Upload a prescription photo
                </button>
                {rx && <p className="text-[12px] font-semibold text-success">Using: {rxName}</p>}
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*,application/pdf"
                  className="hidden"
                  aria-label="Prescription file"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    if (!f) return;
                    const id = newBlobId("rx");
                    void putBlob(id, f).then(() => {
                      setRx(`upload:${id}`);
                      setRxName(f.name);
                    });
                  }}
                />
              </Card>
            )}
            <StatusMsg msg={msg} />
            <PrimaryButton
              disabled={!shop}
              className="disabled:opacity-40"
              onClick={() =>
                shop &&
                run(
                  (s) => {
                    const o = placeOrder({
                      kind: "pharmacy",
                      patientId: me.id,
                      member,
                      facilityId: shop.id,
                      items: items.map((m) => ({
                        name: `${m.brand} ${m.strength}`,
                        qty: cart[m.id] ?? 1,
                        price: m.price,
                        ref: m.id,
                      })),
                      rxOnly: items
                        .filter((m) => m.prescriptionOnly)
                        .map((m) => `${m.brand} ${m.strength}`),
                      ...(rx ? { prescriptionRef: rx } : {}),
                    });
                    return {
                      orders: [o, ...s.orders],
                      notices: [
                        notice(
                          me.id,
                          "Pharmacy order placed",
                          `${items.length} item(s) for ${member}`,
                          shop.name,
                        ),
                        notice(
                          "admin",
                          "New pharmacy order",
                          `${member} · ${items.length} item(s)`,
                          me.name,
                        ),
                        ...s.notices,
                      ],
                    };
                  },
                  "Order placed. Track it in My orders.",
                  () => {
                    setCart({});
                    setRx("");
                  },
                )
              }
            >
              {t("Place order")}
            </PrimaryButton>
          </>
        )}
        <Link to="/orders" className="block text-center text-[14px] font-semibold text-primary">
          {t("My orders")}
        </Link>
      </Screen>
    </>
  );
}
