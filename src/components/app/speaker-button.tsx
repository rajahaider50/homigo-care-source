import { useEffect, useRef, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { Volume2, Square, X } from "lucide-react";
import { HELP, helpKeyFor } from "@/lib/help-text";
import { useLang } from "@/lib/i18n";

let stopCurrent: (() => void) | null = null;

/**
 * Reads the current screen aloud. Order: recorded clip, then the browser voice, then a text sheet.
 * Plays only after a tap; leaving the screen stops playback.
 */
export function SpeakerButton({
  light = true,
  text,
}: {
  light?: boolean;
  text?: { en: string; ur: string };
}) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { lang, t } = useLang();
  const key = helpKeyFor(path);
  const body = (text ?? HELP[key] ?? HELP["patient"]!)[lang];
  const [playing, setPlaying] = useState(false);
  const [sheet, setSheet] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);

  const stop = () => {
    audio.current?.pause();
    audio.current = null;
    if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
    setPlaying(false);
  };
  useEffect(() => stop, [path, lang]);

  const speakWithVoice = () => {
    if (typeof speechSynthesis === "undefined" || typeof SpeechSynthesisUtterance === "undefined")
      return false;
    const want = lang === "ur" ? "ur" : "en";
    const voice = speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith(want));
    if (!voice) return false;
    const u = new SpeechSynthesisUtterance(body);
    u.voice = voice;
    u.lang = lang === "ur" ? "ur-PK" : "en-US";
    u.rate = 0.95;
    u.onend = () => setPlaying(false);
    u.onerror = () => setPlaying(false);
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
    return true;
  };

  const play = () => {
    if (playing) return stop();
    stopCurrent?.();
    stopCurrent = stop;
    setPlaying(true);
    const clip = text ? null : new Audio(`/audio/${lang}/${key}.mp3`);
    const fallback = () => {
      audio.current = null;
      if (!speakWithVoice()) {
        setPlaying(false);
        setSheet(true);
      }
    };
    if (!clip) return fallback();
    audio.current = clip;
    clip.onended = () => setPlaying(false);
    clip.onerror = fallback;
    clip.play().catch(fallback);
  };

  return (
    <>
      <button
        type="button"
        aria-label={playing ? t("Stop") : t("Listen")}
        aria-pressed={playing}
        onClick={play}
        className={`press relative grid h-10 w-10 shrink-0 place-items-center rounded-full ${light ? "bg-primary-foreground/12 ring-1 ring-primary-foreground/20" : "bg-primary-soft text-primary"}`}
      >
        {playing ? <Square className="h-4 w-4 fill-current" /> : <Volume2 className="h-5 w-5" />}
        {playing && (
          <span className="absolute inset-0 animate-ping rounded-full ring-2 ring-accent/60" />
        )}
      </button>
      {sheet && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-foreground/40"
          onClick={() => setSheet(false)}
        >
          <div
            role="dialog"
            aria-label="Screen description"
            onClick={(e) => e.stopPropagation()}
            dir={lang === "ur" ? "rtl" : "ltr"}
            className="animate-screen w-full max-w-lg rounded-t-3xl bg-card p-5 text-foreground shadow-float"
          >
            <div className="flex items-start justify-between gap-3">
              <p className="flex items-center gap-2 text-[15px] font-semibold text-primary-deep">
                <Volume2 className="h-5 w-5 text-primary" /> {t("Listen")}
              </p>
              <button
                aria-label="Close"
                onClick={() => setSheet(false)}
                className="press grid h-9 w-9 place-items-center rounded-full bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p
              className={`mt-3 text-[16px] leading-relaxed ${lang === "ur" ? "font-urdu text-[18px]" : ""}`}
            >
              {body}
            </p>
            <p className="mt-3 text-[12px] text-muted-foreground">
              Audio not available on this device.
            </p>
          </div>
        </div>
      )}
    </>
  );
}
