import { Languages } from "lucide-react";
import { useLang } from "@/lib/i18n";

/** English / اردو switch, remembered on this device. */
export function LangToggle({ light = true }: { light?: boolean }) {
  const { lang, setLang } = useLang();
  return (
    <button
      type="button"
      onClick={() => setLang(lang === "en" ? "ur" : "en")}
      aria-label={lang === "en" ? "Switch to Urdu" : "Switch to English"}
      className={`press flex h-10 shrink-0 items-center gap-1 rounded-full px-2.5 text-[13px] font-semibold ${light ? "bg-primary-foreground/12 ring-1 ring-primary-foreground/20" : "bg-primary-soft text-primary"}`}
    >
      <Languages className="h-4 w-4" />
      <span className={lang === "en" ? "font-urdu text-[13px] leading-none" : ""}>
        {lang === "en" ? "اردو" : "EN"}
      </span>
    </button>
  );
}
