import { createFileRoute, Link } from "@tanstack/react-router";
import { FlaskConical, Pill, Accessibility, BellPlus } from "lucide-react";
import { AppHeader, Card, Screen } from "@/components/app/shell";
import { StatusMsg, useRun } from "@/components/app/panels";
import { OrderSteps, fmtRs } from "@/components/app/order-bits";
import { meta } from "@/lib/meta";
import { useProState } from "@/lib/pro/store";
import { PATIENT_ID } from "@/lib/pro/seed";
import { cancelOrder, orderTotal } from "@/lib/pro/platform";
import { fmtStamp } from "@/lib/pro/labels";

export const Route = createFileRoute("/orders")({
  head: () => meta("My orders", "Lab, pharmacy and equipment orders with live status."),
  component: Orders,
});
const ICON = { lab: FlaskConical, pharmacy: Pill, equipment: Accessibility };

function Orders() {
  const { orders, facilities, labResults, patients } = useProState();
  const me = patients.find((p) => p.id === PATIENT_ID)!;
  const { msg, run } = useRun();
  const mine = orders.filter((o) => o.patientId === PATIENT_ID);
  return (
    <>
      <AppHeader title="My orders" subtitle={`${mine.length} orders`} />
      <Screen>
        <StatusMsg msg={msg} />
        {mine.length === 0 && (
          <p className="py-8 text-center text-muted-foreground">
            No orders yet. Order from{" "}
            <Link to="/labs" className="font-semibold text-primary">
              Labs
            </Link>
            ,{" "}
            <Link to="/pharmacy" className="font-semibold text-primary">
              Pharmacy
            </Link>{" "}
            or{" "}
            <Link to="/equipment" className="font-semibold text-primary">
              Equipment
            </Link>
            .
          </p>
        )}
        {mine.map((o) => {
          const I = ICON[o.kind];
          const f = facilities.find((x) => x.id === o.facilityId);
          const results = labResults.filter((r) => r.orderId === o.id);
          return (
            <Card key={o.id} className="space-y-3">
              <div className="grid grid-cols-[40px_minmax(0,1fr)_auto] items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary-soft text-primary">
                  <I className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-semibold text-primary-deep">
                    {o.items.map((x) => x.name).join(", ")}
                  </p>
                  <p className="truncate text-[12px] text-muted-foreground">
                    For {o.member} · {f?.name} · {fmtStamp(o.createdAt)}
                    {o.rentalDays && ` · ${o.rentalDays} days`}
                  </p>
                </div>
                <span className="text-[14px] font-semibold text-primary">
                  {fmtRs(orderTotal(o))}
                </span>
              </div>
              <OrderSteps o={o} />
              {results.map((r) => (
                <p
                  key={r.id}
                  className="rounded-xl bg-success-soft px-3 py-2 text-[13px] text-success"
                >
                  {r.test}: {r.result} · also in the Health Passport
                </p>
              ))}
              {o.kind === "pharmacy" && o.status === "delivered" && (
                <div className="space-y-1 rounded-xl bg-accent-soft p-3">
                  <p className="flex items-center gap-1 text-[13px] font-semibold text-primary-deep">
                    <BellPlus className="h-4 w-4 text-accent" /> Set reminders for these medicines
                  </p>
                  {o.items
                    .filter((x) => x.ref)
                    .map((x) => (
                      <Link
                        key={x.ref}
                        to="/medicines/$id"
                        params={{ id: x.ref! }}
                        className="block text-[13px] font-semibold text-primary"
                      >
                        {x.name}: add reminder
                      </Link>
                    ))}
                </div>
              )}
              {(o.status === "placed" || o.status === "confirmed") && (
                <button
                  onClick={() =>
                    run(
                      (s) => ({ orders: cancelOrder(s.orders, o.id, me.name) }),
                      "Order cancelled.",
                    )
                  }
                  className="w-full text-[13px] font-semibold text-destructive"
                >
                  Cancel order
                </button>
              )}
            </Card>
          );
        })}
      </Screen>
    </>
  );
}
