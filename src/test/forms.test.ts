import { describe, expect, it } from "vitest";

import { appointmentSchema, contactSchema, isDateAllowed } from "@/lib/forms";

const now = new Date("2026-12-22T11:00:00Z");

const valid = {
  owner_name: "Asha",
  owner_email: "asha@example.com",
  owner_phone: "+91 98765 43210",
  pet_name: "Milo",
  pet_species: "Dog",
  pet_breed: "",
  pet_age: "",
  pet_sex: "",
  service_name: "",
  vet_name: "",
  preferred_date: "2999-01-01",
  preferred_time: "",
  notes: "",
  website: "",
};

describe("appointment request rules", () => {
  it("accepts today or a later date and rejects earlier dates", () => {
    expect(isDateAllowed("2026-12-22", now)).toBe(true);
    expect(isDateAllowed("2027-01-05", now)).toBe(true);
    expect(isDateAllowed("2026-12-20", now)).toBe(false);
    expect(isDateAllowed("not-a-date", now)).toBe(false);
  });

  it("needs owner contact details, pet name, pet type and a date", () => {
    expect(appointmentSchema.safeParse(valid).success).toBe(true);
    for (const key of [
      "owner_name",
      "owner_email",
      "owner_phone",
      "pet_name",
      "pet_species",
      "preferred_date",
    ] as const) {
      expect(appointmentSchema.safeParse({ ...valid, [key]: "" }).success).toBe(false);
    }
  });
});

describe("contact message rules", () => {
  it("needs a name, a valid email and a message", () => {
    const ok = { name: "Asha", email: "asha@example.com", phone: "", subject: "", message: "Hi", website: "" };
    expect(contactSchema.safeParse(ok).success).toBe(true);
    expect(contactSchema.safeParse({ ...ok, email: "nope" }).success).toBe(false);
    expect(contactSchema.safeParse({ ...ok, message: " " }).success).toBe(false);
  });
});
