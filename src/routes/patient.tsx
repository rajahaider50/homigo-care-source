import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Bell,
  Stethoscope,
  Syringe,
  FlaskConical,
  Pill,
  FolderHeart,
  Siren,
  ChevronRight,
  CalendarClock,
  Accessibility,
  Building2,
  Package,
  BookOpenText,
  UserRound,
} from "lucide-react";
import { LangToggle } from "@/components/app/lang-toggle";
import { SpeakerButton } from "@/components/app/speaker-button";
import { useLang } from "@/lib/i18n";
import { useProState } from "@/lib/pro/store";
import { PATIENT_ID } from "@/lib/pro/seed";
import { fmtDate } from "@/lib/pro/labels";
import { Card, PrototypeTag, SectionTitle, logoUrl } from "@/components/app/shell";
import { meta } from "@/lib/meta";
import { SwitchPanel } from "@/components/app/panels";

export const Route = createFileRoute("/patient")({
  head: () =>
    meta(
      "Patient home",
      "Book home nurses, doctors and lab tests, and keep your family's health file in one place.",
    ),
  component: Home,
});

const services = [
  {
    label: "Nurse",
    sub: "Home visit",
    icon: Syringe,
    to: "/book",
    tone: "bg-primary-soft text-primary",
  },
  {
    label: "Doctor",
    sub: "Consultation",
    icon: Stethoscope,
    to: "/book",
    tone: "bg-accent-soft text-accent",
  },
  {
    label: "Lab",
    sub: "Sample at home",
    icon: FlaskConical,
    to: "/labs",
    tone: "bg-success-soft text-success",
  },
  {
    label: "Medicine",
    sub: "Reminders",
    icon: Pill,
    to: "/reminders",
    tone: "bg-destructive-soft text-destructive",
  },
  {
    label: "Pharmacy",
    sub: "Order medicines",
    icon: Package,
    to: "/pharmacy",
    tone: "bg-primary-soft text-primary",
  },
  {
    label: "Equipment",
    sub: "Wheelchair, bed, oxygen",
    icon: Accessibility,
    to: "/equipment",
    tone: "bg-accent-soft text-accent",
  },
] as const;
const more = [
  { to: "/facilities", label: "Clinics & hospitals", sub: "Verified facilities", icon: Building2 },
  {
    to: "/medicines",
    label: "Medicine library",
    sub: "Search by name, see the box",
    icon: BookOpenText,
  },
  { to: "/orders", label: "My orders", sub: "Labs, pharmacy, equipment", icon: Package },
  {
    to: "/profile",
    label: "My profile",
    sub: "Health ID, allergies, emergency contact",
    icon: UserRound,
  },
] as const;

