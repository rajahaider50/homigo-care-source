import { createFileRoute, Link } from "@tanstack/react-router";
import { BadgeCheck, Building2, Check, Info, Star, Briefcase } from "lucide-react";
import { AppHeader, Card, PrimaryButton, Screen, SectionTitle } from "@/components/app/shell";
import { BadgeChip, ProPhoto, proStats, verifiedItems } from "@/components/app/credential-card";
import { DemoTag } from "@/components/app/doc-review";
import { Stars } from "@/components/app/panels";
import { meta } from "@/lib/meta";
import { useProState } from "@/lib/pro/store";
import { fmtDate, ROLE_FIELDS } from "@/lib/pro/labels";
import { REGISTER_DOC, roleLabel } from "@/lib/pro/rules";

export const Route = createFileRoute("/professional/$id")({
  head: () =>
    meta(
      "Professional profile",
      "Verified documents, register check, badges, ratings and services of a Homigo Care professional.",
    ),
  component: PublicProfile,
});

const fmt = (n: number) => `Rs ${n.toLocaleString("en-PK")}`;

function PublicProfile() {
  const { id } = Route.useParams();
  const { pros, ratings, requests, services, facilities } = useProState();
  const p = pros.find((x) => x.id === id);
  if (!p || p.verification !== "approved")
    return (
      <>
        <AppHeader title="Professional profile" />
        <Screen>
          <p className="py-10 text-center text-muted-foreground">
            This professional is not verified or was not found.
          </p>
          <Link to="/services" className="block text-center font-semibold text-primary">
            See verified professionals
          </Link>
        </Screen>
      </>
    );
  const st = proStats(p, ratings, requests);
  const reg = p.docs.find((d) => d.id === REGISTER_DOC[p.role].docId)?.registerCheck;
  const items = verifiedItems(p);
  const offered = services.filter((s) => p.approvedServices.includes(s.name) && s.active);
  const worksAt = facilities.filter(
    (f) => f.doctorIds.includes(p.id) && f.verification === "approved",
  );
  const reviews = ratings.filter((r) => r.proId === p.id && !r.hidden);
  return (
    <>
      <AppHeader title="Professional profile">
        <div className="mt-5 grid grid-cols-[80px_minmax(0,1fr)] items-center gap-4">
          <div className="relative h-20 w-20">
            <div className="h-20 w-20 overflow-hidden rounded-3xl bg-surface">
              <ProPhoto p={p} size={80} />
            </div>
            <BadgeCheck className="absolute -bottom-1 -end-1 h-7 w-7 rounded-full bg-surface fill-success text-surface" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-[22px] font-semibold">{p.name}</p>
            <p className="text-[14px] text-primary-foreground/75">
              {roleLabel(p.role)} · {p.experienceYears} yrs
            </p>
          </div>
        </div>
      </AppHeader>
      <Screen>
        {p.role === "Student Nurse" && (
          <Card className="flex gap-3 bg-accent-soft shadow-none">
            <Info className="h-5 w-5 shrink-0 text-accent" />
            <p className="text-[13px] font-medium text-primary-deep">
              Supervised services only. Works under a registered nurse's supervision.
            </p>
          </Card>
        )}
        <div className="grid grid-cols-3 gap-2">
          <Card className="p-3 text-center">
            <Star className="mx-auto h-5 w-5 fill-accent text-accent" />
            <p className="mt-1 text-[18px] font-bold text-primary-deep">
              {st.count ? st.avg.toFixed(1) : "New"}
            </p>
            <p className="text-[12px] text-muted-foreground">{st.count} reviews</p>
          </Card>
          <Card className="p-3 text-center">
            <Briefcase className="mx-auto h-5 w-5 text-primary" />
            <p className="mt-1 text-[18px] font-bold text-primary-deep">{st.visits}</p>
            <p className="text-[12px] text-muted-foreground">Completed visits</p>
          </Card>
          <Card className="grid place-items-center p-3">
            {p.assessment.badge ? (
              <BadgeChip badge={p.assessment.badge} />
            ) : (
              <span className="text-[12px] text-muted-foreground">No badge</span>
            )}
          </Card>
        </div>
        <SectionTitle>
          Verified by Homigo Care{p.reviewedAt && ` on ${fmtDate(p.reviewedAt.slice(0, 10))}`}
        </SectionTitle>
        <Card className="space-y-3">
          {items.map(([l, at]) => (
            <div key={l} className="flex items-center gap-3">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-success-soft">
                <Check className="h-4 w-4 text-success" strokeWidth={3} />
              </span>
              <p className="text-[15px] text-foreground">
                {l}, <span className="text-muted-foreground">{fmtDate(at.slice(0, 10))}</span>
              </p>
            </div>
          ))}
          {reg && (
            <p className="border-t border-border pt-2 text-[13px] text-muted-foreground">
              Checked against the {reg.source} register on {fmtDate(reg.checkedAt.slice(0, 10))}
              {!reg.live && <DemoTag />}
            </p>
          )}
        </Card>
        {(p.affiliation || worksAt.length > 0) && (
          <Card className="space-y-1">
            {p.affiliation && (
              <p className="flex items-center gap-2 text-[14px] text-foreground">
                <Building2 className="h-4 w-4 text-primary" /> {p.affiliation.name}
                {p.affiliation.department && ` · ${p.affiliation.department}`}
              </p>
            )}
            {worksAt.map((f) => (
              <Link
                key={f.id}
                to="/facilities/$id"
                params={{ id: f.id }}
                className="block text-[13px] font-semibold text-primary"
              >
                Works at {f.name}
              </Link>
            ))}
          </Card>
        )}
        {ROLE_FIELDS[p.role].some(([k]) => p.roleDetails?.[k]) && (
          <Card className="grid grid-cols-2 gap-2 text-[13px]">
            {ROLE_FIELDS[p.role]
              .filter(([k]) => p.roleDetails?.[k])
              .map(([k, label]) => (
                <div key={k} className="col-span-2 grid grid-cols-subgrid">
                  <span className="text-muted-foreground">{label}</span>
                  <span className="text-foreground">{p.roleDetails?.[k]}</span>
                </div>
              ))}
          </Card>
        )}
        <SectionTitle>Services & prices</SectionTitle>
        <Card className="space-y-2">
          {offered.map((s) => (
            <div key={s.name} className="flex justify-between gap-2 text-[14px]">
              <span className="text-foreground">{s.name}</span>
              <span className="font-semibold text-primary">{fmt(s.price)}</span>
            </div>
          ))}
        </Card>
        {reviews.length > 0 && (
          <>
            <SectionTitle>Patient feedback</SectionTitle>
            <Card className="space-y-3">
              {reviews.map((r) => (
                <div key={r.id}>
                  <Stars n={r.stars} />
                  <p className="text-[14px] text-foreground">{r.text || "No comment"}</p>
                </div>
              ))}
            </Card>
          </>
        )}
        <Link to="/book" search={{ pro: p.id }}>
          <PrimaryButton>Book {p.name.replace("Dr. ", "").split(" ")[0]}</PrimaryButton>
        </Link>
      </Screen>
    </>
  );
}
