import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ChevronRight, ShieldCheck, House, HeartPulse } from "lucide-react";
import { logoUrl } from "@/components/app/shell";
import { LangToggle } from "@/components/app/lang-toggle";
import { SpeakerButton } from "@/components/app/speaker-button";
import { meta } from "@/lib/meta";
import { useLang } from "@/lib/i18n";

import { WELCOMED_KEY } from "@/lib/welcome";

export const Route = createFileRoute("/welcome")({
  head: () =>
    meta(
      "Welcome",
      "Professional home care with verified nurses and doctors. Because care begins at home.",
    ),
  component: Welcome,
});

/** Inline illustrations in the brand teal and orange. */
function Art({ i }: { i: number }) {
  const Icon = [House, ShieldCheck, HeartPulse][i] ?? House;
  return (
    <svg viewBox="0 0 240 200" className="mx-auto h-56 w-full max-w-xs" aria-hidden>
      <circle cx="120" cy="100" r="88" className="fill-primary-soft" />
      <circle cx="120" cy="100" r="62" className="fill-surface" />
      <circle cx="190" cy="40" r="14" className="fill-accent-soft" />
      <circle cx="44" cy="160" r="10" className="fill-accent" opacity="0.6" />
      <foreignObject x="80" y="60" width="80" height="80">
        <div className="grid h-full w-full place-items-center text-primary">
          <Icon className="h-16 w-16" strokeWidth={1.6} />
        </div>
      </foreignObject>
    </svg>
  );
}

const slides = [
  ["Professional Home Care", "Book verified nurses and doctors to come to your home."],
  [
    "Verified & Trusted Professionals",
    "Every nurse and doctor is document-checked and tested before joining.",
  ],
  [
    "Your Safety is Our Priority",
    "Notes are mandatory, records are patient-controlled, and SOS is always one press away.",
  ],
] as const;

function Welcome() {
  const nav = useNavigate();
  const { t, lang } = useLang();
  const [splash, setSplash] = useState(true);
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = window.setTimeout(() => setSplash(false), 2000);
    return () => window.clearTimeout(id);
  }, []);
  const finish = () => {
    try {
      localStorage.setItem(WELCOMED_KEY, "1");
    } catch {
      /* blocked */
    }
    void nav({ to: "/" });
  };

  if (splash)
    return (
      <div className="header-gradient grid min-h-screen place-items-center px-6 text-primary-foreground">
        <div className="animate-screen text-center">
          <img
            src={logoUrl}
            alt="Homigo Care"
            className="mx-auto h-24 w-24 rounded-3xl bg-surface p-2 shadow-float"
          />
          <p className="mt-5 font-display text-[30px] font-bold">
            HOMIGO <span className="text-accent">CARE</span>
          </p>
          <p
            className={`mt-1 text-[15px] text-primary-foreground/80 ${lang === "ur" ? "font-urdu" : ""}`}
          >
            {t("Because Care Begins at Home")}
          </p>
          <div className="mt-8 flex justify-center gap-2" aria-label="Loading">
            {[0, 1, 2].map((d) => (
              <span
                key={d}
                className="h-2.5 w-2.5 animate-bounce rounded-full bg-accent"
                style={{ animationDelay: `${d * 0.15}s` }}
              />
            ))}
          </div>
        </div>
      </div>
    );

  const [title, body] = slides[i]!;
  return (
    <div className="flex min-h-screen flex-col px-6 pb-10 pt-safe">
      <div className="flex items-center justify-between pt-3">
        <div className="flex gap-2">
          <LangToggle light={false} />
          <SpeakerButton light={false} />
        </div>
        <button
          onClick={finish}
          className="press rounded-full px-3 py-2 text-[15px] font-semibold text-muted-foreground"
        >
          {t("Skip")}
        </button>
      </div>
      <div key={i} className="animate-screen flex flex-1 flex-col justify-center text-center">
        <Art i={i} />
        <h1 className="mt-6 text-[26px] font-semibold text-primary-deep">{t(title)}</h1>
        <p className="mx-auto mt-3 max-w-sm text-[16px] text-muted-foreground">{t(body)}</p>
      </div>
      <div className="mx-auto w-full max-w-sm">
        <div className="mb-6 flex justify-center gap-2">
          {slides.map((_, d) => (
            <span
              key={d}
              className={`h-2 rounded-full transition-all ${d === i ? "w-7 bg-primary" : "w-2 bg-border"}`}
            />
          ))}
        </div>
        <button
          onClick={() => (i < slides.length - 1 ? setI(i + 1) : finish())}
          className="press accent-gradient shadow-accent flex h-14 w-full items-center justify-center gap-2 rounded-2xl text-[16px] font-semibold text-accent-foreground"
        >
          {i < slides.length - 1 ? t("Next") : t("Get Started")}
          <ChevronRight className="h-5 w-5 rtl:rotate-180" />
        </button>
      </div>
    </div>
  );
}
