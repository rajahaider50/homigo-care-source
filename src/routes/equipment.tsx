import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Accessibility, BedDouble, Wind, CloudFog, type LucideIcon } from "lucide-react";
import { AppHeader, Card, PrimaryButton, Screen, SectionTitle } from "@/components/app/shell";
import { Field, StatusMsg, inputCls, useRun } from "@/components/app/panels";
import { MemberPicker, fmtRs } from "@/components/app/order-bits";
import { meta } from "@/lib/meta";
import { useProState } from "@/lib/pro/store";
import { EQUIPMENT, PATIENT_ID } from "@/lib/pro/seed";
import { notice, placeOrder, rentalPrice } from "@/lib/pro/platform";
import { useLang } from "@/lib/i18n";

export const Route = createFileRoute("/equipment")({
  head: () =>
    meta(
      "Equipment rental",
      "Rent a wheelchair, hospital bed, oxygen cylinder or nebulizer with delivery and collection.",
    ),
  component: Equipment,
});
const ICONS: Record<string, LucideIcon> = {
  Wheelchair: Accessibility,
  "Hospital bed": BedDouble,
  "Oxygen cylinder": Wind,
  Nebulizer: CloudFog,
};

function Equipment() {
  const { patients, facilities } = useProState();
  const { t } = useLang();
  const me = patients.find((p) => p.id === PATIENT_ID)!;
  const shop = facilities.find((f) => f.kind === "equipment" && f.verification === "approved");
  const [member, setMember] = useState(me.members[1] ?? me.name);
  const [pick, setPick] = useState(EQUIPMENT[0]!.name);
  const [days, setDays] = useState("7");
  const { msg, run } = useRun();
  const item = EQUIPMENT.find((e) => e.name === pick)!;
  const n = Number(days);
  const price = rentalPrice(item, n);
  return (
    <>
      <AppHeader title="Equipment rental" subtitle={shop?.name ?? "No verified partner yet"} />
      <Screen>
        <SectionTitle>{t("Who is the care for?")}</SectionTitle>
        <MemberPicker members={me.members} value={member} onChange={setMember} />
        <div className="grid grid-cols-2 gap-3">
          {EQUIPMENT.map((e) => {
            const I = ICONS[e.name] ?? Accessibility;
            return (
              <button
                key={e.name}
                onClick={() => setPick(e.name)}
                className={`press rounded-2xl bg-card p-4 text-start shadow-card ring-2 ${pick === e.name ? "ring-primary" : "ring-transparent"}`}
              >
                <I className="h-7 w-7 text-primary" />
                <p className="mt-2 text-[15px] font-semibold text-primary-deep">{e.name}</p>
                <p className="text-[12px] text-muted-foreground">
                  {fmtRs(e.perDay)}/day · {fmtRs(e.perWeek)}/week · {fmtRs(e.perMonth)}/month
                </p>
              </button>
            );
          })}
        </div>
        <Card className="space-y-3">
          <p className="text-[13px] text-muted-foreground">{item.about}</p>
          <Field label="Number of days">
            <input
              type="number"
              min={1}
              value={days}
              onChange={(e) => setDays(e.target.value)}
              className={inputCls}
            />
          </Field>
          <p className="flex justify-between text-[17px] font-bold text-primary-deep">
            <span>{t("Total")}</span>
            <span>{fmtRs(price)}</span>
          </p>
          <p className="text-[12px] text-muted-foreground">
            The best mix of daily, weekly and monthly rates is used.
          </p>
        </Card>
        <StatusMsg msg={msg} />
        <PrimaryButton
          disabled={!shop}
          className="disabled:opacity-40"
          onClick={() =>
            shop &&
            run((s) => {
              const o = placeOrder({
                kind: "equipment",
                patientId: me.id,
                member,
                facilityId: shop.id,
                items: [{ name: item.name, qty: 1, price }],
                rentalDays: n,
              });
              return {
                orders: [o, ...s.orders],
                notices: [
                  notice(me.id, "Equipment order placed", `${item.name} for ${n} days`, shop.name),
                  notice("admin", "New equipment order", `${member} · ${item.name}`, me.name),
                  ...s.notices,
                ],
              };
            }, "Rental ordered. Track delivery in My orders.")
          }
        >
          {t("Place order")}
        </PrimaryButton>
        <Link to="/orders" className="block text-center text-[14px] font-semibold text-primary">
          {t("My orders")}
        </Link>
      </Screen>
    </>
  );
}
