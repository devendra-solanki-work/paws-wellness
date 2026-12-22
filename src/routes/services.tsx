import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";

import { CtaBand, ServiceCard } from "@/components/site/Cards";
import { RouteError, RouteNotFound } from "@/components/site/RouteFallbacks";
import { PageIntro, SiteShell } from "@/components/site/SiteShell";
import { servicesQuery, settingsQuery } from "@/lib/queries";
import { CATEGORIES, pageHead } from "@/lib/site";

export const Route = createFileRoute("/services")({
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(settingsQuery),
      context.queryClient.ensureQueryData(servicesQuery),
    ]);
  },
  head: () =>
    pageHead(
      "Services",
      "Explore our veterinary healthcare, grooming and wellness services for dogs, cats and other pets.",
    ),
  component: Services,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function Services() {
  const { data: services } = useSuspenseQuery(servicesQuery);
  return (
    <SiteShell>
      <PageIntro eyebrow="Services" title="Healthcare, grooming and wellness in one place">
        Browse what we offer and request an appointment for the service that fits your pet.
      </PageIntro>

      {services.length === 0 && (
        <p className="container-page mt-16 text-muted-foreground">
          Our services will be listed here soon.
        </p>
      )}

      {CATEGORIES.map((c) => {
        const items = services.filter((s) => s.category === c.key);
        if (items.length === 0) return null;
        return (
          <section key={c.key} id={c.key} className="container-page mt-16 scroll-mt-28">
            <div className="max-w-2xl">
              <h2 className="text-3xl font-medium">{c.label}</h2>
              <p className="mt-2 text-muted-foreground">{c.blurb}</p>
            </div>
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((s) => (
                <ServiceCard key={s.id} service={s} detailed />
              ))}
            </div>
          </section>
        );
      })}

      <CtaBand />
    </SiteShell>
  );
}
