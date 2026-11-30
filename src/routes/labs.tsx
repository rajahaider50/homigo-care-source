import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { FlaskConical, Home, Plus, Minus } from "lucide-react";
import { AppHeader, Card, PrimaryButton, Screen, SectionTitle } from "@/components/app/shell";
import { StatusMsg, useRun } from "@/components/app/panels";
import { MemberPicker, fmtRs } from "@/components/app/order-bits";
import { meta } from "@/lib/meta";
import { useProState } from "@/lib/pro/store";
import { LAB_TESTS, PATIENT_ID } from "@/lib/pro/seed";
import { notice, placeOrder } from "@/lib/pro/platform";
import { ProRuleError } from "@/lib/pro/rules";
import { useLang } from "@/lib/i18n";

export const Route = createFileRoute("/labs")({
  head: () =>
    meta(
      "Lab tests",
      "Order lab tests with home sample collection; results go to the Health Passport.",
    ),
  component: Labs,
});

function Labs() {
  const { patients, facilities } = useProState();
  const { t } = useLang();
  const me = patients.find((p) => p.id === PATIENT_ID)!;
  const lab = facilities.find((f) => f.kind === "lab" && f.verification === "approved");
  const [member, setMember] = useState(me.members[1] ?? me.name);
  const [cart, setCart] = useState<string[]>([]);
  const [home, setHome] = useState(true);
  const { msg, run } = useRun();
  const items = LAB_TESTS.filter((x) => cart.includes(x.name));
  const total = items.reduce((a, x) => a + x.price, 0) + (home ? 300 : 0);
  return (
    <>
      <AppHeader title="Lab tests" subtitle={lab?.name ?? "No verified lab yet"} />
      <Screen>
        <SectionTitle>{t("Who is the care for?")}</SectionTitle>
        <MemberPicker members={me.members} value={member} onChange={setMember} />
        <SectionTitle>Tests</SectionTitle>
        <div className="grid gap-3 sm:grid-cols-2">
          {LAB_TESTS.map((x) => {
            const on = cart.includes(x.name);
            return (
              <Card
                key={x.name}
                className="grid grid-cols-[40px_minmax(0,1fr)_auto] items-center gap-3"
              >
                <FlaskConical className="h-8 w-8 text-success" />
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold text-primary-deep">{x.name}</p>
                  <p className="text-[12px] text-muted-foreground">{x.about}</p>
                  <p className="text-[13px] font-semibold text-primary">
                    {fmtRs(x.price)} {x.homeCollection ? "· home collection" : "· at lab only"}
                  </p>
                </div>
                <button
                  aria-label={on ? `Remove ${x.name}` : `Add ${x.name}`}
                  onClick={() => setCart(on ? cart.filter((c) => c !== x.name) : [...cart, x.name])}
                  className={`press grid h-10 w-10 place-items-center rounded-full ${on ? "bg-primary text-primary-foreground" : "bg-primary-soft text-primary"}`}
                >
                  {on ? <Minus className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
                </button>
              </Card>
            );
          })}
        </div>
        <Card className="space-y-2">
          <label className="flex items-center gap-2 text-[14px]">
            <input
              type="checkbox"
              checked={home}
              onChange={(e) => setHome(e.target.checked)}
              className="h-4 w-4"
            />
            <Home className="h-4 w-4 text-primary" /> Home sample collection (+{fmtRs(300)})
          </label>
          <p className="flex justify-between text-[17px] font-bold text-primary-deep">
            <span>{t("Total")}</span>
            <span>{fmtRs(total)}</span>
          </p>
        </Card>
        <StatusMsg msg={msg} />
        <PrimaryButton
          disabled={!lab}
          className="disabled:opacity-40"
          onClick={() =>
            lab &&
            run(
              (s) => {
                const blocked = home && items.some((x) => !x.homeCollection);
                if (blocked)
                  throw new ProRuleError(
                    "Urine routine is done at the lab only. Untick home collection or remove it.",
                  );
                const o = placeOrder({
                  kind: "lab",
                  patientId: me.id,
                  member,
                  facilityId: lab.id,
                  items: items.map((x) => ({ name: x.name, qty: 1, price: x.price })),
                  homeCollection: home,
                });
                return {
                  orders: [o, ...s.orders],
                  notices: [
                    notice(
                      me.id,
                      "Lab order placed",
                      `${items.map((x) => x.name).join(", ")} for ${member}`,
                      lab.name,
                    ),
                    notice(
                      "admin",
                      "New lab order",
                      `${member} · ${items.length} test(s)`,
                      me.name,
                    ),
                    ...s.notices,
                  ],
                };
              },
              "Order placed. Track it in My orders.",
              () => setCart([]),
            )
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
