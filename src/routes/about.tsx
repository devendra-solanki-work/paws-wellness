import { createFileRoute } from "@tanstack/react-router";
import { HeartHandshake, Leaf, MessagesSquare, ShieldCheck } from "lucide-react";

import groomingImage from "@/assets/grooming.jpg";
import { CtaBand } from "@/components/site/Cards";
import { RouteError, RouteNotFound } from "@/components/site/RouteFallbacks";
import { PageIntro, SiteShell } from "@/components/site/SiteShell";
import { settingsQuery } from "@/lib/queries";
import { pageHead, SITE_NAME } from "@/lib/site";

export const Route = createFileRoute("/about")({
  loader: ({ context }) => context.queryClient.ensureQueryData(settingsQuery),
  head: () =>
    pageHead(
      "About us",
      `Learn about ${SITE_NAME}, our approach to pet healthcare, grooming and wellness, and the values that guide our team.`,
    ),
  component: About,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

const VALUES = [
  {
    icon: HeartHandshake,
    title: "Compassion first",
    text: "Every decision starts with what is kindest and most comfortable for the animal in front of us.",
  },
  {
    icon: MessagesSquare,
    title: "Open conversations",
    text: "We explain options clearly and make decisions together with you.",
  },
  {
    icon: ShieldCheck,
    title: "Careful standards",
    text: "From hygiene to record keeping, we hold ourselves to consistent, careful practice.",
  },
  {
    icon: Leaf,
    title: "Whole-pet wellbeing",
    text: "Health, grooming, diet and behaviour all shape how a pet feels, so we look at them together.",
  },
];

function About() {
  return (
    <SiteShell>
      <PageIntro eyebrow="About us" title="A calm, caring place for pets and the people who love them">
        {SITE_NAME} is a pet-care and veterinary organization offering healthcare, grooming and
        wellness services under one roof.
      </PageIntro>

      <section className="container-page mt-16 grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <div>
          <p className="eyebrow">Our approach</p>
          <h2 className="mt-4 text-3xl font-medium sm:text-4xl">Care that looks at the whole animal</h2>
          <div className="mt-6 space-y-4 leading-relaxed text-muted-foreground">
            <p>
              We believe good pet care is built on trust. That means taking the time to get to know
              each animal, listening to the people who know them best, and explaining our thinking
              in plain language.
            </p>
            <p>
              By bringing veterinary care, grooming and wellness guidance together, we can notice
              small changes early and support your pet consistently through every stage of life.
            </p>
          </div>
        </div>
        <img
          src={groomingImage}
          alt="A member of the team grooming a small white dog"
          width={1200}
          height={800}
          className="aspect-[3/2] w-full rounded-[2rem] object-cover shadow-soft"
        />
      </section>

      <section className="container-page mt-24">
        <p className="eyebrow">What guides us</p>
        <h2 className="mt-4 text-3xl font-medium sm:text-4xl">Our values</h2>
        <div className="mt-10 grid gap-5 sm:grid-cols-2">
          {VALUES.map((v) => (
            <div key={v.title} className="rounded-3xl border border-border bg-card p-7">
              <v.icon className="size-6 text-clay" aria-hidden="true" />
              <h3 className="mt-4 text-xl font-medium">{v.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{v.text}</p>
            </div>
          ))}
        </div>
      </section>

      <CtaBand />
    </SiteShell>
  );
}
