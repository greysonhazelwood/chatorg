import { useState } from "react";
import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";

import { Button } from "@/components/ui/button";
import { lovable } from "@/integrations/lovable/index";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    if (data.session) throw redirect({ to: "/menu" });
  },
  head: () => ({
    meta: [
      { title: "Sign in — Chat Organization" },
      { name: "description", content: "Sign in to open your chats." },
      { property: "og:title", content: "Sign in — Chat Organization" },
      { property: "og:description", content: "Sign in to open your chats." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SignIn,
});

function GoogleLogo() {
  return (
    <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="size-[18px]">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );
}

function MicrosoftLogo() {
  return (
    <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 21 21" className="size-[21px]">
      <path fill="#F25022" d="M0 0h10v10H0z" />
      <path fill="#7FBA00" d="M11 0h10v10H11z" />
      <path fill="#00A4EF" d="M0 11h10v10H0z" />
      <path fill="#FFB900" d="M11 11h10v10H11z" />
    </svg>
  );
}

function SignIn() {
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const signIn = async (provider: "google" | "microsoft" | "lovable") => {
    setError("");
    setBusy(true);
    const result = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      setBusy(false);
      setError("Sign-in didn't complete. Please try again.");
      return;
    }
    if (result.redirected) return;
    await navigate({ to: "/menu", replace: true });
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-5 py-12">
      <p className="font-mono text-sm tracking-[0.3em]">CHAT ORGANIZATION</p>
      <h1 className="mt-3 font-display text-4xl font-bold tracking-tight">Sign in</h1>
      <p className="mt-3 text-muted-foreground">
        Your chats are saved to your account, so only you and the people you let in can open them.
      </p>
      <div className="mt-8 space-y-3">
        {/* Google's dark theme, per its branding rules. */}
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          onClick={() => void signIn("google")}
          className="h-10 w-full gap-2.5 border-[#8E918F] bg-[#131314] px-3 text-sm font-medium text-[#E3E3E3] hover:bg-[#131314] hover:text-[#E3E3E3]"
        >
          <GoogleLogo />
          Continue with Google
        </Button>
        {/* Microsoft's dark theme, per its branding rules. */}
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          onClick={() => void signIn("microsoft")}
          className="h-[41px] w-full gap-3 border-[#2F2F2F] bg-[#2F2F2F] px-3 text-[15px] font-semibold text-white hover:bg-[#2F2F2F] hover:text-white"
        >
          <MicrosoftLogo />
          Sign in with Microsoft
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          onClick={() => void signIn("lovable")}
          className="h-10 w-full gap-2.5 px-3 text-sm font-medium"
        >
          <LovableMark className="size-[18px]" />
          Continue with Lovable
        </Button>
      </div>
      {error && (
        <p role="alert" className="mt-4 border-l-2 border-foreground pl-3 text-sm">
          {error}
        </p>
      )}
      <p className="mt-8 text-sm text-muted-foreground">
        <Link to="/" className="underline underline-offset-4">
          Back
        </Link>
      </p>
    </main>
  );
}
