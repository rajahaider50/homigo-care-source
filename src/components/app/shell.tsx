import { Link, useRouterState, useRouter } from "@tanstack/react-router";
import {
  ChevronLeft,
  House,
  FolderHeart,
  CalendarPlus,
  ShieldCheck,
  UserRound,
  ClipboardList,
  MessageCircle,
  LayoutDashboard,
  Users,
} from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useLang } from "@/lib/i18n";
import { SpeakerButton } from "./speaker-button";
import { LangToggle } from "./lang-toggle";

export const logoUrl = "/favicon.png";

export function PrototypeTag({ light }: { light?: boolean }) {
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${light ? "bg-primary-foreground/15 text-primary-foreground ring-1 ring-primary-foreground/25" : "bg-accent-soft text-accent"}`}
    >
      Prototype
    </span>
  );
}

export function AppHeader({
  title,
  subtitle,
  back = true,
  right,
  children,
}: {
  title: string;
  subtitle?: string;
  back?: boolean;
  right?: ReactNode;
  children?: ReactNode;
}) {
  const router = useRouter();
  const { t } = useLang();
  return (
    <header className="header-gradient pt-safe sticky top-0 z-20 rounded-b-[28px] px-4 pb-5 text-primary-foreground shadow-float md:px-6 lg:rounded-b-[32px]">
      <div className="mx-auto w-full lg:max-w-3xl">
        <div className="grid grid-cols-[40px_minmax(0,1fr)_auto] items-center gap-2 pt-1">
          {back ? (
            <button
              aria-label={t("Back")}
              onClick={() => router.history.back()}
              className="press grid h-10 w-10 place-items-center rounded-full bg-primary-foreground/12 ring-1 ring-primary-foreground/20"
            >
              <ChevronLeft className="h-5 w-5 rtl:rotate-180" strokeWidth={2.4} />
            </button>
          ) : (
            <img src={logoUrl} alt="Homigo Care" className="h-10 w-10 rounded-xl bg-surface p-1" />
          )}
          <div className="min-w-0">
            <h1 className="truncate text-[19px] font-semibold">{t(title)}</h1>
            {subtitle && (
              <p className="truncate text-[13px] text-primary-foreground/75">{subtitle}</p>
            )}
          </div>
          <div className="flex items-center gap-2">
            {right ?? (
              <span className="hidden sm:inline-flex">
                <PrototypeTag light />
              </span>
            )}
            <LangToggle />
            <SpeakerButton />
          </div>
        </div>
        {children}
      </div>
    </header>
  );
}

const patientTabs = [
  { to: "/patient", label: "Home", icon: House },
  { to: "/book", label: "Book", icon: CalendarPlus },
  { to: "/bookings", label: "Bookings", icon: ClipboardList },
  { to: "/file", label: "Health File", icon: FolderHeart },
  { to: "/messages", label: "Chat", icon: MessageCircle },
] as const;
const proTabs = [
  { to: "/pro", label: "Home", icon: House },
  { to: "/pro/requests", label: "Requests", icon: ClipboardList },
  { to: "/pro/messages", label: "Chat", icon: MessageCircle },
  { to: "/pro/profile", label: "Profile", icon: UserRound },
] as const;
const adminTabs = [
  { to: "/admin", label: "Home", icon: LayoutDashboard },
  { to: "/admin/verify", label: "Verify", icon: ShieldCheck },
  { to: "/admin/bookings", label: "Bookings", icon: ClipboardList },
  { to: "/admin/people", label: "People", icon: Users },
  { to: "/admin/messages", label: "Inbox", icon: MessageCircle },
] as const;

/** Each panel (Patient, Professional, Admin) has its own tab bar; the role chooser at / has none. */
export function TabBar() {
  const path = useRouterState({ select: (s) => s.location.pathname }).replace(/\/$/, "") || "/";
  const { t } = useLang();
  if (!hasNav(path)) return null;
  const tabs =
    (path.startsWith("/pro") && !path.startsWith("/professional")) || path === "/upload"
      ? proTabs
      : path.startsWith("/admin") || path === "/settings"
        ? adminTabs
        : patientTabs;
  const home = tabs[0].to;
  return (
    <nav className="pb-safe fixed bottom-0 left-1/2 z-30 w-full max-w-[440px] -translate-x-1/2 border-t border-border/70 bg-surface/95 backdrop-blur-sm md:max-w-[760px] lg:bottom-0 lg:left-0 lg:top-0 lg:w-[240px] lg:max-w-none lg:translate-x-0 lg:border-e lg:border-t-0 lg:pb-0">
      <Link to="/" className="hidden items-center gap-3 px-5 pb-4 pt-6 lg:flex">
        <img
          src={logoUrl}
          alt="Homigo Care"
          className="h-11 w-11 rounded-xl bg-surface p-1 shadow-card"
        />
        <span className="font-display text-[18px] font-bold text-primary-deep">
          HOMIGO <span className="text-accent">CARE</span>
        </span>
      </Link>
      <ul
        className="grid px-1 pt-2 lg:!flex lg:flex-col lg:gap-1 lg:px-3"
        style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}
      >
        {tabs.map(({ to, label, icon: Icon }) => {
          const active = to === home ? path === to : path === to || path.startsWith(`${to}/`);
          return (
            <li key={to}>
              <Link
                to={to}
                className={`press flex flex-col items-center gap-1 py-1 text-[11px] font-medium lg:flex-row lg:gap-3 lg:rounded-2xl lg:px-3 lg:py-2.5 lg:text-[15px] ${active ? "text-primary lg:bg-primary-soft" : "text-muted-foreground lg:hover:bg-muted"}`}
              >
                <span
                  className={`grid h-8 w-12 place-items-center rounded-full transition-colors lg:w-8 ${active ? "bg-primary-soft" : ""}`}
                >
                  <Icon
                    className={`h-[22px] w-[22px] transition-transform ${active ? "scale-110" : ""}`}
                    strokeWidth={active ? 2.4 : 1.9}
                  />
                </span>
                {t(label)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Screens without the panel tab bar. */
export const hasNav = (path: string) => path !== "/" && path !== "/welcome";

export function Screen({ children }: { children: ReactNode }) {
  return (
    <div className="animate-screen mx-auto w-full space-y-4 px-4 pb-32 pt-4 md:px-6 lg:max-w-3xl lg:pb-16">
      {children}
    </div>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={cn("rounded-2xl bg-card p-4 shadow-card", className)}>{children}</div>;
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between px-1 pt-1">
      <h2 className="text-[17px] font-semibold text-primary-deep">{children}</h2>
      {action}
    </div>
  );
}

export function PrimaryButton({
  children,
  className = "",
  tone = "accent",
  ...p
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  tone?: "accent" | "primary" | "outline" | "danger";
}) {
  const tones = {
    accent: "accent-gradient text-accent-foreground shadow-accent",
    primary: "bg-primary text-primary-foreground",
    outline: "bg-surface text-primary-deep ring-1 ring-border",
    danger: "bg-destructive-soft text-destructive",
  };
  return (
    <button
      {...p}
      className={`press flex h-14 w-full items-center justify-center gap-2 rounded-2xl text-[16px] font-semibold ${tones[tone]} ${className}`}
    >
      {children}
    </button>
  );
}

export type Tier = "Gold" | "Silver" | "Verified";
export function TierBadge({ tier }: { tier: Tier }) {
  const map = {
    Gold: "bg-accent-soft text-accent",
    Silver: "bg-primary-soft text-primary",
    Verified: "bg-success-soft text-success",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-semibold ${map[tier]}`}
    >
      <ShieldCheck className="h-3.5 w-3.5" strokeWidth={2.6} /> {tier} tier
    </span>
  );
}

export function Avatar({
  initials,
  tone = "primary",
  size = 48,
}: {
  initials: string;
  tone?: "primary" | "accent" | "success";
  size?: number;
}) {
  const map = {
    primary: "bg-primary-soft text-primary",
    accent: "bg-accent-soft text-accent",
    success: "bg-success-soft text-success",
  };
  return (
    <div
      style={{ width: size, height: size }}
      className={`grid shrink-0 place-items-center rounded-full font-display text-[15px] font-semibold ring-2 ring-surface ${map[tone]}`}
    >
      {initials}
    </div>
  );
}
