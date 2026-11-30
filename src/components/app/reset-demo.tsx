import { useState } from "react";
import { RotateCcw, TriangleAlert } from "lucide-react";
import { resetDemo } from "@/lib/pro/store";
import { useLang } from "@/lib/i18n";

/** Restores seed data after a confirm step: real data entered on this device is erased. */
export function ResetDemoButton() {
  const { t } = useLang();
  const [ask, setAsk] = useState(false);
  const [done, setDone] = useState(false);
  if (done)
    return (
      <p role="status" className="text-[13px] font-semibold text-success">
        Demo data restored.
      </p>
    );
  if (!ask)
    return (
      <button
        onClick={() => setAsk(true)}
        className="press flex items-center gap-1.5 text-[13px] font-semibold text-muted-foreground underline-offset-4 hover:underline"
      >
        <RotateCcw className="h-4 w-4" /> {t("Reset demo data")}
      </button>
    );
  return (
    <div
      role="alertdialog"
      aria-label="Confirm reset"
      className="w-full space-y-3 rounded-2xl bg-destructive-soft p-4 text-start"
    >
      <p className="flex gap-2 text-[14px] font-semibold text-destructive">
        <TriangleAlert className="h-5 w-5 shrink-0" />
        This erases ALL data on this device, including real documents, photos and videos you
        entered.
      </p>
      <div className="grid grid-cols-2 gap-2">
        <button
          onClick={() => setAsk(false)}
          className="press h-11 rounded-xl bg-surface text-[14px] font-semibold text-primary-deep"
        >
          Cancel
        </button>
        <button
          onClick={() => {
            void resetDemo().then(() => setDone(true));
          }}
          className="press h-11 rounded-xl bg-destructive text-[14px] font-semibold text-destructive-foreground"
        >
          Erase and reset
        </button>
      </div>
    </div>
  );
}
