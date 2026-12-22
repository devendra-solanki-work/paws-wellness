import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";

import { Field } from "@/components/site/Field";
import { Logo } from "@/components/site/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { SITE_NAME } from "@/lib/site";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: `Choose a new password | ${SITE_NAME}` },
      { name: "description", content: "Choose a new password for your staff account." },
      { property: "og:title", content: `Choose a new password | ${SITE_NAME}` },
      { property: "og:description", content: "Choose a new password for your staff account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const [ready, setReady] = useState<"checking" | "ok" | "invalid">("checking");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const isRecovery = window.location.hash.includes("type=recovery");
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setReady("ok");
    });
    void supabase.auth.getSession().then(({ data }) => {
      setReady((r) => (r === "ok" || (data.session && isRecovery) ? "ok" : "invalid"));
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError("Your password needs at least 8 characters.");
      return;
    }
    setBusy(true);
    const { error: err } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (err) setError(err.message);
    else void navigate({ to: "/admin" });
  }

  return (
    <div className="grid min-h-screen place-items-center bg-sand/60 px-5 py-10">
      <div className="w-full max-w-md">
        <Link to="/" className="mb-8 flex justify-center">
          <Logo />
        </Link>
        <div className="rounded-3xl border border-border bg-card p-6 shadow-soft sm:p-9">
          <h1 className="text-3xl font-medium">Choose a new password</h1>
          {ready === "checking" && <p className="mt-4 text-sm text-muted-foreground">Checking your link…</p>}
          {ready === "invalid" && (
            <div className="mt-4 space-y-4 text-sm text-muted-foreground">
              <p>This reset link is no longer valid. Please request a new one.</p>
              <Button asChild className="h-11 w-full rounded-full">
                <Link to="/auth">Back to sign in</Link>
              </Button>
            </div>
          )}
          {ready === "ok" && (
            <form onSubmit={onSubmit} noValidate className="mt-6 space-y-4">
              <Field id="new-password" label="New password">
                <Input
                  id="new-password"
                  type="password"
                  autoComplete="new-password"
                  maxLength={72}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-11"
                />
              </Field>
              {error && (
                <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
                  {error}
                </p>
              )}
              <Button type="submit" disabled={busy} className="h-11 w-full rounded-full">
                {busy ? "Saving…" : "Save password"}
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
