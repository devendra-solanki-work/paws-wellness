import { useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, Clock, Mail, MapPin, Phone } from "lucide-react";

import { Field, Trap } from "@/components/site/Field";
import { RouteError, RouteNotFound } from "@/components/site/RouteFallbacks";
import { PageIntro, SiteShell } from "@/components/site/SiteShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { contactSchema, fieldErrors, type ContactInput } from "@/lib/forms";
import { settingsQuery } from "@/lib/queries";
import { pageHead } from "@/lib/site";
import { submitContact } from "@/lib/site.functions";

export const Route = createFileRoute("/contact")({
  loader: ({ context }) => context.queryClient.ensureQueryData(settingsQuery),
  head: () =>
    pageHead(
      "Contact",
      "Get in touch with our team, find our address and opening hours, or send us a message online.",
    ),
  component: Contact,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

const EMPTY: ContactInput = { name: "", email: "", phone: "", subject: "", message: "", website: "" };

function Contact() {
  const { data: s } = useSuspenseQuery(settingsQuery);
  const [form, setForm] = useState<ContactInput>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failed, setFailed] = useState(false);
  const [done, setDone] = useState(false);
  const send = useServerFn(submitContact);
  const mutation = useMutation({
    mutationFn: (data: ContactInput) => send({ data }),
    onSuccess: (res) => {
      if (res.ok) {
        setDone(true);
        setForm(EMPTY);
      } else setFailed(true);
    },
    onError: () => setFailed(true),
  });

  const set = (key: keyof ContactInput) => (value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFailed(false);
    const parsed = contactSchema.safeParse(form);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    mutation.mutate(parsed.data);
  }

  return (
    <SiteShell>
      <PageIntro eyebrow="Contact" title="We'd love to hear from you">
        Questions about a service, your pet or an upcoming visit? Send us a message or reach us
        directly.
      </PageIntro>

      <section className="container-page mt-14 grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
        <div className="space-y-5">
          <div className="rounded-3xl border border-border bg-card p-7">
            <h2 className="text-2xl font-medium">Visit or call</h2>
            <ul className="mt-6 space-y-5 text-sm">
              {s.phone && (
                <li className="flex gap-3">
                  <Phone className="mt-0.5 size-5 shrink-0 text-clay" aria-hidden="true" />
                  <div>
                    <p className="font-medium">Phone</p>
                    <a
                      href={`tel:${s.phone.replace(/[^0-9+]/g, "")}`}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      {s.phone}
                    </a>
                  </div>
                </li>
              )}
              {s.email && (
                <li className="flex gap-3">
                  <Mail className="mt-0.5 size-5 shrink-0 text-clay" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="font-medium">Email</p>
                    <a
                      href={`mailto:${s.email}`}
                      className="break-all text-muted-foreground hover:text-foreground"
                    >
                      {s.email}
                    </a>
                  </div>
                </li>
              )}
              {s.address && (
                <li className="flex gap-3">
                  <MapPin className="mt-0.5 size-5 shrink-0 text-clay" aria-hidden="true" />
                  <div>
                    <p className="font-medium">Address</p>
                    <p className="whitespace-pre-line text-muted-foreground">{s.address}</p>
                  </div>
                </li>
              )}
              <li className="flex gap-3">
                <Clock className="mt-0.5 size-5 shrink-0 text-clay" aria-hidden="true" />
                <div>
                  <p className="font-medium">Opening hours</p>
                  <dl className="mt-1 space-y-1 text-muted-foreground">
                    {s.hours_weekdays && <div>Mon – Fri: {s.hours_weekdays}</div>}
                    {s.hours_saturday && <div>Saturday: {s.hours_saturday}</div>}
                    {s.hours_sunday && <div>Sunday: {s.hours_sunday}</div>}
                  </dl>
                </div>
              </li>
            </ul>
          </div>
          {s.emergency_note && (
            <div className="rounded-3xl bg-secondary p-6 text-sm text-secondary-foreground">
              {s.emergency_note}
            </div>
          )}
          <p className="text-sm text-muted-foreground">
            Looking to book a visit?{" "}
            <Link to="/appointment" className="font-semibold text-primary underline-offset-4 hover:underline">
              Request an appointment
            </Link>
          </p>
        </div>

        <div className="rounded-3xl border border-border bg-card p-6 shadow-soft sm:p-9">
          {done ? (
            <div className="py-10 text-center" role="status">
              <CheckCircle2 className="mx-auto size-12 text-primary" aria-hidden="true" />
              <h2 className="mt-5 text-2xl font-medium">Message sent</h2>
              <p className="mt-2 text-muted-foreground">
                Thank you for getting in touch. Our team will reply as soon as we can.
              </p>
              <Button variant="outline" className="mt-6 rounded-full" onClick={() => setDone(false)}>
                Send another message
              </Button>
            </div>
          ) : (
            <form onSubmit={onSubmit} noValidate className="relative space-y-5">
              <h2 className="text-2xl font-medium">Send a message</h2>
              <Trap value={form.website} onChange={set("website")} />
              <div className="grid gap-5 sm:grid-cols-2">
                <Field id="c-name" label="Your name" error={errors["name"]}>
                  <Input
                    id="c-name"
                    autoComplete="name"
                    maxLength={100}
                    value={form.name}
                    onChange={(e) => set("name")(e.target.value)}
                    className="h-11"
                  />
                </Field>
                <Field id="c-email" label="Email" error={errors["email"]}>
                  <Input
                    id="c-email"
                    type="email"
                    autoComplete="email"
                    maxLength={255}
                    value={form.email}
                    onChange={(e) => set("email")(e.target.value)}
                    className="h-11"
                  />
                </Field>
                <Field id="c-phone" label="Phone" optional error={errors["phone"]}>
                  <Input
                    id="c-phone"
                    type="tel"
                    autoComplete="tel"
                    maxLength={30}
                    value={form.phone}
                    onChange={(e) => set("phone")(e.target.value)}
                    className="h-11"
                  />
                </Field>
                <Field id="c-subject" label="Subject" optional error={errors["subject"]}>
                  <Input
                    id="c-subject"
                    maxLength={150}
                    value={form.subject}
                    onChange={(e) => set("subject")(e.target.value)}
                    className="h-11"
                  />
                </Field>
              </div>
              <Field id="c-message" label="Message" error={errors["message"]}>
                <Textarea
                  id="c-message"
                  rows={6}
                  maxLength={1000}
                  value={form.message}
                  onChange={(e) => set("message")(e.target.value)}
                />
              </Field>
              {failed && (
                <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
                  Your message couldn't be sent. Please try again or call us.
                </p>
              )}
              <Button
                type="submit"
                size="lg"
                disabled={mutation.isPending}
                className="h-12 w-full rounded-full sm:w-auto"
              >
                {mutation.isPending ? "Sending…" : "Send message"}
              </Button>
            </form>
          )}
        </div>
      </section>
    </SiteShell>
  );
}
