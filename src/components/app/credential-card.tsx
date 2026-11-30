import { Link } from "@tanstack/react-router";
import { BadgeCheck, Award, Building2, ChevronRight, ShieldCheck } from "lucide-react";
import { Avatar, Card } from "./shell";
import { BlobImage } from "./blob-view";
import { DemoTag } from "./doc-review";
import { Stars } from "./panels";
import { fmtDate } from "@/lib/pro/labels";
import {
  REGISTER_DOC,
  needsInterview,
  roleLabel,
  type Badge,
  type Professional,
} from "@/lib/pro/rules";
import type { Rating } from "@/lib/pro/platform";
import type { ServiceRequest } from "@/lib/pro/rules";

const BADGE_TONE: Record<Badge, string> = {
  Certified: "bg-primary-soft text-primary",
  Excellence: "bg-accent-soft text-accent",
  Elite: "bg-success-soft text-success",
};
export function BadgeChip({ badge }: { badge: Badge }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-semibold ${BADGE_TONE[badge]}`}
    >
      <Award className="h-3.5 w-3.5" /> {badge}
    </span>
  );
}

export function ProPhoto({ p, size = 56 }: { p: Professional; size?: number }) {
  if (p.photoBlobId)
    return (
      <BlobImage
        id={p.photoBlobId}
        alt={p.name}
        className="h-full w-full shrink-0 rounded-full object-cover"
      />
    );
  return <Avatar initials={p.initials} size={size} />;
}

export function proStats(p: Professional, ratings: Rating[], requests: ServiceRequest[]) {
  const rs = ratings.filter((r) => r.proId === p.id && !r.hidden);
  const avg = rs.length ? rs.reduce((a, r) => a + r.stars, 0) / rs.length : 0;
  const visits = requests.filter((r) => r.assignedTo === p.id && r.status === "completed").length;
  return { avg, count: rs.length, visits };
}

/** Verified items with dates, built from the admin's per-document review (WP6). */
export function verifiedItems(p: Professional) {
  const by = (ids: string[]) => p.docs.find((d) => ids.includes(d.id) && d.status === "verified");
  const items: [string, string | undefined][] = [
    ["Identity (CNIC)", by(["cnic"])?.verifiedAt],
    ["Council registration", by(["pnc", "pmdc"])?.verifiedAt],
    ["Degree / education", by(["degree", "mbbs", "bonafide", "transcript"])?.verifiedAt],
    ["Specialist degree", by(["specDegree"])?.verifiedAt],
    ["Experience", by(["experience", "supervisorLetter"])?.verifiedAt],
    ["Affiliation", by(["affiliation"])?.verifiedAt],
  ];
  if (needsInterview(p.role)) items.push(["Video interview reviewed", p.interview?.review?.at]);
  return items.filter(([, at]) => at) as [string, string][];
}

/** Compact card for booking lists; opens the public profile. */
export function CredentialCard({
  p,
  ratings,
  requests,
  selected,
}: {
  p: Professional;
  ratings: Rating[];
  requests: ServiceRequest[];
  selected?: boolean;
}) {
  const st = proStats(p, ratings, requests);
  const reg = p.docs.find((d) => d.id === REGISTER_DOC[p.role].docId)?.registerCheck;
  return (
    <Card className={`space-y-2 ring-2 ${selected ? "ring-primary" : "ring-transparent"}`}>
      <div className="grid grid-cols-[56px_minmax(0,1fr)] items-center gap-3">
        <div className="h-14 w-14 overflow-hidden rounded-full">
          <ProPhoto p={p} />
        </div>
        <div className="min-w-0">
          <p className="flex items-center gap-1 truncate text-[16px] font-semibold text-primary-deep">
            {p.name}{" "}
            {p.verification === "approved" && (
              <BadgeCheck className="h-4 w-4 shrink-0 text-success" />
            )}
          </p>
          <p className="truncate text-[13px] text-muted-foreground">{roleLabel(p.role)}</p>
          <p className="flex items-center gap-1 text-[12px] text-muted-foreground">
            <Stars n={Math.round(st.avg)} size={12} /> {st.count ? st.avg.toFixed(1) : "New"} ·{" "}
            {st.visits} visits
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {p.assessment.badge && <BadgeChip badge={p.assessment.badge} />}
        {p.reviewedAt && (
          <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2.5 py-1 text-[12px] font-semibold text-success">
            <ShieldCheck className="h-3.5 w-3.5" /> Verified {fmtDate(p.reviewedAt.slice(0, 10))}
          </span>
        )}
      </div>
      {reg && (
        <p className="text-[12px] text-muted-foreground">
          Checked against the {reg.source} register on {fmtDate(reg.checkedAt.slice(0, 10))}
          {!reg.live && <DemoTag />}
        </p>
      )}
      {p.affiliation && (
        <p className="flex items-center gap-1 text-[12px] text-muted-foreground">
          <Building2 className="h-3.5 w-3.5" /> {p.affiliation.name}
        </p>
      )}
      <Link
        to="/professional/$id"
        params={{ id: p.id }}
        onClick={(e) => e.stopPropagation()}
        className="flex items-center gap-1 text-[13px] font-semibold text-primary"
      >
        View full profile <ChevronRight className="h-4 w-4 rtl:rotate-180" />
      </Link>
    </Card>
  );
}