function Home() {
  const { t } = useLang();
  const { requests, pros, patients } = useProState();
  const me = patients.find((p) => p.id === PATIENT_ID)!;
  const next = requests
    .filter(
      (r) => r.patientId === PATIENT_ID && (r.status === "accepted" || r.status === "pending"),
    )
    .sort((a, b) => `${a.date}${a.start}`.localeCompare(`${b.date}${b.start}`))[0];
  const nextPro = pros.find((p) => p.id === (next?.assignedTo ?? next?.requestedProId));
  return (
    <div className="animate-screen">
      <header className="header-gradient pt-safe rounded-b-[32px] px-5 pb-8 text-primary-foreground md:px-6 lg:px-[max(1.5rem,calc((100%-48rem)/2))]">
        <div className="flex items-center justify-between pt-1">
          <div className="flex items-center gap-2.5">
            <img
              src={logoUrl}
              alt="Homigo Care"
              className="h-11 w-11 rounded-2xl bg-surface p-1.5 shadow-card"
            />
            <div>
              <p className="font-display text-[17px] font-bold leading-tight">
                Homigo <span className="text-accent">Care</span>
              </p>
              <PrototypeTag light />
            </div>
          </div>
          <div className="flex gap-2">
            <LangToggle />
            <SpeakerButton />
            <SwitchPanel />
            <Link
              to="/notifications"
              aria-label="Notifications"
              className="press icon-hover relative grid h-11 w-11 place-items-center rounded-full bg-primary-foreground/12 ring-1 ring-primary-foreground/20"
            >
              <Bell className="h-5 w-5" />
              <span className="absolute end-2.5 top-2.5 h-2.5 w-2.5 rounded-full bg-accent ring-2 ring-primary" />
            </Link>
          </div>
        </div>
        <p className="mt-6 text-[15px] text-primary-foreground/75">{t("Good evening,")}</p>
        <h1 className="text-[28px] font-semibold leading-tight">{me.name}</h1>
        <div className="mt-5 flex items-center gap-4 rounded-3xl bg-surface p-4 text-foreground shadow-float">
          <Link
            to="/visit"
            aria-label="SOS emergency"
            className="press sos-gradient animate-sos grid h-[72px] w-[72px] shrink-0 place-items-center rounded-full text-destructive-foreground"
          >
            <div className="flex flex-col items-center">
              <Siren className="h-6 w-6" />
              <span className="text-[13px] font-bold tracking-wide">SOS</span>
            </div>
          </Link>
          <div className="min-w-0">
            <p className="text-[16px] font-semibold text-primary-deep">{t("Emergency help")}</p>
            <p className="text-[13px] text-muted-foreground">
              {t("Press to alert your family and the nearest nurse.")}
            </p>
            <p className="text-[11px] text-muted-foreground">
              Prototype: alerts the Homigo team only. Call 1122 for an ambulance.
            </p>
          </div>
        </div>
      </header>

      <div className="mx-auto space-y-5 px-4 pb-32 pt-5 md:px-6 lg:max-w-3xl">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {services.map(({ label, sub, icon: Icon, to, tone }) => (
            <Link
              key={label}
              to={to}
              className="press icon-hover rounded-3xl bg-card p-4 shadow-card"
            >
              <span className={`grid h-12 w-12 place-items-center rounded-2xl ${tone}`}>
                <Icon className="h-6 w-6" strokeWidth={2} />
              </span>
              <p className="mt-3 text-[17px] font-semibold text-primary-deep">{t(label)}</p>
              <p className="text-[13px] text-muted-foreground">{t(sub)}</p>
            </Link>
          ))}
          <Link
            to="/who"
            className="press icon-hover col-span-2 flex items-center gap-4 md:col-span-3 rounded-3xl bg-card p-4 shadow-card"
          >
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-primary text-primary-foreground">
              <FolderHeart className="h-6 w-6" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[17px] font-semibold text-primary-deep">{t("Family File")}</p>
              <p className="text-[13px] text-muted-foreground">{me.members.length} members</p>
            </div>
            <ChevronRight className="h-5 w-5 text-muted-foreground rtl:rotate-180" />
          </Link>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {more.map(({ to, label, sub, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className="press flex items-center gap-3 rounded-2xl bg-card p-4 shadow-card"
            >
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-primary-soft text-primary">
                <Icon className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-semibold text-primary-deep">{t(label)}</p>
                <p className="truncate text-[13px] text-muted-foreground">{t(sub)}</p>
              </div>
              <ChevronRight className="h-5 w-5 text-muted-foreground rtl:rotate-180" />
            </Link>
          ))}
        </div>

        <Link
          to="/services"
          className="press flex items-center gap-3 rounded-2xl bg-card p-4 shadow-card"
        >
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-primary-soft text-primary">
            <Stethoscope className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-semibold text-primary-deep">
              {t("All services & professionals")}
            </p>
            <p className="text-[13px] text-muted-foreground">
              Nursing, doctors, hospital companion & navigator nurses
            </p>
          </div>
          <ChevronRight className="h-5 w-5 text-muted-foreground" />
        </Link>

        <div className="relative overflow-hidden rounded-3xl bg-accent-soft p-5">
          <img
            src={logoUrl}
            alt=""
            className="animate-float absolute -end-4 -bottom-4 h-28 w-28 opacity-90"
          />
          <p className="max-w-[65%] font-display text-[20px] font-semibold leading-snug text-primary-deep">
            {t("Everything for your family, in one place.")}
          </p>
          <p className="mt-1 max-w-[60%] text-[13px] text-muted-foreground">
            Because care begins at home.
          </p>
        </div>

        <SectionTitle>{t("Upcoming")}</SectionTitle>
        <Card className="flex items-center gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-primary-soft text-primary">
            <CalendarClock className="h-6 w-6" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-semibold text-primary-deep">
              {next ? `${next.service} · ${next.patientName.split(" ")[0]}` : "No upcoming visits"}
            </p>
            <p className="text-[13px] text-muted-foreground">
              {next
                ? `${fmtDate(next.date)}, ${next.start} · ${nextPro?.name ?? "Any verified professional"}`
                : "Book care from the tiles above."}
            </p>
          </div>
          <Link
            to="/bookings"
            className="rounded-full bg-primary-soft px-3 py-1.5 text-[13px] font-semibold text-primary"
          >
            {t("Bookings")}
          </Link>
        </Card>
      </div>
    </div>
  );
}
