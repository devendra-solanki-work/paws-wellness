import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";

import { CtaBand, VetCard } from "@/components/site/Cards";
import { RouteError, RouteNotFound } from "@/components/site/RouteFallbacks";
import { PageIntro, SiteShell } from "@/components/site/SiteShell";
import { settingsQuery, vetsQuery } from "@/lib/queries";
import { pageHead } from "@/lib/site";

export const Route = createFileRoute("/vets")({
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(settingsQuery),
      context.queryClient.ensureQueryData(vetsQuery),
    ]);
  },
  head: () =>
    pageHead(
      "Our vets",
      "Meet our veterinary professionals, their specialties and experience, and request an appointment with the vet of your choice.",
    ),
  component: Vets,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function Vets() {
  const { data: vets } = useSuspenseQuery(vetsQuery);
  return (
    <SiteShell>
      <PageIntro eyebrow="Our vets" title="Experienced, kind hands for your pet">
        Get to know the veterinary professionals behind our care.
      </PageIntro>
      <section className="container-page mt-16">
        {vets.length === 0 ? (
          <p className="text-muted-foreground">Our team profiles will be listed here soon.</p>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {vets.map((v) => (
              <VetCard key={v.id} vet={v} detailed />
            ))}
          </div>
        )}
      </section>
      <CtaBand />
    </SiteShell>
  );
}
