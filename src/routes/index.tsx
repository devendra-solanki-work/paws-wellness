import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, CalendarHeart, HeartHandshake, ShieldCheck, Sparkles } from "lucide-react";

import heroImage from "@/assets/hero-vet.jpg";
import groomingImage from "@/assets/grooming.jpg";
import { CtaBand, ServiceCard, VetCard } from "@/components/site/Cards";
import { RouteError, RouteNotFound } from "@/components/site/RouteFallbacks";
import { HoursLine, SiteShell } from "@/components/site/SiteShell";
import { servicesQuery, settingsQuery, vetsQuery } from "@/lib/queries";
import { CATEGORIES, SITE_NAME, SITE_TAGLINE } from "@/lib/site";

export const Route = createFileRoute("/")({
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(settingsQuery),
      context.queryClient.ensureQueryData(servicesQuery),
      context.queryClient.ensureQueryData(vetsQuery),
    ]);
  },
  head: () => ({
    meta: [
      { title: `${SITE_NAME} | Pet healthcare, grooming & wellness` },
      { name: "description", content: SITE_TAGLINE },
      { property: "og:title", content: `${SITE_NAME} | Pet healthcare, grooming & wellness` },
      { property: "og:description", content: SITE_TAGLINE },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

const VALUES = [
  {
    icon: HeartHandshake,
    title: "Gentle, unhurried care",
    text: "We take the time to help every pet feel at ease before, during and after a visit.",
  },
  {
    icon: ShieldCheck,
    title: "Clear, honest advice",
    text: "You'll always know what we recommend and why, in plain language.",
  },
  {
    icon: Sparkles,
    title: "Everything in one place",
    text: "Veterinary care, grooming and everyday wellness support under one roof.",
  },
];

const STEPS = [
  { n: "01", title: "Tell us about your pet", text: "Share a few details and what you'd like help with." },
  { n: "02", title: "Choose a preferred time", text: "Pick the day and time of day that suit you best." },
  { n: "03", title: "We confirm with you", text: "Our team gets in touch to confirm your appointment." },
];

function Index() {
  const { data: services } = useSuspenseQuery(servicesQuery);
  const { data: vets } = useSuspenseQuery(vetsQuery);
  const featured = CATEGORIES.flatMap((c) =>
    services.filter((s) => s.category === c.key).slice(0, 2),
  );

  return (
    <SiteShell>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-x-0 top-0 -z-10 h-[38rem] bg-linear-to-b from-sand to-background" />
        <div className="container-page grid items-center gap-12 pb-8 pt-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:pt-20">
          <div>
            <p className="eyebrow">Veterinary · Grooming · Wellness</p>
            <h1 className="mt-5 text-[2.6rem] font-medium leading-[1.05] text-foreground sm:text-6xl">
              Thoughtful care for the pets who make your house a <em className="text-clay">home</em>.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
              {SITE_NAME} brings veterinary healthcare, grooming and wellness support together, with
              a team that treats every animal as their own.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                to="/appointment"
                className="inline-flex h-13 items-center justify-center gap-2 rounded-full bg-primary px-7 py-3.5 text-sm font-semibold text-primary-foreground shadow-soft transition-colors hover:bg-primary/90"
              >
                <CalendarHeart className="size-4" aria-hidden="true" />
                Request an appointment
              </Link>
              <Link
                to="/services"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-primary/25 px-7 py-3.5 text-sm font-semibold text-foreground transition-colors hover:bg-card"
              >
                Explore services
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
            <p className="mt-8 text-sm text-muted-foreground">
              <HoursLine />
            </p>
          </div>
          <div className="relative mx-auto w-full max-w-md lg:max-w-none">
            <div className="absolute -left-6 -top-6 hidden size-40 rounded-full bg-sage sm:block" />
            <div className="absolute -bottom-8 -right-4 hidden size-28 rounded-full bg-clay/25 sm:block" />
            <img
              src={heroImage}
              alt="A veterinarian gently holding a golden retriever in a bright clinic"
              width={1000}
              height={1250}
              fetchPriority="high"
              className="relative aspect-[4/5] w-full rounded-[2rem] object-cover shadow-lift"
            />
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="container-page mt-16 grid gap-5 md:grid-cols-3">
        {VALUES.map((v) => (
          <div key={v.title} className="rounded-3xl border border-border bg-card p-6">
            <v.icon className="size-6 text-clay" aria-hidden="true" />
            <h2 className="mt-4 text-xl font-medium">{v.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{v.text}</p>
          </div>
        ))}
      </section>

      {/* Services */}
      <section className="container-page mt-24">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow">What we offer</p>
            <h2 className="mt-4 max-w-xl text-3xl font-medium sm:text-4xl">
              Care for every part of your pet's life
            </h2>
          </div>
          <Link
            to="/services"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:text-clay"
          >
            View all services
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((s) => (
            <ServiceCard key={s.id} service={s} />
          ))}
        </div>
      </section>

      {/* Grooming feature + steps */}
      <section className="container-page mt-24 grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <img
          src={groomingImage}
          alt="A groomer brushing a small white dog while a cat rests nearby"
          width={1200}
          height={800}
          loading="lazy"
          className="aspect-[3/2] w-full rounded-[2rem] object-cover shadow-soft"
        />
        <div>
          <p className="eyebrow">How it works</p>
          <h2 className="mt-4 text-3xl font-medium sm:text-4xl">Requesting a visit takes a minute</h2>
          <ol className="mt-8 space-y-6">
            {STEPS.map((s) => (
              <li key={s.n} className="flex gap-5">
                <span className="font-display text-2xl text-clay">{s.n}</span>
                <div>
                  <h3 className="text-lg font-medium">{s.title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Vets */}
      {vets.length > 0 && (
        <section className="container-page mt-24">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="eyebrow">Our team</p>
              <h2 className="mt-4 max-w-xl text-3xl font-medium sm:text-4xl">
                Meet the people caring for your pet
              </h2>
            </div>
            <Link
              to="/vets"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:text-clay"
            >
              Meet all vets
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="mt-10 grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
            {vets.slice(0, 4).map((v) => (
              <VetCard key={v.id} vet={v} />
            ))}
          </div>
        </section>
      )}

      <CtaBand />
    </SiteShell>
  );
}
