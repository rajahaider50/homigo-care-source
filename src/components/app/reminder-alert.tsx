import { useEffect } from "react";
import { Link } from "@tanstack/react-router";
import { BellRing, Check, Clock } from "lucide-react";
import { act, tickReminders, useProState } from "@/lib/pro/store";
import { dueNow, markTaken, snooze } from "@/lib/pro/medication";
import { useLang } from "@/lib/i18n";
import { BlobImage } from "./blob-view";
import boxFallback from "@/assets/medicine-box.jpg";

/** Short tone made in the browser, so no audio file is needed. */
function beep() {
  try {
    const Ctx =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    [0, 0.35].forEach((t) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = 880;
      g.gain.setValueAtTime(0.25, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.3);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + t);
      o.stop(ctx.currentTime + t + 0.3);
    });
  } catch {
    /* audio blocked */
  }
}

/**
 * Checks doses once a minute while the app is open (reminders only ring with the app open in
 * this prototype) and shows an in-app banner, plus a browser notification when permitted.
 */
export function ReminderAlert() {
  const { doseLogs, reminders, medicines } = useProState();
  const { t } = useLang();
  useEffect(() => {
    tickReminders();
    const id = window.setInterval(() => tickReminders(), 60000);
    return () => window.clearInterval(id);
  }, []);
  const due = dueNow(doseLogs, new Date());
  const first = due[0];
  const rem = reminders.find((r) => r.id === first?.reminderId);
  const med = medicines.find((m) => m.id === rem?.medicineId);

  useEffect(() => {
    if (!first || first.notified || !rem || !med) return;
    beep();
    if (typeof Notification !== "undefined" && Notification.permission === "granted")
      new Notification(`Medicine time: ${med.brand} ${med.strength}`, {
        body: `${rem.member} · ${rem.dose}`,
      });
    act((s) => ({
      doseLogs: s.doseLogs.map((l) => (l.id === first.id ? { ...l, notified: true } : l)),
    }));
  }, [first, rem, med]);

  if (!first || !rem || !med) return null;
  return (
    <div
      role="alert"
      className="animate-screen fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom,0px)+5.5rem)] z-40 mx-auto max-w-md lg:bottom-6 rounded-3xl bg-card p-3 shadow-float ring-2 ring-accent"
    >
      <div className="grid grid-cols-[56px_minmax(0,1fr)] items-center gap-3">
        <BlobImage
          id={med.photoBlobId}
          fallback={boxFallback}
          alt={`${med.brand} box`}
          className="h-14 w-14 rounded-2xl object-cover"
        />
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-[12px] font-semibold text-accent">
            <BellRing className="h-4 w-4 animate-heartbeat" /> {t("Due now")}
          </p>
          <p className="truncate text-[16px] font-semibold text-primary-deep">
            {med.brand} {med.strength}
          </p>
          <p className="truncate text-[13px] text-muted-foreground">
            {rem.member} · {rem.dose}
          </p>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        <button
          onClick={() => act((s) => ({ doseLogs: markTaken(s.doseLogs, first.id, new Date()) }))}
          className="press flex h-11 items-center justify-center gap-1 rounded-xl bg-success text-[14px] font-semibold text-primary-foreground"
        >
          <Check className="h-4 w-4" /> {t("Taken")}
        </button>
        <button
          onClick={() => act((s) => ({ doseLogs: snooze(s.doseLogs, first.id, new Date()) }))}
          className="press flex h-11 items-center justify-center gap-1 rounded-xl bg-primary-soft text-[13px] font-semibold text-primary"
        >
          <Clock className="h-4 w-4" /> {t("Snooze 10 min")}
        </button>
        <Link
          to="/reminders"
          className="press flex h-11 items-center justify-center rounded-xl bg-muted text-[13px] font-semibold text-primary-deep"
        >
          {t("Today's medicines")}
        </Link>
      </div>
    </div>
  );
}
