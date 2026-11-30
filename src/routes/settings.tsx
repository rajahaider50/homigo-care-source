import { createFileRoute } from "@tanstack/react-router";
import {
  Github,
  ExternalLink,
  Smartphone,
  Info,
  Languages,
  TimerReset,
  BellRing,
} from "lucide-react";
import { useState } from "react";
import { act, useProState } from "@/lib/pro/store";
import { useLang } from "@/lib/i18n";
import { ResetDemoButton } from "@/components/app/reset-demo";
import { AppHeader, Card, Screen, SectionTitle, logoUrl } from "@/components/app/shell";
import { meta } from "@/lib/meta";

export const Route = createFileRoute("/settings")({
  head: () => meta("Settings", "App settings and developer downloads."),
  component: Settings,
});

function Settings() {
  const { lang, setLang } = useLang();
  const { skipCooldown } = useProState();
  const [perm, setPerm] = useState<string>(() =>
    typeof Notification === "undefined" ? "unsupported" : Notification.permission,
  );
  return (
    <>
      <AppHeader title="Settings" subtitle="Admin · local prototype" />
      <Screen>
        <Card className="flex items-center gap-3">
          <img src={logoUrl} alt="Homigo Care" className="h-14 w-14 rounded-2xl" />
          <div>
            <p className="text-[17px] font-semibold text-primary-deep">Homigo Care</p>
            <p className="text-[13px] text-muted-foreground">Version 1.0 · Prototype</p>
          </div>
        </Card>
        <SectionTitle>Language</SectionTitle>
        <Card className="space-y-3">
          <p className="flex items-center gap-2 text-[14px] text-muted-foreground">
            <Languages className="h-5 w-5 text-primary" /> Patient screens, read-aloud and layout
            direction follow this choice.
          </p>
          <div className="grid grid-cols-2 gap-2">
            {(["en", "ur"] as const).map((l) => (
              <button
                key={l}
                onClick={() => setLang(l)}
                className={`press h-12 rounded-xl text-[15px] font-semibold ${lang === l ? "bg-primary text-primary-foreground" : "bg-muted text-primary-deep"}`}
              >
                {l === "en" ? "English" : <span className="font-urdu">اردو</span>}
              </button>
            ))}
          </div>
        </Card>
        <SectionTitle>Demo controls</SectionTitle>
        <Card className="space-y-4">
          <label className="flex items-center gap-3">
            <TimerReset className="h-5 w-5 shrink-0 text-primary" />
            <span className="flex-1 text-[14px] text-foreground">
              Skip the 7-day wait after a failed test phase (demo only)
            </span>
            <input
              type="checkbox"
              checked={skipCooldown}
              onChange={(e) => act(() => ({ skipCooldown: e.target.checked }))}
              className="h-5 w-5 accent-[var(--color-primary)]"
            />
          </label>
          <div className="flex items-center gap-3">
            <BellRing className="h-5 w-5 shrink-0 text-primary" />
            <span className="flex-1 text-[14px] text-foreground">
              Browser notifications for medicine reminders: <b>{perm}</b>
            </span>
            {perm === "default" && (
              <button
                onClick={() => void Notification.requestPermission().then(setPerm)}
                className="press rounded-full bg-primary-soft px-3 py-1.5 text-[13px] font-semibold text-primary"
              >
                Allow
              </button>
            )}
          </div>
          <ResetDemoButton />
        </Card>
        <SectionTitle>Developer</SectionTitle>
        <Card className="space-y-4">
          <div className="flex items-center gap-3">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-primary-soft text-primary">
              <Github className="h-6 w-6" />
            </span>
            <div className="min-w-0">
              <p className="text-[16px] font-semibold text-primary-deep">Full source code</p>
              <p className="text-[13px] text-muted-foreground">
                Project repository · GitHub access required
              </p>
            </div>
          </div>
          <a
            href="https://github.com/rajahaider50/homigo-care-source"
            target="_blank"
            rel="noopener noreferrer"
            className="press accent-gradient shadow-accent flex h-14 items-center justify-center gap-2 rounded-2xl text-[16px] font-semibold text-accent-foreground"
          >
            <ExternalLink className="h-5 w-5" /> Open GitHub repository
          </a>
        </Card>
        <Card className="flex gap-3">
          <Smartphone className="h-5 w-5 shrink-0 text-primary" />
          <p className="text-[13px] text-muted-foreground">
            The Android app bundles this app and works offline. Rebuild it with the steps in
            ANDROID_APK.md, or from the repository's GitHub Actions workflow.
          </p>
        </Card>
        <div className="flex gap-2 px-1 text-[12px] text-muted-foreground">
          <Info className="h-4 w-4 shrink-0" /> The repository source requires a GitHub account with
          access.
        </div>
      </Screen>
    </>
  );
}
