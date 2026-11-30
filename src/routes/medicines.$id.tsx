import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ShieldAlert, Utensils, Info, BellPlus } from "lucide-react";
import { AppHeader, Card, PrimaryButton, Screen, SectionTitle } from "@/components/app/shell";
import { BlobImage } from "@/components/app/blob-view";
import { SpeakerButton } from "@/components/app/speaker-button";
import { Field, StatusMsg, inputCls, useRun } from "@/components/app/panels";
import { meta } from "@/lib/meta";
import { useProState } from "@/lib/pro/store";
import { PATIENT_ID } from "@/lib/pro/seed";
import { PRESET_TIMES, createReminder, type WithFood } from "@/lib/pro/medication";
import { notice } from "@/lib/pro/platform";
import { useLang } from "@/lib/i18n";
import box from "@/assets/medicine-box.jpg";

export const Route = createFileRoute("/medicines/$id")({
  head: () => meta("Medicine", "Box photo, how to take it, cautions and medication reminders."),
  component: MedicineDetail,
});

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

function MedicineDetail() {
  const { id } = Route.useParams();
  const { medicines, patients } = useProState();
  const { t, lang } = useLang();
  const me = patients.find((p) => p.id === PATIENT_ID)!;
  const m = medicines.find((x) => x.id === id);
  const [member, setMember] = useState(me.members[1] ?? me.name);
  const [dose, setDose] = useState("1 tablet");
  const [times, setTimes] = useState<string[]>([PRESET_TIMES.morning]);
  const [exact, setExact] = useState("");
  const [food, setFood] = useState<WithFood>("after");
  const [start, setStart] = useState(today());
  const [days, setDays] = useState("7");
  const [notes, setNotes] = useState("");
  const { msg, run } = useRun();
  if (!m)
    return (
      <>
        <AppHeader title="Medicine" />
        <Screen>
          <p className="text-center text-muted-foreground">Medicine not found.</p>
          <Link to="/medicines" className="block text-center font-semibold text-primary">
            Back to the library
          </Link>
        </Screen>
      </>
    );
  const spoken = {
    en: `${m.brand} ${m.strength}, ${m.generic}. Used for ${m.usedFor.en}. How to take: ${m.howToTake.en}. ${m.cautions?.en ?? ""} Follow your doctor's prescription. This app does not change your dose.`,
    ur: `${m.brand} ${m.strength}۔ یہ دوا ${m.usedFor.ur} کے لیے ہے۔ لینے کا طریقہ: ${m.howToTake.ur}۔ ${m.cautions?.ur ?? ""} اپنے ڈاکٹر کے نسخے پر عمل کریں۔`,
  };
  const presets: [keyof typeof PRESET_TIMES, string][] = [
    ["morning", "Morning"],
    ["noon", "Noon"],
    ["evening", "Evening"],
    ["night", "Night"],
  ];
  return (
    <>
      <AppHeader title={`${m.brand} ${m.strength}`} subtitle={`${m.generic} · ${m.form}`} />
      <Screen>
        <Card className="overflow-hidden p-0">
          <BlobImage
            id={m.photoBlobId}
            fallback={box}
            alt={`${m.brand} ${m.strength} medicine box`}
            className="aspect-[4/3] w-full object-cover"
          />
          <div className="flex items-center justify-between gap-3 p-4">
            <p
              className={`text-[13px] font-semibold ${m.prescriptionOnly ? "text-destructive" : "text-success"}`}
            >
              {m.prescriptionOnly ? t("Prescription required") : t("No prescription needed")}
            </p>
            <SpeakerButton light={false} text={spoken} />
          </div>
        </Card>
        <Card className="space-y-3">
          <div>
            <p className="text-[12px] font-semibold text-muted-foreground">{t("Used for")}</p>
            <p className={`text-[15px] ${lang === "ur" ? "font-urdu" : ""}`}>{m.usedFor[lang]}</p>
          </div>
          <div>
            <p className="flex items-center gap-1 text-[12px] font-semibold text-muted-foreground">
              <Utensils className="h-3.5 w-3.5" /> {t("How to take")}
            </p>
            <p className={`text-[15px] ${lang === "ur" ? "font-urdu" : ""}`}>{m.howToTake[lang]}</p>
          </div>
          {m.cautions && (
            <div>
              <p className="flex items-center gap-1 text-[12px] font-semibold text-muted-foreground">
                <ShieldAlert className="h-3.5 w-3.5" /> {t("Cautions")}
              </p>
              <p className={`text-[15px] ${lang === "ur" ? "font-urdu" : ""}`}>
                {m.cautions[lang]}
              </p>
            </div>
          )}
          <p className="flex gap-2 rounded-xl bg-primary-soft p-3 text-[13px] font-semibold text-primary-deep">
            <Info className="h-4 w-4 shrink-0" />{" "}
            {t("Follow your doctor's prescription. This app does not change your dose.")}
          </p>
        </Card>

        <SectionTitle>{t("Add reminder")}</SectionTitle>
        <Card className="space-y-3">
          <Field label="Family member">
            <select value={member} onChange={(e) => setMember(e.target.value)} className={inputCls}>
              {me.members.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </Field>
          <Field label="Dose (as prescribed)">
            <input value={dose} onChange={(e) => setDose(e.target.value)} className={inputCls} />
          </Field>
          <div>
            <p className="text-[13px] font-semibold text-primary-deep">Times per day</p>
            <div className="mt-1 grid grid-cols-4 gap-1.5">
              {presets.map(([k, l]) => {
                const v = PRESET_TIMES[k];
                const on = times.includes(v);
                return (
                  <button
                    key={k}
                    onClick={() => setTimes(on ? times.filter((x) => x !== v) : [...times, v])}
                    className={`press rounded-lg py-2 text-[12px] font-semibold ${on ? "bg-primary text-primary-foreground" : "bg-muted text-primary-deep"}`}
                  >
                    {l}
                    <span className="block text-[11px] opacity-80">{v}</span>
                  </button>
                );
              })}
            </div>
            <div className="mt-2 flex gap-2">
              <input
                type="time"
                value={exact}
                onChange={(e) => setExact(e.target.value)}
                aria-label="Exact time"
                className={inputCls}
              />
              <button
                onClick={() => exact && !times.includes(exact) && setTimes([...times, exact])}
                className="press shrink-0 rounded-xl bg-primary-soft px-3 text-[13px] font-semibold text-primary"
              >
                Add time
              </button>
            </div>
            <p className="mt-1 text-[12px] text-muted-foreground">
              Selected: {[...times].sort().join(", ") || "none"}
            </p>
          </div>
          <Field label="Food">
            <select
              value={food}
              onChange={(e) => setFood(e.target.value as WithFood)}
              className={inputCls}
            >
              <option value="with">With food</option>
              <option value="before">Before food</option>
              <option value="after">After food</option>
              <option value="any">Any time</option>
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Start date">
              <input
                type="date"
                value={start}
                onChange={(e) => setStart(e.target.value)}
                className={inputCls}
              />
            </Field>
            <Field label="Number of days">
              <input
                type="number"
                min={1}
                value={days}
                onChange={(e) => setDays(e.target.value)}
                className={inputCls}
              />
            </Field>
          </div>
          <Field label="Notes">
            <input value={notes} onChange={(e) => setNotes(e.target.value)} className={inputCls} />
          </Field>
          <StatusMsg msg={msg} />
          <PrimaryButton
            onClick={() =>
              run((s) => {
                const r = createReminder({
                  patientId: me.id,
                  member,
                  medicineId: m.id,
                  dose,
                  times,
                  withFood: food,
                  startDate: start,
                  days: Number(days),
                  notes,
                });
                return {
                  reminders: [r, ...s.reminders],
                  notices: [
                    notice(
                      me.id,
                      "Reminder added",
                      `${m.brand} for ${member} · ${r.times.join(", ")}`,
                      "Medicine reminders",
                    ),
                    ...s.notices,
                  ],
                };
              }, "Reminder added. You will see it on the Today screen.")
            }
          >
            <BellPlus className="h-5 w-5" /> {t("Add reminder")}
          </PrimaryButton>
        </Card>
      </Screen>
    </>
  );
}
