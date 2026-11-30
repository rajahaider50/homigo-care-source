import { useState } from "react";
import { ChevronDown, FileText, Landmark, Check, X } from "lucide-react";
import { Card, PrimaryButton } from "./shell";
import { BlobPreview } from "./blob-view";
import { inputCls } from "./panels";
import { fmtStamp } from "@/lib/pro/labels";
import { maskReg } from "@/lib/pro/platform";
import type { CredentialDoc, DocStatus, RegisterSource } from "@/lib/pro/rules";

const chip: Record<DocStatus, string> = {
  verified: "bg-success-soft text-success",
  checking: "bg-accent-soft text-accent",
  uploaded: "bg-primary-soft text-primary",
  missing: "bg-muted text-muted-foreground",
  rejected: "bg-destructive-soft text-destructive",
};

export interface DocReviewActions {
  approve: (docId: string, expiresAt: string) => void;
  reject: (docId: string, reason: string) => void;
  registerCheck: (
    docId: string,
    c: {
      source: RegisterSource;
      number: string;
      result: "match" | "no_match";
      live: boolean;
      note?: string;
    },
  ) => void;
}

/** One document with preview, approve / reject, expiry and (optionally) the register check form. */
export function DocReviewCard({
  doc,
  registerSource,
  actions,
  canDecide,
}: {
  doc: CredentialDoc;
  registerSource?: RegisterSource | undefined;
  actions: DocReviewActions;
  canDecide: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [expiry, setExpiry] = useState(doc.expiresAt ?? "");
  const [num, setNum] = useState("");
  const [result, setResult] = useState<"match" | "no_match">("match");
  const [live, setLive] = useState(false);
  return (
    <Card className="space-y-3 p-3">
      <button
        onClick={() => setOpen(!open)}
        className="grid w-full grid-cols-[24px_minmax(0,1fr)_auto_20px] items-center gap-3 text-start"
      >
        {registerSource ? (
          <Landmark className="h-6 w-6 text-primary" />
        ) : (
          <FileText className="h-6 w-6 text-primary" />
        )}
        <div className="min-w-0">
          <p className="text-[15px] font-semibold leading-tight text-primary-deep">
            {doc.name}
            {doc.optional && (
              <span className="ms-1 text-[12px] font-normal text-muted-foreground">(optional)</span>
            )}
          </p>
          <p className="truncate text-[12px] text-muted-foreground">
            {doc.fileName ?? "Not uploaded"} · check with {doc.issuer}
          </p>
        </div>
        <span
          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ${chip[doc.status]}`}
        >
          {doc.status}
        </span>
        <ChevronDown
          className={`h-5 w-5 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      {doc.verifiedBy && doc.status === "verified" && (
        <p className="text-[12px] text-success">
          Verified by {doc.verifiedBy} · {doc.verifiedAt && fmtStamp(doc.verifiedAt)}
          {doc.expiresAt && ` · expires ${doc.expiresAt}`}
        </p>
      )}
      {doc.registerCheck && (
        <p className="text-[12px] text-primary-deep">
          {doc.registerCheck.source} register · {maskReg(doc.registerCheck.number)} ·{" "}
          <b className={doc.registerCheck.result === "match" ? "text-success" : "text-destructive"}>
            {doc.registerCheck.result === "match" ? "Match" : "No match"}
          </b>{" "}
          · {doc.registerCheck.checkedBy} · {fmtStamp(doc.registerCheck.checkedAt)}
          {!doc.registerCheck.live && <DemoTag />}
        </p>
      )}
      {open && (
        <div className="space-y-3 border-t border-border pt-3">
          <BlobPreview id={doc.blobId} name={doc.name} />
          {registerSource && doc.status !== "missing" && (
            <div className="space-y-2 rounded-xl bg-muted p-3">
              <p className="text-[13px] font-semibold text-primary-deep">
                Register check · {registerSource}
              </p>
              <input
                value={num}
                onChange={(e) => setNum(e.target.value)}
                placeholder="Registration number checked"
                aria-label="Registration number checked"
                className={`${inputCls} bg-surface`}
                autoComplete="off"
              />
              <div className="grid grid-cols-2 gap-2">
                {(["match", "no_match"] as const).map((r) => (
                  <button
                    key={r}
                    onClick={() => setResult(r)}
                    className={`press h-10 rounded-lg text-[13px] font-semibold ${result === r ? "bg-primary text-primary-foreground" : "bg-surface text-primary-deep"}`}
                  >
                    {r === "match" ? "Match" : "No match"}
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-2 text-[13px] text-foreground">
                <input
                  type="checkbox"
                  checked={live}
                  onChange={(e) => setLive(e.target.checked)}
                  className="h-4 w-4"
                />
                I performed this lookup live on the public register (otherwise labelled Demo)
              </label>
              <PrimaryButton
                tone="outline"
                className="h-11"
                onClick={() =>
                  actions.registerCheck(doc.id, {
                    source: registerSource,
                    number: num,
                    result,
                    live,
                  })
                }
              >
                Save register check
              </PrimaryButton>
            </div>
          )}
          {canDecide && doc.status !== "missing" && doc.status !== "verified" && (
            <>
              <label className="block">
                <span className="text-[12px] font-semibold text-muted-foreground">
                  Expiry date (if any)
                </span>
                <input
                  type="date"
                  value={expiry}
                  onChange={(e) => setExpiry(e.target.value)}
                  className={inputCls}
                />
              </label>
              <input
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Reason (required to reject)"
                aria-label="Reject reason"
                className={inputCls}
              />
              <div className="grid grid-cols-2 gap-2">
                <PrimaryButton
                  tone="primary"
                  className="h-11"
                  onClick={() => actions.approve(doc.id, expiry)}
                >
                  <Check className="h-4 w-4" /> Approve
                </PrimaryButton>
                <PrimaryButton
                  tone="danger"
                  className="h-11"
                  onClick={() => actions.reject(doc.id, reason)}
                >
                  <X className="h-4 w-4" /> Reject
                </PrimaryButton>
              </div>
            </>
          )}
        </div>
      )}
    </Card>
  );
}

export function DemoTag() {
  return (
    <span className="ms-1 inline-flex rounded-full bg-accent-soft px-1.5 py-0.5 align-middle text-[10px] font-bold uppercase tracking-wide text-accent">
      Demo
    </span>
  );
}
