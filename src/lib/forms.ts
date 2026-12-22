import { z } from "zod";

const optionalText = (max: number) => z.string().trim().max(max, `Keep this under ${max} characters`);

/** A preferred date may be today or later. One day of slack covers visitors behind UTC. */
export function isDateAllowed(date: string, now: Date = new Date()): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return false;
  const earliest = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  return date >= earliest;
}

export const appointmentSchema = z.object({
  owner_name: z.string().trim().min(1, "Please enter your name").max(100, "Name is too long"),
  owner_email: z.string().trim().email("Please enter a valid email").max(255, "Email is too long"),
  owner_phone: z
    .string()
    .trim()
    .min(5, "Please enter a phone number")
    .max(30, "Phone number is too long")
    .regex(/^[0-9+()\-\s.]+$/, "Use digits, spaces and + ( ) - only"),
  pet_name: z.string().trim().min(1, "Please enter your pet's name").max(80, "Name is too long"),
  pet_species: z.string().trim().min(1, "Please choose a type of pet").max(40),
  pet_breed: optionalText(80),
  pet_age: optionalText(40),
  pet_sex: optionalText(20),
  service_name: optionalText(120),
  vet_name: optionalText(120),
  preferred_date: z
    .string()
    .min(1, "Please choose a date")
    .refine((d) => isDateAllowed(d), "Please choose today or a later date"),
  preferred_time: optionalText(40),
  notes: optionalText(1000),
  website: z.string().max(200),
});

export type AppointmentInput = z.infer<typeof appointmentSchema>;

export const contactSchema = z.object({
  name: z.string().trim().min(1, "Please enter your name").max(100, "Name is too long"),
  email: z.string().trim().email("Please enter a valid email").max(255, "Email is too long"),
  phone: z
    .string()
    .trim()
    .max(30, "Phone number is too long")
    .regex(/^[0-9+()\-\s.]*$/, "Use digits, spaces and + ( ) - only"),
  subject: optionalText(150),
  message: z
    .string()
    .trim()
    .min(1, "Please write a message")
    .max(1000, "Keep your message under 1000 characters"),
  website: z.string().max(200),
});

export type ContactInput = z.infer<typeof contactSchema>;

export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "");
    if (key && !(key in out)) out[key] = issue.message;
  }
  return out;
}
