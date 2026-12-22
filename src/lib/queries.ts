import { queryOptions } from "@tanstack/react-query";

import { getServices, getSiteSettings, getVets } from "./site.functions";

export const settingsQuery = queryOptions({
  queryKey: ["site-settings"],
  queryFn: () => getSiteSettings(),
  staleTime: 60_000,
});

export const servicesQuery = queryOptions({
  queryKey: ["public-services"],
  queryFn: () => getServices(),
  staleTime: 60_000,
});

export const vetsQuery = queryOptions({
  queryKey: ["public-vets"],
  queryFn: () => getVets(),
  staleTime: 60_000,
});
