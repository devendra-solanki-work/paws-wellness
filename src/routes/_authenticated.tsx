import { useEffect } from "react";
import { createFileRoute, Link, Outlet, redirect, useNavigate } from "@tanstack/react-router";
import { ExternalLink, LogOut } from "lucide-react";

import { Logo } from "@/components/site/Logo";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user;
    if (!user) throw redirect({ to: "/auth" });
    const { data: roles } = await supabase.from("user_roles").select("role").eq("user_id", user.id);
    const list = (roles ?? []).map((r) => r.role);
    return {
      user: { id: user.id, email: user.email ?? "" },
      isAdmin: list.includes("admin"),
      isOwner: list.includes("owner"),
    };
  },
  head: () => ({ meta: [{ title: "Staff dashboard" }, { name: "robots", content: "noindex" }] }),
  component: AdminLayout,
});

const NAV = [
  { to: "/admin", label: "Appointments", exact: true },
  { to: "/admin/messages", label: "Messages", exact: false },
  { to: "/admin/services", label: "Services", exact: false },
  { to: "/admin/vets", label: "Vets", exact: false },
  { to: "/admin/settings", label: "Clinic details", exact: false },
] as const;

function AdminLayout() {
  const { user, isAdmin, isOwner } = Route.useRouteContext();
  const navigate = useNavigate();

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") void navigate({ to: "/auth" });
    });
    return () => sub.subscription.unsubscribe();
  }, [navigate]);

  const signOut = () => void supabase.auth.signOut();

  if (!isAdmin) {
    return (
      <div className="grid min-h-screen place-items-center bg-sand/60 px-5">
        <div className="w-full max-w-md rounded-3xl border border-border bg-card p-8 text-center shadow-soft">
          <h1 className="text-2xl font-medium">No dashboard access yet</h1>
          <p className="mt-3 text-sm text-muted-foreground">
            You're signed in as {user.email}, but this account hasn't been added to the team. Ask the
            clinic owner to add this email on the Team page, then sign in again.
          </p>
          <div className="mt-6 flex flex-col gap-3">
            <Button className="h-11 rounded-full" onClick={signOut}>
              Sign out
            </Button>
            <Button asChild variant="outline" className="h-11 rounded-full">
              <Link to="/">Back to website</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const linkClass =
    "shrink-0 rounded-full px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground";
  const active = { className: "bg-primary text-primary-foreground hover:text-primary-foreground" };

  return (
    <div className="min-h-screen bg-sand/40">
      <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur-md">
        <div className="container-page flex h-16 items-center justify-between gap-3">
          <Link to="/admin" aria-label="Dashboard home">
            <Logo subtitle="Staff dashboard" />
          </Link>
          <div className="flex items-center gap-2">
            <span className="hidden max-w-[16rem] truncate text-sm text-muted-foreground md:inline">
              {user.email}
            </span>
            <Button asChild variant="ghost" size="sm" className="rounded-full">
              <Link to="/">
                <ExternalLink />
                <span className="hidden sm:inline">View site</span>
                <span className="sr-only sm:hidden">View site</span>
              </Link>
            </Button>
            <Button variant="outline" size="sm" className="rounded-full" onClick={signOut}>
              <LogOut />
              Sign out
            </Button>
          </div>
        </div>
        <nav className="container-page flex gap-1 overflow-x-auto pb-3" aria-label="Dashboard">
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              activeOptions={{ exact: item.exact, includeSearch: false }}
              className={linkClass}
              activeProps={active}
            >
              {item.label}
            </Link>
          ))}
          {isOwner && (
            <Link to="/admin/team" className={linkClass} activeProps={active}>
              Team
            </Link>
          )}
        </nav>
      </header>
      <main className="container-page py-8 sm:py-10">
        <Outlet />
      </main>
    </div>
  );
}
