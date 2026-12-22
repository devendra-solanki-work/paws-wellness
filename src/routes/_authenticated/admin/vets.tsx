import { useState, type ChangeEvent, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Trash2, UserRound } from "lucide-react";
import { toast } from "sonner";

import { ConfirmDelete, Empty, LoadState, PageTitle, Panel } from "@/components/admin/ui";
import { Field } from "@/components/site/Field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export const Route = createFileRoute("/_authenticated/admin/vets")({
  component: VetsAdmin,
});

type Vet = Tables<"vets">;
type Draft = {
  id: string | null;
  name: string;
  title: string;
  specialty: string;
  bio: string;
  photo_url: string;
  years_experience: string;
  sort_order: string;
  is_published: boolean;
};

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

function VetsAdmin() {
  const qc = useQueryClient();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [uploading, setUploading] = useState(false);
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["admin", "vets"] });
    void qc.invalidateQueries({ queryKey: ["public-vets"] });
  };

  const list = useQuery({
    queryKey: ["admin", "vets"],
    queryFn: async () => {
      const { data, error } = await supabase.from("vets").select("*").order("sort_order").order("id").limit(500);
      if (error) throw error;
      return data;
    },
  });

  const save = useMutation({
    mutationFn: async (d: Draft) => {
      const years = Number.parseInt(d.years_experience, 10);
      const row = {
        name: d.name.trim(),
        title: d.title.trim(),
        specialty: d.specialty.trim(),
        bio: d.bio.trim(),
        photo_url: d.photo_url || null,
        years_experience: Number.isFinite(years) && years >= 0 ? years : null,
        sort_order: Number.parseInt(d.sort_order, 10) || 0,
        is_published: d.is_published,
      };
      const { error } = d.id
        ? await supabase.from("vets").update(row).eq("id", d.id)
        : await supabase.from("vets").insert(row);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Profile saved");
      setDraft(null);
      refresh();
    },
    onError: () => toast.error("That couldn't be saved. Please try again."),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("vets").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Profile deleted");
      refresh();
    },
    onError: () => toast.error("That couldn't be deleted. Please try again."),
  });

  async function onPhoto(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !draft) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please choose an image file.");
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      toast.error("Please choose a photo smaller than 5 MB.");
      return;
    }
    setUploading(true);
    const ext = (file.name.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    const path = `vets/${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage.from("media").upload(path, file, { contentType: file.type });
    setUploading(false);
    if (error) {
      toast.error("The photo couldn't be uploaded. Please try again.");
      return;
    }
    const { data } = supabase.storage.from("media").getPublicUrl(path);
    setDraft((d) => (d ? { ...d, photo_url: data.publicUrl } : d));
  }

  const edit = (v: Vet) =>
    setDraft({
      id: v.id,
      name: v.name,
      title: v.title,
      specialty: v.specialty,
      bio: v.bio,
      photo_url: v.photo_url ?? "",
      years_experience: v.years_experience == null ? "" : String(v.years_experience),
      sort_order: String(v.sort_order),
      is_published: v.is_published,
    });

  const nextOrder = (list.data?.reduce((m, v) => Math.max(m, v.sort_order), 0) ?? 0) + 10;
  const add = () =>
    setDraft({
      id: null,
      name: "",
      title: "",
      specialty: "",
      bio: "",
      photo_url: "",
      years_experience: "",
      sort_order: String(nextOrder),
      is_published: true,
    });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!draft) return;
    if (draft.name.trim() === "") {
      toast.error("Please enter a name.");
      return;
    }
    save.mutate(draft);
  }

  return (
    <div>
      <PageTitle
        title="Vets"
        description="Profiles shown on the Our Vets page."
        action={
          <Button className="rounded-full" onClick={add}>
            <Plus />
            Add vet
          </Button>
        }
      />
      <LoadState isLoading={list.isLoading} isError={list.isError} />
      {list.data?.length === 0 && <Empty>No profiles yet. Add your first one.</Empty>}
      <div className="space-y-3">
        {list.data?.map((v) => (
          <Panel key={v.id} className="!p-4">
            <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 sm:grid-cols-[auto_minmax(0,1fr)_auto]">
              <span className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-secondary text-primary/50">
                {v.photo_url ? (
                  <img src={v.photo_url} alt="" className="size-full object-cover" />
                ) : (
                  <UserRound className="size-6" aria-hidden="true" />
                )}
              </span>
              <div className="min-w-0">
                <h2 className="truncate font-sans text-base font-semibold tracking-normal">{v.name}</h2>
                <p className="truncate text-sm text-muted-foreground">
                  {[v.title, v.specialty].filter(Boolean).join(" · ")}
                </p>
              </div>
              <div className="col-span-2 flex items-center justify-end gap-1 sm:col-span-1">
                {!v.is_published && <Badge variant="outline">Hidden</Badge>}
                <Button variant="ghost" size="sm" className="rounded-full" onClick={() => edit(v)}>
                  <Pencil />
                  Edit
                </Button>
                <ConfirmDelete
                  title="Delete this profile?"
                  description={`${v.name} will be removed from the website.`}
                  onConfirm={() => remove.mutate(v.id)}
                  trigger={
                    <Button variant="ghost" size="sm" className="rounded-full text-destructive hover:text-destructive">
                      <Trash2 />
                      <span className="sr-only">Delete {v.name}</span>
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
            <DialogTitle>{draft?.id ? "Edit vet" : "Add vet"}</DialogTitle>
            <DialogDescription>These details appear on the public website.</DialogDescription>
          </DialogHeader>
          {draft && (
            <form onSubmit={onSubmit} className="space-y-4">
              <div className="flex items-center gap-4">
                <span className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-2xl bg-secondary text-primary/50">
                  {draft.photo_url ? (
                    <img src={draft.photo_url} alt="" className="size-full object-cover" />
                  ) : (
                    <UserRound className="size-8" aria-hidden="true" />
                  )}
                </span>
                <div className="min-w-0 space-y-2">
                  <label htmlFor="v-photo" className="block text-sm font-medium">
                    Photo
                  </label>
                  <Input id="v-photo" type="file" accept="image/*" onChange={(e) => void onPhoto(e)} disabled={uploading} />
                  {uploading && <p className="text-xs text-muted-foreground">Uploading…</p>}
                </div>
              </div>
              <Field id="v-name" label="Name">
                <Input id="v-name" maxLength={120} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field id="v-title" label="Title" optional>
                  <Input id="v-title" maxLength={120} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
                </Field>
                <Field id="v-specialty" label="Specialty" optional>
                  <Input id="v-specialty" maxLength={160} value={draft.specialty} onChange={(e) => setDraft({ ...draft, specialty: e.target.value })} />
                </Field>
              </div>
              <Field id="v-bio" label="Bio" optional>
                <Textarea id="v-bio" rows={4} maxLength={1500} value={draft.bio} onChange={(e) => setDraft({ ...draft, bio: e.target.value })} />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field id="v-years" label="Years of experience" optional>
                  <Input id="v-years" type="number" min={0} max={80} inputMode="numeric" value={draft.years_experience} onChange={(e) => setDraft({ ...draft, years_experience: e.target.value })} />
                </Field>
                <Field id="v-order" label="Order">
                  <Input id="v-order" type="number" inputMode="numeric" value={draft.sort_order} onChange={(e) => setDraft({ ...draft, sort_order: e.target.value })} />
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
                <Button type="submit" className="rounded-full" disabled={save.isPending || uploading}>
                  {save.isPending ? "Saving…" : "Save profile"}
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
