import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { CalendarDays, Mail, PawPrint, Phone, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { ConfirmDelete, Empty, LoadState, PageTitle, Panel } from "@/components/admin/ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { APPOINTMENT_STATUSES, statusLabel } from "@/lib/site";

export const Route = createFileRoute("/_authenticated/admin/")({
  validateSearch: (s: Record<string, unknown>): { status?: string } => {
    const status = s["status"];
    return typeof status === "string" && status ? { status } : {};
  },
  component: AppointmentsPage,
});

type Appointment = Tables<"appointment_requests">;
const PAGE = 25;

const STATUS_STYLE: Record<string, string> = {
  new: "bg-clay text-clay-foreground",
  contacted: "bg-sand text-foreground",
  confirmed: "bg-primary text-primary-foreground",
  completed: "bg-secondary text-secondary-foreground",
  cancelled: "bg-muted text-muted-foreground",
};

function AppointmentsPage() {
  const search = Route.useSearch();
  const status = APPOINTMENT_STATUSES.some((s) => s.key === search.status) ? search.status : undefined;
  const [limit, setLimit] = useState(PAGE);

  const stats = useQuery({
    queryKey: ["admin", "stats"],
    queryFn: async () => {
      const [newReq, allReq, unread] = await Promise.all([
        supabase.from("appointment_requests").select("id", { count: "exact", head: true }).eq("status", "new"),
        supabase.from("appointment_requests").select("id", { count: "exact", head: true }),
        supabase.from("contact_messages").select("id", { count: "exact", head: true }).eq("is_read", false),
      ]);
      if (newReq.error || allReq.error || unread.error) throw new Error("stats failed");
      return { newReq: newReq.count ?? 0, allReq: allReq.count ?? 0, unread: unread.count ?? 0 };
    },
  });

  const list = useQuery({
    queryKey: ["admin", "appointments", status ?? "all", limit],
    queryFn: async () => {
      let q = supabase
        .from("appointment_requests")
        .select("*", { count: "exact" })
        .order("created_at", { ascending: false })
        .order("id")
        .range(0, limit - 1);
      if (status) q = q.eq("status", status);
      const { data, error, count } = await q;
      if (error) throw error;
      return { rows: data, total: count ?? data.length };
    },
    placeholderData: keepPreviousData,
  });

  return (
    <div>
      <PageTitle title="Appointment requests" description="Requests sent through the website, newest first." />

      <div className="mb-6 grid grid-cols-3 gap-3">
        {[
          { label: "New requests", value: stats.data?.newReq },
          { label: "All requests", value: stats.data?.allReq },
          { label: "Unread messages", value: stats.data?.unread },
        ].map((s) => (
          <Panel key={s.label} className="!p-4">
            <p className="font-display text-3xl font-medium">{s.value ?? "–"}</p>
            <p className="mt-1 text-xs text-muted-foreground sm:text-sm">{s.label}</p>
          </Panel>
        ))}
      </div>

      <div className="mb-5 flex gap-2 overflow-x-auto pb-1">
        {[{ key: undefined, label: "All" }, ...APPOINTMENT_STATUSES].map((s) => (
          <Link
            key={s.label}
            from={Route.fullPath}
            to="."
            search={s.key ? { status: s.key } : {}}
            className={`shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium ${
              status === s.key
                ? "border-primary bg-secondary text-foreground"
                : "border-border bg-card text-muted-foreground hover:text-foreground"
            }`}
          >
            {s.label}
          </Link>
        ))}
      </div>

      <LoadState isLoading={list.isLoading} isError={list.isError} />
      {list.data && list.data.rows.length === 0 && (
        <Empty>
          {status
            ? `No ${statusLabel(status).toLowerCase()} requests.`
            : "No appointment requests yet. They'll appear here as soon as someone sends one."}
        </Empty>
      )}
      <div className="space-y-4">
        {list.data?.rows.map((a) => <AppointmentCard key={a.id} a={a} />)}
      </div>
      {list.data && list.data.rows.length < list.data.total && (
        <div className="mt-6 text-center">
          <Button variant="outline" className="rounded-full" onClick={() => setLimit((l) => l + PAGE)}>
            Show more
          </Button>
        </div>
      )}
    </div>
  );
}

function AppointmentCard({ a }: { a: Appointment }) {
  const qc = useQueryClient();
  const [notes, setNotes] = useState(a.admin_notes ?? "");
  const refresh = () => qc.invalidateQueries({ queryKey: ["admin"] });

  const update = useMutation({
    mutationFn: async (patch: { status?: string; admin_notes?: string | null }) => {
      const { error } = await supabase.from("appointment_requests").update(patch).eq("id", a.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Saved");
      void refresh();
    },
    onError: () => toast.error("That couldn't be saved. Please try again."),
  });

  const remove = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("appointment_requests").delete().eq("id", a.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Request deleted");
      void refresh();
    },
    onError: () => toast.error("That couldn't be deleted. Please try again."),
  });

  const petLine = [a.pet_species, a.pet_breed, a.pet_age, a.pet_sex].filter(Boolean).join(" · ");

  return (
    <Panel>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <h2 className="truncate font-sans text-lg font-semibold tracking-normal">
            {a.pet_name} <span className="font-normal text-muted-foreground">with {a.owner_name}</span>
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Received {format(new Date(a.created_at), "d MMM yyyy, h:mm a")}
          </p>
        </div>
        <Badge className={`shrink-0 border-0 ${STATUS_STYLE[a.status] ?? ""}`}>{statusLabel(a.status)}</Badge>
      </div>

      <dl className="mt-4 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
        <div className="flex gap-2.5">
          <PawPrint className="mt-0.5 size-4 shrink-0 text-clay" aria-hidden="true" />
          <span>{petLine}</span>
        </div>
        <div className="flex gap-2.5">
          <CalendarDays className="mt-0.5 size-4 shrink-0 text-clay" aria-hidden="true" />
          <span>
            {a.preferred_date ? format(new Date(`${a.preferred_date}T00:00:00`), "EEE d MMM yyyy") : "No date"}
            {a.preferred_time ? ` · ${a.preferred_time}` : ""}
          </span>
        </div>
        <div className="flex gap-2.5">
          <Phone className="mt-0.5 size-4 shrink-0 text-clay" aria-hidden="true" />
          <a href={`tel:${a.owner_phone.replace(/[^0-9+]/g, "")}`} className="hover:underline">
            {a.owner_phone}
          </a>
        </div>
        <div className="flex min-w-0 gap-2.5">
          <Mail className="mt-0.5 size-4 shrink-0 text-clay" aria-hidden="true" />
          <a href={`mailto:${a.owner_email}`} className="break-all hover:underline">
            {a.owner_email}
          </a>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Service</dt>
          <dd>{a.service_name ?? "Not specified"}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Preferred vet</dt>
          <dd>{a.vet_name ?? "No preference"}</dd>
        </div>
      </dl>

      {a.notes && (
        <p className="mt-4 whitespace-pre-line rounded-xl bg-muted p-3 text-sm">{a.notes}</p>
      )}

      <div className="mt-5 grid gap-4 border-t border-border pt-5 sm:grid-cols-[12rem_minmax(0,1fr)]">
        <div className="space-y-1.5">
          <label htmlFor={`status-${a.id}`} className="text-xs font-medium text-muted-foreground">
            Status
          </label>
          <Select value={a.status} onValueChange={(v) => update.mutate({ status: v })}>
            <SelectTrigger id={`status-${a.id}`} className="h-10 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {APPOINTMENT_STATUSES.map((s) => (
                <SelectItem key={s.key} value={s.key}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor={`notes-${a.id}`} className="text-xs font-medium text-muted-foreground">
            Staff notes (private)
          </label>
          <Textarea
            id={`notes-${a.id}`}
            rows={2}
            maxLength={2000}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>
      </div>
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <ConfirmDelete
          title="Delete this request?"
          description={`The request for ${a.pet_name} will be removed permanently.`}
          onConfirm={() => remove.mutate()}
          trigger={
            <Button variant="ghost" size="sm" className="rounded-full text-destructive hover:text-destructive">
              <Trash2 />
              Delete
            </Button>
          }
        />
        <Button
          size="sm"
          className="rounded-full"
          disabled={update.isPending || notes === (a.admin_notes ?? "")}
          onClick={() => update.mutate({ admin_notes: notes.trim() === "" ? null : notes.trim() })}
        >
          Save notes
        </Button>
      </div>
    </Panel>
  );
}
