import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Droplet,
  Phone,
  TriangleAlert,
  Pill,
  HeartPulse,
  ShieldAlert,
  ChevronRight,
  IdCard,
} from "lucide-react";
import { AppHeader, Avatar, Card, Screen, SectionTitle } from "@/components/app/shell";
import { meta } from "@/lib/meta";
import { useProState } from "@/lib/pro/store";
import { PATIENT_ID } from "@/lib/pro/seed";
import { useLang } from "@/lib/i18n";

export const Route = createFileRoute("/profile")({
  head: () =>
    meta(
      "My profile",
      "Health ID, blood group, allergies, conditions, medicines and emergency contact for each family member.",
    ),
  component: Profile,
});

function Profile() {
  const { patients, records } = useProState();
  const { t } = useLang();
  const me = patients.find((p) => p.id === PATIENT_ID)!;
  const mine = records.find((r) => r.member === me.name);
  const rows = (r: (typeof records)[number]) =>
    [
      [Droplet, t("Blood group"), r.bloodGroup],
      [ShieldAlert, t("Allergies"), r.allergies],
      [HeartPulse, t("Conditions"), r.conditions],
      [Pill, t("Current medications"), r.medications],
      [Phone, t("Emergency contact"), r.emergencyContact],
    ] as const;
  return (
    <>
      <AppHeader title="My profile" subtitle="Demo patient (fictional)">
        <div className="mt-4 grid grid-cols-[56px_minmax(0,1fr)] items-center gap-3">
          <Avatar initials="SK" size={56} />
          <div className="min-w-0">
            <p className="truncate text-[20px] font-semibold">{me.name}</p>
            <p className="flex items-center gap-1 text-[13px] text-primary-foreground/80">
              <IdCard className="h-4 w-4" /> {mine?.healthId ?? "—"} · {me.city}
            </p>
          </div>
        </div>
      </AppHeader>
      <Screen>
        {records
          .filter((r) => r.patientId === me.id)
          .map((r) => (
            <Card key={r.member} className="space-y-3">
              <div className="grid grid-cols-[48px_minmax(0,1fr)] items-center gap-3">
                <Avatar
                  initials={r.member
                    .split(" ")
                    .map((w) => w[0])
                    .join("")
                    .slice(0, 2)}
                  tone={r.member === me.name ? "primary" : "accent"}
                />
                <div className="min-w-0">
                  <p className="truncate text-[16px] font-semibold text-primary-deep">{r.member}</p>
                  <p className="text-[12px] text-muted-foreground">
                    {r.relation ?? "Family"}
                    {r.age !== undefined && ` · ${r.age} yrs`} · {r.healthId ?? "No Health ID"}
                  </p>
                </div>
              </div>
              {r.criticalAlert && (
                <p className="flex items-center gap-2 rounded-xl bg-destructive-soft px-3 py-2 text-[13px] font-semibold text-destructive">
                  <TriangleAlert className="h-4 w-4" /> {r.criticalAlert}
                </p>
              )}
              <div className="grid gap-2 sm:grid-cols-2">
                {rows(r).map(([I, l, v]) => (
                  <div key={l} className="flex gap-2">
                    <I className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <div className="min-w-0">
                      <p className="text-[12px] font-semibold text-muted-foreground">{l}</p>
                      <p className="text-[14px] text-foreground">{v || "—"}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          ))}
        <SectionTitle>More</SectionTitle>
        {(
          [
            ["/file", t("Health Passport")],
            ["/reminders", t("Today's medicines")],
            ["/orders", t("My orders")],
          ] as const
        ).map(([to, l]) => (
          <Link key={to} to={to}>
            <Card className="flex items-center gap-3">
              <p className="flex-1 text-[15px] font-semibold text-primary-deep">{l}</p>
              <ChevronRight className="h-5 w-5 text-muted-foreground rtl:rotate-180" />
            </Card>
          </Link>
        ))}
      </Screen>
    </>
  );
}
