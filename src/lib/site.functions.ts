import { createServerFn } from "@tanstack/react-start";

import { appointmentSchema, contactSchema } from "./forms";
import {
  fetchServices,
  fetchSettings,
  fetchVets,
  storeAppointment,
  storeContact,
} from "./site.server";

export const getSiteSettings = createServerFn({ method: "GET" }).handler(async () =>
  fetchSettings(),
);

export const getServices = createServerFn({ method: "GET" }).handler(async () => fetchServices());

export const getVets = createServerFn({ method: "GET" }).handler(async () => fetchVets());

export const submitAppointment = createServerFn({ method: "POST" })
  .inputValidator((d) => appointmentSchema.parse(d))
  .handler(async ({ data }) => storeAppointment(data));

export const submitContact = createServerFn({ method: "POST" })
  .inputValidator((d) => contactSchema.parse(d))
  .handler(async ({ data }) => storeContact(data));
