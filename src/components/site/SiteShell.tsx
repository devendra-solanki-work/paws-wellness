import { useState, type ReactNode } from "react";
import { Link, useHydrated } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Clock, Mail, MapPin, Menu, Phone } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { settingsQuery } from "@/lib/queries";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/site";
import { Logo } from "./Logo";

const NAV = [
  { to: "/", label: "Home" },
  { to: "/about", label: "About" },
  { to: "/services", label: "Services" },
  { to: "/vets", label: "Our Vets" },
  { to: "/contact", label: "Contact" },
] as const;

function Header() {
  const [open, setOpen] = useState(false);
  const hydrated = useHydrated();
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md">
      <div className="container-page flex h-16 items-center justify-between gap-4 sm:h-20">
        <Link to="/" aria-label={`${SITE_NAME} home`}>
          <Logo />
        </Link>
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              activeOptions={{ exact: true }}
              className="rounded-full px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              activeProps={{ className: "bg-secondary text-foreground" }}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Button asChild className="hidden rounded-full px-5 sm:inline-flex">
            <Link to="/appointment">Request appointment</Link>
          </Button>
          <Sheet open={open} onOpenChange={setOpen}>
              <Button type="button" disabled={!hydrated} onClick={() => setOpen(true)} aria-expanded={open} variant="outline" size="icon-lg" className="rounded-full lg:hidden">
                <Menu />
                <span className="sr-only">Open menu</span>
              </Button>
            <SheetContent side="right" className="w-[85%] max-w-sm p-6">
              <SheetTitle className="sr-only">Menu</SheetTitle>
              <Logo />
              <nav className="mt-8 flex flex-col gap-1" aria-label="Mobile">
                {NAV.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    activeOptions={{ exact: true }}
                    onClick={() => setOpen(false)}
                    className="rounded-xl px-4 py-3 font-display text-xl text-foreground"
                    activeProps={{ className: "bg-secondary" }}
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
              <Button asChild size="lg" className="mt-6 h-12 w-full rounded-full">
                <Link to="/appointment" onClick={() => setOpen(false)}>
                  Request appointment
                </Link>
              </Button>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}

function Footer() {
  const { data: s } = useSuspenseQuery(settingsQuery);
  return (
    <footer className="mt-24 bg-primary text-primary-foreground">
      <div className="container-page grid gap-10 py-14 md:grid-cols-[1.3fr_1fr_1fr_1.2fr]">
        <div>
          <p className="font-display text-2xl font-medium">{SITE_NAME}</p>
          <p className="mt-3 max-w-xs text-sm text-primary-foreground/75">{SITE_TAGLINE}</p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary-foreground/60">
            Explore
          </p>
          <ul className="mt-4 space-y-2 text-sm">
            {NAV.map((item) => (
              <li key={item.to}>
                <Link to={item.to} className="text-primary-foreground/85 hover:text-primary-foreground">
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Link
                to="/appointment"
                className="text-primary-foreground/85 hover:text-primary-foreground"
              >
                Request appointment
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary-foreground/60">
            Opening hours
          </p>
          <ul className="mt-4 space-y-2 text-sm text-primary-foreground/85">
            {s.hours_weekdays && <li>Mon – Fri: {s.hours_weekdays}</li>}
            {s.hours_saturday && <li>Saturday: {s.hours_saturday}</li>}
            {s.hours_sunday && <li>Sunday: {s.hours_sunday}</li>}
          </ul>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary-foreground/60">
            Get in touch
          </p>
          <ul className="mt-4 space-y-3 text-sm text-primary-foreground/85">
            {s.phone && (
              <li className="flex gap-2.5">
                <Phone className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <a href={`tel:${s.phone.replace(/[^0-9+]/g, "")}`}>{s.phone}</a>
              </li>
            )}
            {s.email && (
              <li className="flex gap-2.5">
                <Mail className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <a href={`mailto:${s.email}`} className="break-all">
                  {s.email}
                </a>
              </li>
            )}
            {s.address && (
              <li className="flex gap-2.5">
                <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span className="whitespace-pre-line">{s.address}</span>
              </li>
            )}
          </ul>
        </div>
      </div>
      <div className="border-t border-primary-foreground/15">
        <div className="container-page flex flex-col gap-2 py-5 text-xs text-primary-foreground/65 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {SITE_NAME}. All rights reserved.
          </p>
          <Link to="/admin" className="hover:text-primary-foreground">
            Staff sign in
          </Link>
        </div>
      </div>
    </footer>
  );
}

export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}

export function PageIntro({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <section className="border-b border-border/70 bg-sand/60">
      <div className="container-page py-14 sm:py-20">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="mt-4 max-w-3xl text-4xl font-medium text-foreground sm:text-5xl">{title}</h1>
        {children && (
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted-foreground">{children}</p>
        )}
      </div>
    </section>
  );
}

export function HoursLine({ icon = true }: { icon?: boolean }) {
  const { data: s } = useSuspenseQuery(settingsQuery);
  if (!s.hours_weekdays) return null;
  return (
    <span className="inline-flex items-center gap-2">
      {icon && <Clock className="size-4" aria-hidden="true" />}
      Mon – Fri {s.hours_weekdays}
    </span>
  );
}
