import { PawPrint } from "lucide-react";

import { SITE_SHORT_NAME } from "@/lib/site";

export function Logo({ subtitle = "Veterinary Care" }: { subtitle?: string }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground">
        <PawPrint className="size-5" aria-hidden="true" />
      </span>
      <span className="flex flex-col leading-none">
        <span className="font-display text-lg font-semibold text-foreground">
          {SITE_SHORT_NAME}
        </span>
        <span className="mt-1 text-[0.65rem] font-medium uppercase tracking-[0.18em] text-muted-foreground">
          {subtitle}
        </span>
      </span>
    </span>
  );
}
