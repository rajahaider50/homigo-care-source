import { describe, expect, it } from "vitest";
import {
  acceptRequest,
  amendNotes,
  closeRequest,
  markDelivered,
  submitNotes,
  ProRuleError,
  tryAccessCode,
  validateNote,
} from "@/lib/pro/rules";
import { unlockedFields } from "@/lib/pro/platform";
import { seedPros, seedRequests } from "@/lib/pro/seed";

const ayesha = seedPros[0]!,
  bilal = seedPros[1]!;
const list = () => structuredClone(seedRequests);
const note = {
  serviceDelivered: "IV drip 500ml",
  observations: "BP 120/80",
  procedures: "",
  response: "",
  followUp: "",
  escalation: "",
  vitals: { bp: "120/80", pulse: 80 },
  signed: true,
};

describe("service requests", () => {
  it("unapproved professional cannot accept", () => {
    expect(() => acceptRequest(list(), "r1", bilal, 1)).toThrow(/approved professionals/);
  });
  it("cannot accept a service the professional is not approved for", () => {
    expect(() => acceptRequest(list(), "r3", ayesha, 1)).toThrow(/not approved to provide/);
  });
  it("second accept with a stale version fails (no double booking)", () => {
    const after = acceptRequest(list(), "r1", ayesha, 1);
    expect(() => acceptRequest(after, "r1", { ...ayesha, id: "other" }, 1)).toThrow(
      /no longer available/,
    );
  });
  it("cannot accept an overlapping time slot", () => {
    const after = acceptRequest(list(), "r1", ayesha, 1); // 10:00–11:00
    expect(() => acceptRequest(after, "r2", ayesha, 1)).toThrow(/Time clash/); // 10:30
  });
  it("request cannot close while service notes are missing", () => {
    const delivered = markDelivered(acceptRequest(list(), "r1", ayesha, 1), "r1", ayesha);
    expect(delivered.find((r) => r.id === "r1")!.status).toBe("notes_required");
    expect(() => closeRequest(delivered, "r1", ayesha)).toThrow(ProRuleError);
  });
  it("submitting valid notes records author and completes the request", () => {
    const done = submitNotes(list(), "r5", ayesha, note).find((r) => r.id === "r5")!;
    expect(done.status).toBe("completed");
    expect(done.notes[0]!.submittedBy).toBe("Ayesha Raza");
  });
  it("notes missing required fields are refused", () => {
    expect(() => submitNotes(list(), "r5", ayesha, { ...note, observations: "" })).toThrow(
      /observations/,
    );
  });
  it("IV drip notes without vitals are refused", () => {
    expect(() => submitNotes(list(), "r5", ayesha, { ...note, vitals: {} })).toThrow(/vitals/i);
  });
  it("unsigned notes are refused", () => {
    expect(() => submitNotes(list(), "r5", ayesha, { ...note, signed: false })).toThrow(/sign/);
  });
  it("accepting creates a 6-digit access code; records stay closed until it is entered", () => {
    const r = acceptRequest(list(), "r1", ayesha, 1).find((x) => x.id === "r1")!;
    expect(r.accessCode).toMatch(/^\d{6}$/);
    expect(r.accessGranted).toBe(false);
  });
  it("three wrong codes lock access; a completed booking's code no longer works", () => {
    let l = acceptRequest(list(), "r1", ayesha, 1);
    const code = l.find((x) => x.id === "r1")!.accessCode!;
    const wrong = code === "000000" ? "111111" : "000000";
    for (let i = 0; i < 3; i++) l = tryAccessCode(l, "r1", ayesha, wrong).list;
    expect(l.find((x) => x.id === "r1")!.accessLocked).toBe(true);
    expect(tryAccessCode(l, "r1", ayesha, code).error).toMatch(/locked/);
    const done = submitNotes(list(), "r5", ayesha, note);
    expect(tryAccessCode(done, "r5", ayesha, "730164").error).toMatch(/expired/);
  });
  it("the right code opens only the access level the patient chose", () => {
    let l = acceptRequest(list(), "r1", ayesha, 1);
    const code = l.find((x) => x.id === "r1")!.accessCode!;
    l = tryAccessCode(l, "r1", ayesha, code).list;
    const r = l.find((x) => x.id === "r1")!;
    expect(unlockedFields(r, ayesha)).toEqual(["allergies", "medications"]);
    expect(unlockedFields({ ...r, accessLevel: "full" }, ayesha)).toContain("careInstructions");
  });
  it("amendment keeps the original version", () => {
    const r = amendNotes(
      list(),
      "r6",
      ayesha,
      { ...note, observations: "Corrected" },
      "Typo in observations",
    ).find((x) => x.id === "r6")!;
    expect(r.notes).toHaveLength(2);
    expect(r.notes[0]!.observations).toBe("Vitals stable, site clean");
    expect(r.notes[1]!.amendReason).toBe("Typo in observations");
  });
});

describe("doctor notes", () => {
  const base = {
    serviceDelivered: "Home consultation",
    observations: "Febrile",
    procedures: "",
    response: "",
    followUp: "",
    escalation: "",
    signed: true,
  };
  it("a doctor consultation needs a diagnosis and a prescription", () => {
    expect(() => validateNote(base, "Doctor consultation")).toThrow(/diagnosis/);
    expect(() =>
      validateNote(
        {
          ...base,
          doctor: { complaint: "", findings: "", diagnosis: "Viral fever", prescription: "" },
        },
        "Doctor consultation",
      ),
    ).toThrow(/prescription/);
    expect(() =>
      validateNote(
        {
          ...base,
          doctor: {
            complaint: "",
            findings: "",
            diagnosis: "Viral fever",
            prescription: "Paracetamol 500 mg",
          },
        },
        "Doctor consultation",
      ),
    ).not.toThrow();
  });
});
