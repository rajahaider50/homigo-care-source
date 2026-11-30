import { describe, expect, it } from "vitest";
import {
  adherence,
  createReminder,
  dosesFor,
  fromPrescription,
  markTaken,
  searchMedicines,
  snooze,
  syncDoses,
} from "@/lib/pro/medication";
import { placeOrder, rentalPrice } from "@/lib/pro/platform";
import { seedMedicines, EQUIPMENT } from "@/lib/pro/seed";

const rem = () =>
  createReminder({
    patientId: "p",
    member: "Ahmed Khan",
    medicineId: "med-glucophage",
    dose: "1 tablet",
    times: ["08:00", "20:00"],
    withFood: "after",
    startDate: "2026-12-01",
    days: 5,
  });

describe("medicine search", () => {
  it("finds Panadol by brand, generic or part of the name", () => {
    for (const q of ["Panadol", "paracetamol", "pana"])
      expect(searchMedicines(seedMedicines, q).map((m) => m.id)).toContain("med-panadol");
  });
});

describe("reminders", () => {
  it("schedules doses only inside the course", () => {
    expect(dosesFor(rem(), "2026-12-01")).toHaveLength(2);
    expect(dosesFor(rem(), "2026-12-06")).toHaveLength(0);
  });
  it("a dose unattended for 60 minutes becomes missed", () => {
    const r = rem();
    const at = new Date("2026-12-01T08:00:00");
    const first = syncDoses([r], [], at);
    expect(first.logs.filter((l) => l.status === "pending")).toHaveLength(2);
    const later = syncDoses([r], first.logs, new Date(at.getTime() + 61 * 60000));
    expect(later.missed).toHaveLength(1);
  });
  it("snooze delays the missed time by 10 minutes", () => {
    const r = rem();
    const at = new Date("2026-12-01T08:00:00");
    let logs = syncDoses([r], [], at).logs;
    const id = logs.find((l) => new Date(l.due).getHours() === 8)!.id;
    logs = snooze(logs, id, at);
    expect(syncDoses([r], logs, new Date(at.getTime() + 65 * 60000)).missed).toHaveLength(0);
  });
  it("adherence is the share of recorded doses taken", () => {
    const r = rem();
    const at = new Date("2026-12-01T21:30:00");
    let logs = syncDoses([r], [], new Date("2026-12-01T07:00:00")).logs;
    logs = markTaken(logs, logs[0]!.id, at);
    logs = syncDoses([r], logs, at).logs; // 20:00 dose is now missed
    expect(adherence(logs, 7, at)).toBe(0.5);
  });
  it("a doctor's prescription becomes reminders in one step", () => {
    const res = fromPrescription(
      [
        {
          medicine: "Metformin",
          strength: "500 mg",
          dose: "1 tablet",
          frequency: "Twice daily",
          days: 30,
          instructions: "after meals",
        },
      ],
      { patientId: "p", member: "Ahmed Khan", startDate: "2026-12-01", noteRef: "r1:v1" },
      seedMedicines,
    );
    expect(res.reminders[0]!.medicineId).toBe("med-glucophage");
    expect(res.reminders[0]!.times).toEqual(["08:00", "20:00"]);
    expect(res.added).toHaveLength(0);
  });
});

describe("orders", () => {
  const base = {
    kind: "pharmacy" as const,
    patientId: "p",
    member: "Ahmed Khan",
    facilityId: "f",
    items: [{ name: "Glucophage 500 mg", qty: 1, price: 180 }],
    rxOnly: ["Glucophage 500 mg"],
  };
  it("pharmacy blocks a prescription item without a prescription", () => {
    expect(() => placeOrder(base)).toThrow(/prescription/);
    expect(placeOrder({ ...base, prescriptionRef: "note:r9" }).status).toBe("placed");
  });
  it("wheelchair rent uses v3.0 rates (PKR 300 per day)", () => {
    const w = EQUIPMENT.find((e) => e.name === "Wheelchair")!;
    expect(rentalPrice(w, 1)).toBe(300);
    expect(rentalPrice(w, 7)).toBe(w.perWeek);
  });
});
