import { Pill, BellPlus } from "lucide-react";
import { Card, PrimaryButton } from "./shell";
import { useRun, StatusMsg } from "./panels";
import { useProState } from "@/lib/pro/store";
import { PATIENT_ID } from "@/lib/pro/seed";
import { fromPrescription } from "@/lib/pro/medication";
import { auditEntry } from "@/lib/pro/platform";

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** "Add these reminders?" for each doctor prescription not yet turned into a schedule (WP15.3). */
export function RxPrompt() {
  const { requests } = useProState();
  const { msg, run } = useRun();
  const waiting = requests.filter(
    (r) => r.patientId === PATIENT_ID && !r.rxImported && (r.notes.at(-1)?.rx?.length ?? 0) > 0,
  );
  if (!waiting.length) return <StatusMsg msg={msg} />;
  return (
    <>
      {waiting.map((r) => {
        const n = r.notes.at(-1)!;
        return (
          <Card key={r.id} className="space-y-2 ring-2 ring-accent">
            <p className="flex items-center gap-2 text-[15px] font-semibold text-primary-deep">
              <Pill className="h-5 w-5 text-accent" /> Add these reminders for {r.patientName}?
            </p>
            <p className="text-[12px] text-muted-foreground">
              Prescribed by {n.submittedBy}. The schedule follows the prescription exactly; the app
              never changes doses.
            </p>
            {n.rx!.map((x, i) => (
              <p key={i} className="text-[14px] text-foreground">
                {x.medicine} {x.strength} · {x.dose} · {x.frequency} · {x.days} days
              </p>
            ))}
            <PrimaryButton
              onClick={() =>
                run((s) => {
                  const res = fromPrescription(
                    n.rx!,
                    {
                      patientId: PATIENT_ID,
                      member: r.patientName,
                      startDate: today(),
                      noteRef: `${r.id}:v${n.version}`,
                    },
                    s.medicines,
                  );
                  return {
                    medicines: [...s.medicines, ...res.added],
                    reminders: [...res.reminders, ...s.reminders],
                    requests: s.requests.map((x) =>
                      x.id === r.id ? { ...x, rxImported: true } : x,
                    ),
                    audit: [
                      auditEntry(
                        r.patientName,
                        "Reminders created from prescription",
                        `${r.service} · ${r.id}`,
                      ),
                      ...s.audit,
                    ],
                  };
                }, "Reminders created from the prescription.")
              }
            >
              <BellPlus className="h-5 w-5" /> Add reminders
            </PrimaryButton>
          </Card>
        );
      })}
      <StatusMsg msg={msg} />
    </>
  );
}
