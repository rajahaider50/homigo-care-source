import { describe, expect, it } from "vitest";
import {
  approvalBlockers,
  addEmployment,
  checkInterviewDuration,
  computeBadge,
  createDocs,
  questionsFor,
  reviewDoc,
  reviewInterview,
  saveRegisterCheck,
  submitForReview,
  submitInterview,
  submitPhase,
  uploadDoc,
  ProRuleError,
  type Professional,
} from "@/lib/pro/rules";
import { adminDecide } from "@/lib/pro/platform";
import { seedPros } from "@/lib/pro/seed";

const applicant = () => structuredClone(seedPros[1]!); // Hospital Navigator Nurse
const right = (p: Professional, ph: 1 | 2 | 3) =>
  Object.fromEntries(questionsFor(p.role, ph).map((q) => [q.id, q.a]));
const wrong = (p: Professional, ph: 1 | 2 | 3) =>
  Object.fromEntries(questionsFor(p.role, ph).map((q) => [q.id, (q.a + 1) % q.o.length]));
const passAll = (p: Professional) =>
  [1, 2, 3].reduce((x, ph) => submitPhase(x, ph as 1 | 2 | 3, right(x, ph as 1 | 2 | 3)), p);
const ready = () => {
  let p = applicant();
  for (const d of p.docs)
    if (d.status === "missing" && !d.optional) p = uploadDoc(p, d.id, `${d.id}.pdf`);
  p = addEmployment(p, { employer: "PIMS", position: "Staff Nurse", years: 3 });
  p = passAll(p);
  return submitInterview(p, { careType: "Hospital navigation", blobId: "b1", durationSec: 90 });
};

describe("role-specific documents", () => {
  it("nurses, student nurses and doctors get different document lists", () => {
    const ids = (r: Parameters<typeof createDocs>[0]) => createDocs(r).map((d) => d.id);
    expect(ids("Home Visit Nurse")).toContain("pnc");
    expect(ids("General Physician")).toContain("pmdc");
    expect(ids("General Physician")).not.toContain("pnc");
    expect(ids("Student Nurse")).toEqual(
      expect.arrayContaining(["studentId", "bonafide", "transcript", "supervisorLetter"]),
    );
    expect(ids("Specialist Doctor")).toContain("specDegree");
  });
});

describe("three-phase knowledge test", () => {
  it("a phase cannot start before the previous one is passed", () => {
    const p = applicant();
    expect(() => submitPhase(p, 2, right(p, 2))).toThrow(/phase 1 first/);
  });
  it("a failed attempt starts a 7-day wait; the demo toggle skips it", () => {
    const p = submitPhase(applicant(), 1, wrong(applicant(), 1));
    expect(() => submitPhase(p, 1, right(p, 1))).toThrow(/Next attempt/);
    expect(submitPhase(p, 1, right(p, 1), { skipWait: true }).assessment.phases[0]!.passed).toBe(
      true,
    );
  });
  it("three failed attempts block the phase", () => {
    let p = applicant();
    for (let i = 0; i < 3; i++) p = submitPhase(p, 1, wrong(p, 1), { skipWait: true });
    expect(() => submitPhase(p, 1, right(p, 1), { skipWait: true })).toThrow(/3 attempts/);
  });
  it("badges come from the phase scores", () => {
    const at = "2026-01-01T00:00:00Z";
    const a = (s: number[]) => ({
      phases: s.map((x, i) => ({
        phase: (i + 1) as 1 | 2 | 3,
        attempts: [{ score: x, at }],
        passed: true,
      })),
    });
    expect(computeBadge(a([0.75, 0.8, 0.8]))).toBe("Certified");
    expect(computeBadge(a([0.875, 0.875, 0.875]))).toBe("Excellence");
    expect(computeBadge(a([1, 1, 0.96]))).toBe("Elite");
  });
});

describe("video interview", () => {
  it("accepts 2 minutes, rejects 3 minutes and under 20 seconds", () => {
    expect(() => checkInterviewDuration(120)).not.toThrow();
    expect(() => checkInterviewDuration(180)).toThrow(/120 seconds/);
    expect(() => checkInterviewDuration(10)).toThrow(/too short/);
  });
  it("doctors do not record an interview", () => {
    expect(() =>
      submitInterview(structuredClone(seedPros[2]!), {
        careType: "x",
        blobId: "b",
        durationSec: 60,
      }),
    ).toThrow(/Doctors/);
  });
});

describe("professional verification", () => {
  it("cannot submit for review with missing documents", () => {
    expect(() => submitForReview(applicant())).toThrow(ProRuleError);
  });
  it("a nurse cannot submit without the interview", () => {
    const p = { ...ready(), interview: undefined };
    expect(() => submitForReview(p)).toThrow(/interview/);
  });
  it("submitting sends to admin review and never marks documents verified", () => {
    const p = submitForReview(ready());
    expect(p.verification).toBe("submitted");
    expect(p.docs.some((d) => d.status === "verified")).toBe(false);
  });
  it("locks uploads while under review", () => {
    expect(() => uploadDoc(submitForReview(ready()), "cnic", "new.pdf")).toThrow(/locked/);
  });
  it("admin cannot approve with one document unverified, and approval no longer verifies documents silently", () => {
    let p = submitForReview(ready());
    for (const d of p.docs)
      if (d.status === "checking" && d.id !== "character")
        p = reviewDoc(p, d.id, "approve", "", "Admin");
    p = {
      ...p,
      docs: saveRegisterCheck(
        p.docs,
        "pnc",
        { source: "PNC", number: "123", result: "match", live: false },
        "Admin",
      ),
    };
    p = reviewInterview(p, {
      clarity: 4,
      accuracy: 4,
      empathy: 5,
      professionalism: 4,
      note: "",
      by: "Admin",
    });
    expect(approvalBlockers(p)).toEqual(["Verify every document (1 left)."]);
    expect(() => adminDecide(p, "approve", "", ["Hospital Navigator Nurse"], "Admin")).toThrow(
      /Cannot approve/,
    );
    p = reviewDoc(p, "character", "approve", "", "Admin");
    expect(adminDecide(p, "approve", "", ["Hospital Navigator Nurse"], "Admin").verification).toBe(
      "approved",
    );
  });
  it("approval needs the register check", () => {
    let p = submitForReview(ready());
    for (const d of p.docs)
      if (d.status === "checking") p = reviewDoc(p, d.id, "approve", "", "Admin");
    p = reviewInterview(p, {
      clarity: 4,
      accuracy: 4,
      empathy: 5,
      professionalism: 4,
      note: "",
      by: "Admin",
    });
    expect(approvalBlockers(p)).toContain("Record the PNC register check.");
  });
  it("a student nurse with an unverified document cannot be approved", () => {
    let s: Professional = {
      ...applicant(),
      role: "Student Nurse",
      docs: createDocs("Student Nurse"),
    };
    for (const d of s.docs) s = uploadDoc(s, d.id, `${d.id}.pdf`);
    s = passAll(s);
    s = submitInterview(s, { careType: "Vitals check", blobId: "b", durationSec: 60 });
    s = submitForReview(s);
    expect(() => adminDecide(s, "approve", "", ["Vitals check"], "Admin")).toThrow(
      /Cannot approve/,
    );
  });
  it("rejecting a document needs a reason", () => {
    const p = submitForReview(ready());
    expect(() => reviewDoc(p, "cnic", "reject", "", "Admin")).toThrow(/reason/);
  });
});
