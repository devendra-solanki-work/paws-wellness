import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { ConfirmDelete, Empty, LoadState, PageTitle, Panel } from "@/components/admin/ui";
import { Field } from "@/components/site/Field";
import { ServiceIcon } from "@/components/site/ServiceIcon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { CATEGORIES, categoryLabel, ICON_KEYS } from "@/lib/site";

export const Route = createFileRoute("/_authenticated/admin/services")({
  component: ServicesAdmin,
});

type Service = Tables<"services">;
type Draft = {
  id: string | null;
  name: string;
  category: string;
  summary: string;
  description: string;
  duration: string;
  price_label: string;
  icon: string;
  sort_order: string;
  is_published: boolean;
};

const blank = (order: number): Draft => ({
  id: null,
  name: "",
  category: "healthcare",
  summary: "",
  description: "",
  duration: "",
  price_label: "",
  icon: "heart",
  sort_order: String(order),
  is_published: true,
});

function ServicesAdmin() {
  const qc = useQueryClient();
  const [draft, setDraft] = useState<Draft | null>(null);
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["admin", "services"] });
    void qc.invalidateQueries({ queryKey: ["public-services"] });
  };

  const list = useQuery({
    queryKey: ["admin", "services"],
    queryFn: async () => {
      const { data, error } = await supabase.from("services").select("*").order("sort_order").order("id").limit(500);
      if (error) throw error;
      return data;
    },
  });

  const save = useMutation({
    mutationFn: async (d: Draft) => {
      const row = {
        name: d.name.trim(),
        category: d.category,
        summary: d.summary.trim(),
        description: d.description.trim(),
        duration: d.duration.trim() || null,
        price_label: d.price_label.trim() || null,
        icon: d.icon,
        sort_order: Number.parseInt(d.sort_order, 10) || 0,
        is_published: d.is_published,
      };
      const { error } = d.id
        ? await supabase.from("services").update(row).eq("id", d.id)
        : await supabase.from("services").insert(row);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Service saved");
      setDraft(null);
      refresh();
    },
    onError: () => toast.error("That couldn't be saved. Please try again."),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("services").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Service deleted");
      refresh();
    },
    onError: () => toast.error("That couldn't be deleted. Please try again."),
  });

  const edit = (s: Service) =>
    setDraft({
      id: s.id,
      name: s.name,
      category: s.category,
      summary: s.summary,
      description: s.description,
      duration: s.duration ?? "",
      price_label: s.price_label ?? "",
      icon: s.icon,
      sort_order: String(s.sort_order),
      is_published: s.is_published,
    });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!draft) return;
    if (draft.name.trim() === "") {
      toast.error("Please give the service a name.");
      return;
    }
    save.mutate(draft);
  }

  const nextOrder = (list.data?.reduce((m, s) => Math.max(m, s.sort_order), 0) ?? 0) + 10;

  return (
    <div>
      <PageTitle
        title="Services"
        description="What's listed on the Services page."
        action={
          <Button className="rounded-full" onClick={() => setDraft(blank(nextOrder))}>
            <Plus />
            Add service
          </Button>
        }
      />
      <LoadState isLoading={list.isLoading} isError={list.isError} />
      {list.data?.length === 0 && <Empty>No services yet. Add your first one.</Empty>}
      <div className="space-y-3">
        {list.data?.map((s) => (
          <Panel key={s.id} className="!p-4">
            <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 sm:grid-cols-[auto_minmax(0,1fr)_auto]">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-secondary text-primary">
                <ServiceIcon name={s.icon} className="size-5" />
              </span>
              <div className="min-w-0">
                <h2 className="truncate font-sans text-base font-semibold tracking-normal">{s.name}</h2>
                <p className="truncate text-sm text-muted-foreground">
                  {categoryLabel(s.category)}
                  {s.duration ? ` · ${s.duration}` : ""}
                  {s.price_label ? ` · ${s.price_label}` : ""}
                </p>
              </div>
              <div className="col-span-2 flex items-center justify-end gap-1 sm:col-span-1">
                {!s.is_published && <Badge variant="outline">Hidden</Badge>}
                <Button variant="ghost" size="sm" className="rounded-full" onClick={() => edit(s)}>
                  <Pencil />
                  Edit
                </Button>
                <ConfirmDelete
                  title="Delete this service?"
                  description={`"${s.name}" will be removed from the website.`}
                  onConfirm={() => remove.mutate(s.id)}
                  trigger={
                    <Button variant="ghost" size="sm" className="rounded-full text-destructive hover:text-destructive">
                      <Trash2 />
                      <span className="sr-only">Delete {s.name}</span>
                    </Button>
                  }
                />
              </div>
            </div>
          </Panel>
        ))}
      </div>

      <Dialog open={draft !== null} onOpenChange={(o) => !o && setDraft(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{draft?.id ? "Edit service" : "Add service"}</DialogTitle>
            <DialogDescription>These details appear on the public website.</DialogDescription>
          </DialogHeader>
          {draft && (
            <form onSubmit={onSubmit} className="space-y-4">
              <Field id="s-name" label="Name">
                <Input id="s-name" maxLength={120} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field id="s-category" label="Category">
                  <Select value={draft.category} onValueChange={(v) => setDraft({ ...draft, category: v })}>
                    <SelectTrigger id="s-category" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map((c) => (
                        <SelectItem key={c.key} value={c.key}>
                          {c.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field id="s-icon" label="Icon">
                  <Select value={draft.icon} onValueChange={(v) => setDraft({ ...draft, icon: v })}>
                    <SelectTrigger id="s-icon" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ICON_KEYS.map((k) => (
                        <SelectItem key={k} value={k}>
                          <span className="flex items-center gap-2 capitalize">
                            <ServiceIcon name={k} className="size-4" />
                            {k}
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              </div>
              <Field id="s-summary" label="Short summary">
                <Input id="s-summary" maxLength={200} value={draft.summary} onChange={(e) => setDraft({ ...draft, summary: e.target.value })} />
              </Field>
              <Field id="s-description" label="Full description">
                <Textarea id="s-description" rows={4} maxLength={1500} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
              </Field>
              <div className="grid gap-4 sm:grid-cols-3">
                <Field id="s-duration" label="Duration" optional>
                  <Input id="s-duration" maxLength={40} placeholder="30 min" value={draft.duration} onChange={(e) => setDraft({ ...draft, duration: e.target.value })} />
                </Field>
                <Field id="s-price" label="Price note" optional>
                  <Input id="s-price" maxLength={60} value={draft.price_label} onChange={(e) => setDraft({ ...draft, price_label: e.target.value })} />
                </Field>
                <Field id="s-order" label="Order">
                  <Input id="s-order" type="number" inputMode="numeric" value={draft.sort_order} onChange={(e) => setDraft({ ...draft, sort_order: e.target.value })} />
                </Field>
              </div>
              <label className="flex items-center gap-3 text-sm font-medium">
                <Switch checked={draft.is_published} onCheckedChange={(v) => setDraft({ ...draft, is_published: v })} />
                Show on website
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" className="rounded-full" onClick={() => setDraft(null)}>
                  Cancel
                </Button>
                <Button type="submit" className="rounded-full" disabled={save.isPending}>
                  {save.isPending ? "Saving…" : "Save service"}
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
