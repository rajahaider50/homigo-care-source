import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, Clock, MapPin, Phone } from "lucide-react";
import { AppHeader, Card, Screen, SectionTitle } from "@/components/app/shell";
import { DemoTag } from "@/components/app/doc-review";
import { CredentialCard } from "@/components/app/credential-card";
import { meta } from "@/lib/meta";
import { useProState } from "@/lib/pro/store";
import { fmtDate } from "@/lib/pro/labels";

export const Route = createFileRoute("/facilities/$id")({
  head: () =>
    meta(
      "Facility profile",
      "Verified documents, services, opening hours and doctors of a facility.",
    ),
  component: FacilityProfile,
});

function FacilityProfile() {
  const { id } = Route.useParams();
  const { facilities, pros, ratings, requests } = useProState();
  const f = facilities.find((x) => x.id === id && x.verification === "approved");
  if (!f)
    return (
      <>
        <AppHeader title="Facility" />
        <Screen>
          <p className="text-center text-muted-foreground">
            This facility is not verified or was not found.
          </p>
          <Link to="/facilities" className="block text-center font-semibold text-primary">
            All facilities
          </Link>
        </Screen>
      </>
    );
  const doctors = pros.filter((p) => f.doctorIds.includes(p.id) && p.verification === "approved");
  return (
    <>
      <AppHeader title={f.name} subtitle={`${f.kind} · ${f.area}`} />
      <Screen>
        <Card className="space-y-2">
          <p className="text-[14px] text-foreground">{f.about}</p>
          <p className="flex items-center gap-2 text-[14px]">
            <MapPin className="h-4 w-4 text-primary" /> {f.area}
          </p>
          <p className="flex items-center gap-2 text-[14px]">
            <Clock className="h-4 w-4 text-primary" /> {f.hours}
          </p>
          <p className="flex items-center gap-2 text-[14px]">
            <Phone className="h-4 w-4 text-primary" /> {f.contact}
          </p>
          {f.demo && (
            <p className="text-[12px] text-muted-foreground">
              Fictional demo partner <DemoTag />
            </p>
          )}
        </Card>
        <SectionTitle>
          Verified by Homigo Care{f.verifiedAt && ` on ${fmtDate(f.verifiedAt.slice(0, 10))}`}
        </SectionTitle>
        <Card className="space-y-2.5">
          {f.docs
            .filter((d) => d.status === "verified")
            .map((d) => (
              <div key={d.id} className="flex items-start gap-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-success-soft">
                  <Check className="h-4 w-4 text-success" strokeWidth={3} />
                </span>
                <div className="min-w-0">
                  <p className="text-[14px] text-foreground">
                    {d.name}
                    {d.verifiedAt && (
                      <span className="text-muted-foreground">
                        , {fmtDate(d.verifiedAt.slice(0, 10))}
                      </span>
                    )}
                  </p>
                  {d.registerCheck && (
                    <p className="text-[12px] text-muted-foreground">
                      Register check: {d.registerCheck.result === "match" ? "match" : "no match"} on{" "}
                      {fmtDate(d.registerCheck.checkedAt.slice(0, 10))}
                      {!d.registerCheck.live && <DemoTag />}
                    </p>
                  )}
                </div>
              </div>
            ))}
        </Card>
        <SectionTitle>Services offered</SectionTitle>
        <div className="flex flex-wrap gap-2">
          {f.services.map((s) => (
            <span
              key={s}
              className="rounded-full bg-card px-3 py-1.5 text-[13px] font-semibold text-primary-deep shadow-card"
            >
              {s}
            </span>
          ))}
        </div>
        {doctors.length > 0 && (
          <>
            <SectionTitle>Doctors working here</SectionTitle>
            {doctors.map((p) => (
              <CredentialCard key={p.id} p={p} ratings={ratings} requests={requests} />
            ))}
          </>
        )}
      </Screen>
    </>
  );
}
