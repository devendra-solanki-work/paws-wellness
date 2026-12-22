import { Link } from "@tanstack/react-router";
import { ArrowRight, Clock, UserRound } from "lucide-react";

import { categoryLabel } from "@/lib/site";
import { ServiceIcon } from "./ServiceIcon";

type Service = {
  id: string;
  name: string;
  category: string;
  summary: string;
  description: string;
  duration: string | null;
  price_label: string | null;
  icon: string;
};

export function ServiceCard({ service, detailed = false }: { service: Service; detailed?: boolean }) {
  return (
    <article className="group flex h-full flex-col rounded-3xl border border-border bg-card p-6 shadow-soft transition-transform duration-300 hover:-translate-y-1">
      <div className="flex items-center justify-between gap-3">
        <span className="grid size-12 place-items-center rounded-2xl bg-secondary text-primary">
          <ServiceIcon name={service.icon} className="size-6" />
        </span>
        <span className="rounded-full bg-sand px-3 py-1 text-xs font-medium text-muted-foreground">
          {categoryLabel(service.category)}
        </span>
      </div>
      <h3 className="mt-5 text-xl font-medium text-foreground">{service.name}</h3>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        {detailed && service.description ? service.description : service.summary}
      </p>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-6">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {service.duration && (
            <span className="inline-flex items-center gap-1.5">
              <Clock className="size-3.5" aria-hidden="true" />
              {service.duration}
            </span>
          )}
          {service.price_label && <span className="font-medium text-foreground">{service.price_label}</span>}
        </div>
        <Link
          to="/appointment"
          search={{ service: service.name }}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:text-clay"
        >
          Request
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}

type Vet = {
  id: string;
  name: string;
  title: string;
  specialty: string;
  bio: string;
  photo_url: string | null;
  years_experience: number | null;
};

export function VetCard({ vet, detailed = false }: { vet: Vet; detailed?: boolean }) {
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-soft">
      <div className="aspect-[4/5] overflow-hidden bg-secondary">
        {vet.photo_url ? (
          <img
            src={vet.photo_url}
            alt={`Portrait of ${vet.name}`}
            loading="lazy"
            width={720}
            height={900}
            className="size-full object-cover"
          />
        ) : (
          <div className="grid size-full place-items-center text-primary/40">
            <UserRound className="size-20" aria-hidden="true" />
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col p-6">
        <h3 className="text-xl font-medium text-foreground">{vet.name}</h3>
        {vet.title && <p className="mt-1 text-sm font-medium text-clay">{vet.title}</p>}
        {vet.specialty && <p className="mt-3 text-sm text-muted-foreground">{vet.specialty}</p>}
        {detailed && vet.bio && (
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{vet.bio}</p>
        )}
        {detailed && (
          <div className="mt-auto flex items-center justify-between gap-3 pt-6">
            {vet.years_experience != null ? (
              <span className="text-xs text-muted-foreground">
                {vet.years_experience} {vet.years_experience === 1 ? "year" : "years"} of experience
              </span>
            ) : (
              <span />
            )}
            <Link
              to="/appointment"
              search={{ vet: vet.name }}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:text-clay"
            >
              Request
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        )}
      </div>
    </article>
  );
}

export function CtaBand() {
  return (
    <section className="container-page mt-24">
      <div className="relative overflow-hidden rounded-[2rem] bg-secondary px-6 py-14 text-center sm:px-12 sm:py-20">
        <p className="eyebrow">Ready when you are</p>
        <h2 className="mx-auto mt-4 max-w-2xl text-3xl font-medium text-foreground sm:text-4xl">
          Tell us about your pet and we'll arrange a visit
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
          Send a request online and our team will be in touch to confirm a time that works for you.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            to="/appointment"
            className="inline-flex h-12 items-center justify-center rounded-full bg-primary px-7 text-sm font-semibold text-primary-foreground shadow-soft transition-colors hover:bg-primary/90"
          >
            Request an appointment
          </Link>
          <Link
            to="/contact"
            className="inline-flex h-12 items-center justify-center rounded-full border border-primary/25 bg-background px-7 text-sm font-semibold text-foreground transition-colors hover:bg-card"
          >
            Contact us
          </Link>
        </div>
      </div>
    </section>
  );
}
