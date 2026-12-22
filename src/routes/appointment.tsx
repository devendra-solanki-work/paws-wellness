import { useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2 } from "lucide-react";

import { Field, Trap } from "@/components/site/Field";
import { RouteError, RouteNotFound } from "@/components/site/RouteFallbacks";
import { PageIntro, SiteShell } from "@/components/site/SiteShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { appointmentSchema, fieldErrors, type AppointmentInput } from "@/lib/forms";
import { servicesQuery, settingsQuery, vetsQuery } from "@/lib/queries";
import { pageHead, SEX_OPTIONS, SPECIES_OPTIONS, TIME_OPTIONS } from "@/lib/site";
import { submitAppointment } from "@/lib/site.functions";

export const Route = createFileRoute("/appointment")({
  validateSearch: (s: Record<string, unknown>): { service?: string; vet?: string } => {
    const service = s["service"];
    const vet = s["vet"];
    return {
      ...(typeof service === "string" && service ? { service: service.slice(0, 120) } : {}),
      ...(typeof vet === "string" && vet ? { vet: vet.slice(0, 120) } : {}),
    };
  },
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(settingsQuery),
      context.queryClient.ensureQueryData(servicesQuery),
      context.queryClient.ensureQueryData(vetsQuery),
    ]);
  },
  head: () =>
    pageHead(
      "Request an appointment",
      "Tell us about your pet and your preferred time, and our team will get in touch to confirm your appointment.",
    ),
  component: Appointment,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

const NO_PREFERENCE = "No preference";
const NOT_SURE = "Not sure yet";

