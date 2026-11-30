import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Building2,
  Hospital,
  FlaskConical,
  Pill,
  Accessibility,
  BadgeCheck,
  ChevronRight,
} from "lucide-react";
import { AppHeader, Card, Screen } from "@/components/app/shell";
import { DemoTag } from "@/components/app/doc-review";
import { meta } from "@/lib/meta";
import { useProState } from "@/lib/pro/store";
import type { FacilityKind } from "@/lib/pro/platform";

export const Route = createFileRoute("/facilities/")({
  head: () =>
    meta(
      "Clinics & hospitals",
      "Verified clinics, hospitals and partner labs, pharmacies and equipment providers.",
    ),
  component: Facilities,
});
const KIND_ICON: Record<FacilityKind, typeof Building2> = {
  clinic: Building2,
  hospital: Hospital,
  lab: FlaskConical,
  pharmacy: Pill,
  equipment: Accessibility,
};

function Facilities() {
  const { facilities } = useProState();
  const list = facilities.filter((f) => f.verification === "approved");
  return (
    <>
      <AppHeader title="Clinics & hospitals" subtitle="Only verified facilities are shown" />
      <Screen>
        {list.length === 0 && (
          <p className="py-8 text-center text-muted-foreground">No verified facilities yet.</p>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          {list.map((f) => {
            const I = KIND_ICON[f.kind];
            return (
              <Link key={f.id} to="/facilities/$id" params={{ id: f.id }} className="press block">
                <Card className="grid grid-cols-[48px_minmax(0,1fr)_20px] items-center gap-3">
                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-primary-soft text-primary">
                    <I className="h-6 w-6" />
                  </span>
                  <div className="min-w-0">
                    <p className="flex items-center gap-1 text-[15px] font-semibold text-primary-deep">
                      <span className="truncate">{f.name}</span>{" "}
                      <BadgeCheck className="h-4 w-4 shrink-0 text-success" />
                    </p>
                    <p className="truncate text-[12px] capitalize text-muted-foreground">
                      {f.kind} · {f.area}
                      {f.demo && <DemoTag />}
                    </p>
                  </div>
                  <ChevronRight className="h-5 w-5 text-muted-foreground rtl:rotate-180" />
                </Card>
              </Link>
            );
          })}
        </div>
      </Screen>
    </>
  );
}
