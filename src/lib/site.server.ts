import { createClient } from "@supabase/supabase-js";
import { notifyOwner } from "@lovable.dev/email-js";

import type { Database } from "@/integrations/supabase/types";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { AppointmentInput, ContactInput } from "./forms";

function publicClient() {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Backend is not configured");
  return createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) {
          h.delete("Authorization");
        }
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

export type SiteSettings = {
  phone: string;
  email: string;
  address: string;
  hours_weekdays: string;
  hours_saturday: string;
  hours_sunday: string;
  emergency_note: string;
};

const EMPTY_SETTINGS: SiteSettings = {
  phone: "",
  email: "",
  address: "",
  hours_weekdays: "",
  hours_saturday: "",
  hours_sunday: "",
  emergency_note: "",
};

export async function fetchSettings(): Promise<SiteSettings> {
  const { data, error } = await publicClient()
    .from("site_settings")
    .select("phone, email, address, hours_weekdays, hours_saturday, hours_sunday, emergency_note")
    .maybeSingle();
  if (error) throw new Error("Could not load clinic details");
  return data ?? EMPTY_SETTINGS;
}

export async function fetchServices() {
  const { data, error } = await publicClient()
    .from("services")
    .select("id, name, category, summary, description, duration, price_label, icon")
    .eq("is_published", true)
    .order("sort_order")
    .order("id")
    .limit(200);
  if (error) throw new Error("Could not load services");
  return data;
}

export async function fetchVets() {
  const { data, error } = await publicClient()
    .from("vets")
    .select("id, name, title, specialty, bio, photo_url, years_experience")
    .eq("is_published", true)
    .order("sort_order")
    .order("id")
    .limit(100);
  if (error) throw new Error("Could not load vets");
  return data;
}

const orNull = (v: string) => (v.trim() === "" ? null : v.trim());

async function emailOwner(subject: string, text: string, replyTo: string, key: string) {
  await notifyOwner(
    { subject, text, replyTo },
    { apiKey: process.env["LOVABLE_API_KEY"], idempotencyKey: key },
  );
}

export async function storeAppointment(data: AppointmentInput): Promise<{ ok: boolean }> {
  const id = crypto.randomUUID();
  const { error } = await supabaseAdmin.from("appointment_requests").insert({
    id,
    owner_name: data.owner_name,
    owner_email: data.owner_email,
    owner_phone: data.owner_phone,
    pet_name: data.pet_name,
    pet_species: data.pet_species,
    pet_breed: orNull(data.pet_breed),
    pet_age: orNull(data.pet_age),
    pet_sex: orNull(data.pet_sex),
    service_name: orNull(data.service_name),
    vet_name: orNull(data.vet_name),
    preferred_date: data.preferred_date,
    preferred_time: orNull(data.preferred_time),
    notes: orNull(data.notes),
  });
  if (error) {
    console.error("appointment insert failed", error.message);
    return { ok: false };
  }
  if (data.website) return { ok: true }; // filled by a bot: stored, not emailed
  await emailOwner(
    "New appointment request",
    [
      `Owner: ${data.owner_name}`,
      `Email: ${data.owner_email}`,
      `Phone: ${data.owner_phone}`,
      "",
      `Pet: ${data.pet_name} (${data.pet_species})`,
      `Breed: ${data.pet_breed || "-"}`,
      `Age: ${data.pet_age || "-"}`,
      `Sex: ${data.pet_sex || "-"}`,
      "",
      `Service: ${data.service_name || "-"}`,
      `Preferred vet: ${data.vet_name || "No preference"}`,
      `Preferred date: ${data.preferred_date}`,
      `Preferred time: ${data.preferred_time || "-"}`,
      "",
      `Notes: ${data.notes || "-"}`,
    ].join("\n"),
    data.owner_email,
    `appointment-${id}`,
  );
  return { ok: true };
}

export async function storeContact(data: ContactInput): Promise<{ ok: boolean }> {
  const id = crypto.randomUUID();
  const { error } = await supabaseAdmin.from("contact_messages").insert({
    id,
    name: data.name,
    email: data.email,
    phone: orNull(data.phone),
    subject: orNull(data.subject),
    message: data.message,
  });
  if (error) {
    console.error("contact insert failed", error.message);
    return { ok: false };
  }
  if (data.website) return { ok: true };
  await emailOwner(
    "New contact message",
    [
      `Name: ${data.name}`,
      `Email: ${data.email}`,
      `Phone: ${data.phone || "-"}`,
      `Subject: ${data.subject || "-"}`,
      "",
      data.message,
    ].join("\n"),
    data.email,
    `contact-${id}`,
  );
  return { ok: true };
}
