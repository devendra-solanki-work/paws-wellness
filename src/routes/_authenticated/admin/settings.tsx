import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { LoadState, PageTitle, Panel } from "@/components/admin/ui";
import { Field } from "@/components/site/Field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/admin/settings")({
  component: SettingsAdmin,
});

type Form = {
  phone: string;
  email: string;
  address: string;
  hours_weekdays: string;
  hours_saturday: string;
  hours_sunday: string;
  emergency_note: string;
};

const COLUMNS = "phone, email, address, hours_weekdays, hours_saturday, hours_sunday, emergency_note";

function SettingsAdmin() {
  const qc = useQueryClient();
  const [form, setForm] = useState<Form | null>(null);

  const current = useQuery({
    queryKey: ["admin", "settings"],
    queryFn: async () => {
      const { data, error } = await supabase.from("site_settings").select(COLUMNS).single();
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    if (current.data) setForm((f) => f ?? current.data);
  }, [current.data]);

  const save = useMutation({
    mutationFn: async (f: Form) => {
      const { error } = await supabase.from("site_settings").update(f).eq("id", true);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Clinic details saved");
      void qc.invalidateQueries({ queryKey: ["admin", "settings"] });
      void qc.invalidateQueries({ queryKey: ["site-settings"] });
    },
    onError: () => toast.error("That couldn't be saved. Please try again."),
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (form) save.mutate(form);
  }

  const input = (key: keyof Form, label: string, max: number, type = "text") =>
    form && (
      <Field id={`set-${key}`} label={label}>
        <Input
          id={`set-${key}`}
          type={type}
          maxLength={max}
          value={form[key]}
          onChange={(e) => setForm({ ...form, [key]: e.target.value })}
          className="h-11"
        />
      </Field>
    );

  return (
    <div className="max-w-2xl">
      <PageTitle title="Clinic details" description="Contact details and opening hours shown across the website." />
      <LoadState isLoading={current.isLoading} isError={current.isError} />
      {form && (
        <Panel>
          <form onSubmit={onSubmit} className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              {input("phone", "Phone", 40, "tel")}
              {input("email", "Email", 255, "email")}
            </div>
            <Field id="set-address" label="Address">
              <Textarea
                id="set-address"
                rows={3}
                maxLength={300}
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </Field>
            <div className="grid gap-5 sm:grid-cols-3">
              {input("hours_weekdays", "Mon – Fri hours", 60)}
              {input("hours_saturday", "Saturday hours", 60)}
              {input("hours_sunday", "Sunday hours", 60)}
            </div>
            <Field id="set-emergency" label="Note shown on the Contact page" optional>
              <Textarea
                id="set-emergency"
                rows={3}
                maxLength={400}
                value={form.emergency_note}
                onChange={(e) => setForm({ ...form, emergency_note: e.target.value })}
              />
            </Field>
            <Button type="submit" className="h-11 rounded-full px-6" disabled={save.isPending}>
              {save.isPending ? "Saving…" : "Save details"}
            </Button>
          </form>
        </Panel>
      )}
    </div>
  );
}