function todayLocal(): string {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

function Appointment() {
  const search = Route.useSearch();
  const { data: services } = useSuspenseQuery(servicesQuery);
  const { data: vets } = useSuspenseQuery(vetsQuery);

  const initial: AppointmentInput = {
    owner_name: "",
    owner_email: "",
    owner_phone: "",
    pet_name: "",
    pet_species: "",
    pet_breed: "",
    pet_age: "",
    pet_sex: "",
    service_name: services.some((s) => s.name === search.service) ? (search.service ?? "") : "",
    vet_name: vets.some((v) => v.name === search.vet) ? (search.vet ?? "") : "",
    preferred_date: "",
    preferred_time: "",
    notes: "",
    website: "",
  };

  const [form, setForm] = useState<AppointmentInput>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failed, setFailed] = useState(false);
  const [done, setDone] = useState(false);
  const send = useServerFn(submitAppointment);
  const mutation = useMutation({
    mutationFn: (data: AppointmentInput) => send({ data }),
    onSuccess: (res) => {
      if (res.ok) {
        setDone(true);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else setFailed(true);
    },
    onError: () => setFailed(true),
  });

  const set = (key: keyof AppointmentInput) => (value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFailed(false);
    const parsed = appointmentSchema.safeParse(form);
    if (!parsed.success) {
      const errs = fieldErrors(parsed.error);
      setErrors(errs);
      const first = Object.keys(errs)[0];
      if (first) document.getElementById(`a-${first}`)?.focus();
      return;
    }
    setErrors({});
    mutation.mutate({
      ...parsed.data,
      service_name: parsed.data.service_name === NOT_SURE ? "" : parsed.data.service_name,
      vet_name: parsed.data.vet_name === NO_PREFERENCE ? "" : parsed.data.vet_name,
    });
  }

  const text = (
    key: keyof AppointmentInput,
    props: { type?: string; autoComplete?: string; maxLength: number; placeholder?: string },
  ) => (
    <Input
      id={`a-${key}`}
      value={form[key]}
      onChange={(e) => set(key)(e.target.value)}
      aria-invalid={errors[key] ? true : undefined}
      className="h-11"
      {...props}
    />
  );

  const select = (key: keyof AppointmentInput, placeholder: string, options: string[]) => (
    <Select value={form[key]} onValueChange={set(key)}>
      <SelectTrigger id={`a-${key}`} className="h-11 w-full">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o} value={o}>
            {o}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );

  return (
    <SiteShell>
      <PageIntro eyebrow="Appointments" title="Request an appointment">
        Share a few details about you and your pet. This is a request, not a confirmed booking: our
        team will get in touch to confirm a time.
      </PageIntro>

      <section className="container-page mt-12 max-w-3xl">
        {done ? (
          <div
            role="status"
            className="rounded-3xl border border-border bg-card p-8 text-center shadow-soft sm:p-12"
          >
            <CheckCircle2 className="mx-auto size-14 text-primary" aria-hidden="true" />
            <h2 className="mt-5 text-3xl font-medium">Request received</h2>
            <p className="mx-auto mt-3 max-w-md text-muted-foreground">
              Thank you. We have your request for {form.pet_name} and will be in touch to confirm
              your appointment.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Button asChild className="h-11 rounded-full px-6">
                <Link to="/">Back to home</Link>
              </Button>
              <Button
                variant="outline"
                className="h-11 rounded-full px-6"
                onClick={() => {
                  setForm(initial);
                  setDone(false);
                }}
              >
                Request another
              </Button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={onSubmit}
            noValidate
            className="relative space-y-10 rounded-3xl border border-border bg-card p-6 shadow-soft sm:p-10"
          >
            <Trap value={form.website} onChange={set("website")} />

            <fieldset className="space-y-5">
              <legend className="font-display text-2xl font-medium">Your details</legend>
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Field id="a-owner_name" label="Your name" error={errors["owner_name"]}>
                    {text("owner_name", { autoComplete: "name", maxLength: 100 })}
                  </Field>
                </div>
                <Field id="a-owner_email" label="Email" error={errors["owner_email"]}>
                  {text("owner_email", { type: "email", autoComplete: "email", maxLength: 255 })}
                </Field>
                <Field id="a-owner_phone" label="Phone" error={errors["owner_phone"]}>
                  {text("owner_phone", { type: "tel", autoComplete: "tel", maxLength: 30 })}
                </Field>
              </div>
            </fieldset>

            <fieldset className="space-y-5">
              <legend className="font-display text-2xl font-medium">About your pet</legend>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field id="a-pet_name" label="Pet's name" error={errors["pet_name"]}>
                  {text("pet_name", { maxLength: 80 })}
                </Field>
                <Field id="a-pet_species" label="Type of pet" error={errors["pet_species"]}>
                  {select("pet_species", "Choose one", SPECIES_OPTIONS)}
                </Field>
                <Field id="a-pet_breed" label="Breed" optional error={errors["pet_breed"]}>
                  {text("pet_breed", { maxLength: 80 })}
                </Field>
                <Field id="a-pet_age" label="Age" optional error={errors["pet_age"]}>
                  {text("pet_age", { maxLength: 40, placeholder: "e.g. 3 years" })}
                </Field>
                <Field id="a-pet_sex" label="Sex" optional error={errors["pet_sex"]}>
                  {select("pet_sex", "Choose one", SEX_OPTIONS)}
                </Field>
              </div>
            </fieldset>

            <fieldset className="space-y-5">
              <legend className="font-display text-2xl font-medium">Your visit</legend>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field id="a-service_name" label="Service" optional error={errors["service_name"]}>
                  {select("service_name", "Choose a service", [
                    ...services.map((s) => s.name),
                    NOT_SURE,
                  ])}
                </Field>
                <Field id="a-vet_name" label="Preferred vet" optional error={errors["vet_name"]}>
                  {select("vet_name", "No preference", [NO_PREFERENCE, ...vets.map((v) => v.name)])}
                </Field>
                <Field id="a-preferred_date" label="Preferred date" error={errors["preferred_date"]}>
                  <Input
                    id="a-preferred_date"
                    type="date"
                    min={todayLocal()}
                    value={form.preferred_date}
                    onChange={(e) => set("preferred_date")(e.target.value)}
                    aria-invalid={errors["preferred_date"] ? true : undefined}
                    className="h-11"
                    suppressHydrationWarning
                  />
                </Field>
                <Field
                  id="a-preferred_time"
                  label="Preferred time"
                  optional
                  error={errors["preferred_time"]}
                >
                  {select("preferred_time", "Any time", TIME_OPTIONS)}
                </Field>
              </div>
              <Field id="a-notes" label="Anything we should know?" optional error={errors["notes"]}>
                <Textarea
                  id="a-notes"
                  rows={5}
                  maxLength={1000}
                  placeholder="Symptoms, concerns, or anything that helps us prepare."
                  value={form.notes}
                  onChange={(e) => set("notes")(e.target.value)}
                />
              </Field>
            </fieldset>

            {failed && (
              <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
                Your request couldn't be sent. Please try again or call us.
              </p>
            )}

            <Button
              type="submit"
              size="lg"
              disabled={mutation.isPending}
              className="h-12 w-full rounded-full text-base sm:w-auto sm:px-10"
            >
              {mutation.isPending ? "Sending…" : "Send request"}
            </Button>
          </form>
        )}
      </section>
    </SiteShell>
  );
}
