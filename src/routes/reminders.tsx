import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, Clock, X, BellRing, Plus, Pill, PauseCircle } from "lucide-react";
import { AppHeader, Card, PrimaryButton, Screen, SectionTitle } from "@/components/app/shell";
import { BlobImage } from "@/components/app/blob-view";
import { RxPrompt } from "@/components/app/rx-prompt";
import { StatusMsg, useRun } from "@/components/app/panels";
import { meta } from "@/lib/meta";
import { act, useProState } from "@/lib/pro/store";
import { PATIENT_ID } from "@/lib/pro/seed";
import { adherence, markSkipped, markTaken, snooze, type DoseLog } from "@/lib/pro/medication";
import { useLang } from "@/lib/i18n";
import { uid } from "@/lib/pro/platform";
import box from "@/assets/medicine-box.jpg";

export const Route = createFileRoute("/reminders")({
  head: () =>
    meta(
      "Today's medicines",
      "Doses due today with the medicine box photo, adherence and missed-dose alerts.",
    ),
  component: Reminders,
});

const hm = (iso: string) =>
  new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
const FOOD = { with: "with food", before: "before food", after: "after food", any: "" } as const;

function Reminders() {
  const { reminders, doseLogs, medicines } = useProState();
  const { t } = useLang();
  const { msg, run } = useRun();
  const now = new Date();
  const mine = reminders.filter((r) => r.patientId === PATIENT_ID);
  const ids = new Set(mine.map((r) => r.id));
  const logs = doseLogs.filter((l) => ids.has(l.reminderId));
  const todayKey = now.toDateString();
  const today = logs
    .filter((l) => new Date(l.due).toDateString() === todayKey)
    .sort((a, b) => a.due.localeCompare(b.due));
  const eff = (l: DoseLog) => Date.parse(l.snoozedUntil ?? l.due);
  const due = today.filter((l) => l.status === "pending" && eff(l) <= now.getTime());
  const later = today.filter((l) => l.status === "pending" && eff(l) > now.getTime());
  const past = today.filter((l) => l.status !== "pending");
  const adh = adherence(logs, 7, now);

  const row = (l: DoseLog, actions: boolean) => {
    const r = mine.find((x) => x.id === l.reminderId);
    const m = medicines.find((x) => x.id === r?.medicineId);
    if (!r || !m) return null;
    const tone = {
      taken: "bg-success-soft text-success",
      skipped: "bg-muted text-muted-foreground",
      missed: "bg-destructive-soft text-destructive",
      pending: "bg-primary-soft text-primary",
    }[l.status];
    const label = {
      taken: t("Taken"),
      skipped: t("Skipped"),
      missed: t("Missed"),
      pending: t("Pending"),
    }[l.status];
    return (
      <Card key={l.id} className="space-y-3">
        <div className="grid grid-cols-[72px_minmax(0,1fr)_auto] items-center gap-3">
          <BlobImage
            id={m.photoBlobId}
            fallback={box}
            alt={`${m.brand} box`}
            className="h-[72px] w-[72px] rounded-xl object-cover"
          />
          <div className="min-w-0">
            <p className="truncate text-[17px] font-semibold text-primary-deep">
              {m.brand} {m.strength}
            </p>
            <p className="truncate text-[14px] text-foreground">
              {r.dose} {FOOD[r.withFood] && `· ${FOOD[r.withFood]}`}
            </p>
            <p className="text-[13px] text-muted-foreground">
              {r.member} · {hm(l.due)}
              {l.snoozedUntil && l.status === "pending" && ` · snoozed to ${hm(l.snoozedUntil)}`}
            </p>
          </div>
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${tone}`}>
            {label}
          </span>
        </div>
        {actions && (
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() =>
                run(
                  (s) => ({ doseLogs: markTaken(s.doseLogs, l.id, new Date()) }),
                  "Dose recorded as taken.",
                )
              }
              className="press flex h-14 flex-col items-center justify-center rounded-xl bg-success text-[14px] font-bold text-primary-foreground"
            >
              <Check className="h-5 w-5" strokeWidth={3} /> {t("Taken")}
            </button>
            <button
              onClick={() =>
                run(
                  (s) => ({ doseLogs: snooze(s.doseLogs, l.id, new Date()) }),
                  "Snoozed for 10 minutes.",
                )
              }
              className="press flex h-14 flex-col items-center justify-center rounded-xl bg-primary-soft text-[13px] font-bold text-primary"
            >
              <Clock className="h-5 w-5" /> {t("Snooze 10 min")}
            </button>
            <button
              onClick={() =>
                run(
                  (s) => ({ doseLogs: markSkipped(s.doseLogs, l.id, new Date()) }),
                  "Dose skipped.",
                )
              }
              className="press flex h-14 flex-col items-center justify-center rounded-xl bg-muted text-[13px] font-bold text-primary-deep"
            >
              <X className="h-5 w-5" /> {t("Skip dose")}
            </button>
          </div>
        )}
      </Card>
    );
  };

  return (
    <>
      <AppHeader
        title="Today's medicines"
        subtitle={now.toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" })}
      />
      <Screen>
        <div className="grid grid-cols-2 gap-3">
          <Card className="text-center">
            <p className="font-display text-[30px] font-bold text-primary-deep">
              {adh === null ? "—" : `${Math.round(adh * 100)}%`}
            </p>
            <p className="text-[12px] text-muted-foreground">
              {t("Doses taken in the last 7 days")}
            </p>
          </Card>
          <Card className="text-center">
            <p className="font-display text-[30px] font-bold text-primary-deep">
              {mine.filter((r) => r.active).length}
            </p>
            <p className="text-[12px] text-muted-foreground">Active reminders</p>
          </Card>
        </div>
        <RxPrompt />
        <StatusMsg msg={msg} />
        {due.length > 0 && (
          <>
            <SectionTitle>{t("Due now")}</SectionTitle>
            {due.map((l) => row(l, true))}
          </>
        )}
        <SectionTitle>{t("Later today")}</SectionTitle>
        {later.length === 0 && (
          <p className="px-1 text-[14px] text-muted-foreground">No more doses today.</p>
        )}
        {later.map((l) => row(l, true))}
        {past.length > 0 && (
          <>
            <SectionTitle>Earlier today</SectionTitle>
            {past.map((l) => row(l, false))}
          </>
        )}
        {mine.length === 0 && (
          <Card className="text-center">
            <Pill className="mx-auto h-10 w-10 text-primary" />
            <p className="mt-2 text-[15px] text-muted-foreground">
              No reminders yet. Add one from a medicine, a delivered pharmacy order or a doctor's
              prescription.
            </p>
          </Card>
        )}
        <Link to="/medicines">
          <PrimaryButton tone="outline">
            <Plus className="h-5 w-5" /> {t("Add reminder")}
          </PrimaryButton>
        </Link>
        {mine.length > 0 && (
          <>
            <SectionTitle>All reminders</SectionTitle>
            <Card className="space-y-2">
              {mine.map((r) => {
                const m = medicines.find((x) => x.id === r.medicineId);
                return (
                  <div
                    key={r.id}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2"
                  >
                    <p
                      className={`min-w-0 truncate text-[14px] ${r.active ? "text-foreground" : "text-muted-foreground line-through"}`}
                    >
                      {m?.brand} · {r.member} · {r.times.join(", ")} · {r.days} days
                      {r.source === "prescription" && " · from prescription"}
                    </p>
                    {r.active && (
                      <button
                        onClick={() =>
                          act((s) => ({
                            reminders: s.reminders.map((x) =>
                              x.id === r.id ? { ...x, active: false } : x,
                            ),
                          }))
                        }
                        aria-label="Stop reminder"
                        className="press text-muted-foreground"
                      >
                        <PauseCircle className="h-5 w-5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </Card>
            <button
              onClick={() => {
                const r = mine.find((x) => x.active);
                if (!r) return;
                if (typeof Notification !== "undefined" && Notification.permission === "default")
                  void Notification.requestPermission();
                act((s) => ({
                  doseLogs: [
                    ...s.doseLogs,
                    {
                      id: uid("dose"),
                      reminderId: r.id,
                      due: new Date().toISOString(),
                      status: "pending",
                    },
                  ],
                }));
              }}
              className="press flex w-full items-center justify-center gap-2 rounded-2xl bg-accent-soft py-3 text-[14px] font-semibold text-accent"
            >
              <BellRing className="h-5 w-5" /> Demo: trigger a reminder now
            </button>
          </>
        )}
        <p className="px-1 text-[12px] text-muted-foreground">
          Reminders ring only while the app is open in this prototype. A dose not recorded within 60
          minutes becomes missed and the family account is notified.
        </p>
      </Screen>
    </>
  );
}
