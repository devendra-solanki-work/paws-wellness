export const SITE_NAME = "Pawhaven Veterinary Care";
export const SITE_SHORT_NAME = "Pawhaven";
export const SITE_TAGLINE = "Healthcare, grooming and wellness for the pets you love.";

export const CATEGORIES = [
  {
    key: "healthcare",
    label: "Healthcare",
    blurb: "Preventive, medical and surgical care from an attentive veterinary team.",
  },
  {
    key: "grooming",
    label: "Grooming",
    blurb: "Calm, unhurried grooming that keeps coats, nails and ears in good shape.",
  },
  {
    key: "wellness",
    label: "Wellness",
    blurb: "Everyday guidance on nutrition, behaviour and comfort at every life stage.",
  },
] as const;

export type CategoryKey = (typeof CATEGORIES)[number]["key"];

export function categoryLabel(key: string): string {
  return CATEGORIES.find((c) => c.key === key)?.label ?? key;
}

export const ICON_KEYS = [
  "stethoscope",
  "syringe",
  "smile",
  "activity",
  "bath",
  "scissors",
  "paw",
  "apple",
  "heart",
  "sparkles",
] as const;

export const SPECIES_OPTIONS = ["Dog", "Cat", "Rabbit", "Bird", "Small mammal", "Reptile", "Other"];
export const SEX_OPTIONS = ["Female", "Male", "Not sure"];
export const TIME_OPTIONS = ["Morning", "Afternoon", "Evening", "Any time"];

export const APPOINTMENT_STATUSES = [
  { key: "new", label: "New" },
  { key: "contacted", label: "Contacted" },
  { key: "confirmed", label: "Confirmed" },
  { key: "completed", label: "Completed" },
  { key: "cancelled", label: "Cancelled" },
] as const;

export function statusLabel(key: string): string {
  return APPOINTMENT_STATUSES.find((s) => s.key === key)?.label ?? key;
}

export function pageHead(title: string, description: string) {
  const full = `${title} | ${SITE_NAME}`;
  return {
    meta: [
      { title: full },
      { name: "description", content: description },
      { property: "og:title", content: full },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}
