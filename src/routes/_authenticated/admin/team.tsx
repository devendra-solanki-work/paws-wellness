import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";

import { ConfirmDelete, Empty, LoadState, PageTitle, Panel } from "@/components/admin/ui";
import { Field } from "@/components/site/Field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/admin/team")({
  component: TeamAdmin,
});

const emailSchema = z.string().trim().toLowerCase().email().max(255);

function TeamAdmin() {
  const { isOwner, user } = Route.useRouteContext();
  const qc = useQueryClient();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const refresh = () => qc.invalidateQueries({ queryKey: ["admin", "team"] });

  const list = useQuery({
    queryKey: ["admin", "team"],
    enabled: isOwner,
    queryFn: async () => {
      const { data, error: err } = await supabase
        .from("team_invites")
        .select("id, email, user_id, created_at")
        .order("created_at")
        .order("id")
        .limit(500);
      if (err) throw err;
      return data;
    },
  });

  const add = useMutation({
    mutationFn: async (value: string) => {
      const { error: err } = await supabase.from("team_invites").insert({ email: value });
      if (err) throw err;
    },
    onSuccess: () => {
      toast.success("Team member added");
      setEmail("");
      void refresh();
    },
    onError: (err: { code?: string }) =>
      setError(err.code === "23505" ? "That email is already on the team." : "That couldn't be added. Please try again."),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error: err } = await supabase.from("team_invites").delete().eq("id", id);
      if (err) throw err;
    },
    onSuccess: () => {
      toast.success("Access removed");
      void refresh();
    },
    onError: () => toast.error("That couldn't be removed. Please try again."),
  });

  if (!isOwner) {
    return <Empty>Only the clinic owner can manage the team.</Empty>;
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) {
      setError("Please enter a valid email address.");
      return;
    }
    if (parsed.data === user.email.toLowerCase()) {
      setError("That's your own account. You already have access.");
      return;
    }
    add.mutate(parsed.data);
  }

  return (
    <div className="max-w-2xl">
      <PageTitle
        title="Team"
        description="Give staff their own access to this dashboard. Only you can see this page."
      />
      <Panel>
        <form onSubmit={onSubmit} noValidate className="space-y-3">
          <Field id="team-email" label="Staff member's email" error={error ?? undefined}>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                id="team-email"
                type="email"
                maxLength={255}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11"
              />
              <Button type="submit" className="h-11 shrink-0 rounded-full px-6" disabled={add.isPending}>
                Add to team
              </Button>
            </div>
          </Field>
          <p className="text-sm text-muted-foreground">
            After you add them, ask them to open Staff sign in on the website and create an account
            (or continue with Google) using this exact email.
          </p>
        </form>
      </Panel>

      <h2 className="mb-3 mt-8 text-xl font-medium">Team members</h2>
      <Panel className="!p-4">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <p className="truncate text-sm font-medium">{user.email}</p>
          <Badge className="border-0 bg-primary text-primary-foreground">Owner</Badge>
        </div>
      </Panel>
      <div className="mt-3 space-y-3">
        <LoadState isLoading={list.isLoading} isError={list.isError} />
        {list.data?.length === 0 && <Empty>No staff added yet.</Empty>}
        {list.data?.map((m) => (
          <Panel key={m.id} className="!p-4">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{m.email}</p>
                <p className="text-xs text-muted-foreground">
                  {m.user_id ? "Has access" : "Waiting for them to create an account"}
                </p>
              </div>
              <ConfirmDelete
                title="Remove this team member?"
                description={`${m.email} will no longer be able to use the dashboard.`}
                onConfirm={() => remove.mutate(m.id)}
                trigger={
                  <Button variant="ghost" size="sm" className="rounded-full text-destructive hover:text-destructive">
                    <Trash2 />
                    Remove
                  </Button>
                }
              />
            </div>
          </Panel>
        ))}
      </div>
    </div>
  );
}
