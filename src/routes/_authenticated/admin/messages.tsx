import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";

import { ConfirmDelete, Empty, LoadState, PageTitle, Panel } from "@/components/admin/ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export const Route = createFileRoute("/_authenticated/admin/messages")({
  component: MessagesPage,
});

const PAGE = 25;

function MessagesPage() {
  const [limit, setLimit] = useState(PAGE);
  const list = useQuery({
    queryKey: ["admin", "messages", limit],
    queryFn: async () => {
      const { data, error, count } = await supabase
        .from("contact_messages")
        .select("*", { count: "exact" })
        .order("created_at", { ascending: false })
        .order("id")
        .range(0, limit - 1);
      if (error) throw error;
      return { rows: data, total: count ?? data.length };
    },
    placeholderData: keepPreviousData,
  });

  return (
    <div>
      <PageTitle title="Messages" description="Messages sent through the contact form, newest first." />
      <LoadState isLoading={list.isLoading} isError={list.isError} />
      {list.data && list.data.rows.length === 0 && <Empty>No messages yet.</Empty>}
      <div className="space-y-4">
        {list.data?.rows.map((m) => <MessageCard key={m.id} m={m} />)}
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

function MessageCard({ m }: { m: Tables<"contact_messages"> }) {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: ["admin"] });
  const toggle = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("contact_messages").update({ is_read: !m.is_read }).eq("id", m.id);
      if (error) throw error;
    },
    onSuccess: () => void refresh(),
    onError: () => toast.error("That couldn't be saved. Please try again."),
  });
  const remove = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("contact_messages").delete().eq("id", m.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Message deleted");
      void refresh();
    },
    onError: () => toast.error("That couldn't be deleted. Please try again."),
  });

  return (
    <Panel className={m.is_read ? "" : "border-clay/50"}>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <h2 className="truncate font-sans text-lg font-semibold tracking-normal">
            {m.subject ?? "No subject"}
          </h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {m.name} · {format(new Date(m.created_at), "d MMM yyyy, h:mm a")}
          </p>
        </div>
        {!m.is_read && <Badge className="shrink-0 border-0 bg-clay text-clay-foreground">New</Badge>}
      </div>
      <p className="mt-4 whitespace-pre-line text-sm leading-relaxed">{m.message}</p>
      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm">
        <a href={`mailto:${m.email}`} className="break-all font-medium text-primary hover:underline">
          {m.email}
        </a>
        {m.phone && (
          <a href={`tel:${m.phone.replace(/[^0-9+]/g, "")}`} className="font-medium text-primary hover:underline">
            {m.phone}
          </a>
        )}
      </div>
      <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-border pt-4">
        <ConfirmDelete
          title="Delete this message?"
          description={`The message from ${m.name} will be removed permanently.`}
          onConfirm={() => remove.mutate()}
          trigger={
            <Button variant="ghost" size="sm" className="rounded-full text-destructive hover:text-destructive">
              <Trash2 />
              Delete
            </Button>
          }
        />
        <Button variant="outline" size="sm" className="rounded-full" disabled={toggle.isPending} onClick={() => toggle.mutate()}>
          {m.is_read ? "Mark as unread" : "Mark as read"}
        </Button>
      </div>
    </Panel>
  );
}
