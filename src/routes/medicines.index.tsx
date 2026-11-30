import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Search, ChevronRight, FileWarning, BellRing } from "lucide-react";
import { AppHeader, Card, Screen } from "@/components/app/shell";
import { BlobImage } from "@/components/app/blob-view";
import { meta } from "@/lib/meta";
import { useProState } from "@/lib/pro/store";
import { searchMedicines } from "@/lib/pro/medication";
import { useLang } from "@/lib/i18n";
import box from "@/assets/medicine-box.jpg";

export const Route = createFileRoute("/medicines/")({
  head: () =>
    meta(
      "Medicine library",
      "Search medicines by brand or generic name and see the real box photo.",
    ),
  component: Medicines,
});

function Medicines() {
  const { medicines } = useProState();
  const { t, lang } = useLang();
  const [q, setQ] = useState("");
  const list = searchMedicines(medicines, q);
  return (
    <>
      <AppHeader title="Medicine library" subtitle="Find a medicine by its box">
        <label className="mt-4 flex h-12 items-center gap-2 rounded-2xl bg-surface px-3 text-foreground">
          <Search className="h-5 w-5 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t("Search medicine by name")}
            aria-label={t("Search medicine by name")}
            className="h-full w-full bg-transparent text-[15px] outline-none"
          />
        </label>
      </AppHeader>
      <Screen>
        <Link
          to="/reminders"
          className="press flex items-center gap-3 rounded-2xl bg-accent-soft p-4"
        >
          <BellRing className="h-6 w-6 text-accent" />
          <span className="flex-1 text-[15px] font-semibold text-primary-deep">
            {t("Today's medicines")}
          </span>
          <ChevronRight className="h-5 w-5 text-muted-foreground rtl:rotate-180" />
        </Link>
        {list.length === 0 && (
          <p className="py-8 text-center text-muted-foreground">No medicine matches "{q}".</p>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          {list.map((m) => (
            <Link key={m.id} to="/medicines/$id" params={{ id: m.id }} className="press block">
              <Card className="grid grid-cols-[88px_minmax(0,1fr)] gap-3 p-3">
                <BlobImage
                  id={m.photoBlobId}
                  fallback={box}
                  alt={`${m.brand} ${m.strength} box`}
                  className="h-[88px] w-[88px] rounded-xl object-cover"
                />
                <div className="min-w-0">
                  <p className="truncate text-[16px] font-semibold text-primary-deep">
                    {m.brand}{" "}
                    <span className="text-[13px] font-normal text-muted-foreground">
                      {m.strength}
                    </span>
                  </p>
                  <p className="truncate text-[13px] text-muted-foreground">
                    {m.generic} · {m.form}
                  </p>
                  <p className={`text-[13px] text-foreground ${lang === "ur" ? "font-urdu" : ""}`}>
                    {m.usedFor[lang]}
                  </p>
                  <p
                    className={`mt-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${m.prescriptionOnly ? "bg-destructive-soft text-destructive" : "bg-success-soft text-success"}`}
                  >
                    {m.prescriptionOnly && <FileWarning className="h-3 w-3" />}
                    {m.prescriptionOnly ? t("Prescription required") : t("No prescription needed")}
                  </p>
                </div>
              </Card>
            </Link>
          ))}
        </div>
        <p className="px-1 text-[12px] text-muted-foreground">
          Box photos are shown for identification only, not endorsement. This app does not give
          medical advice, calculate doses or check drug interactions.
        </p>
      </Screen>
    </>
  );
}
