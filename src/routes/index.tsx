import { createFileRoute, Link, redirect } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

// Signed-in people go straight to their chats; everyone else sees this welcome page.
export const Route = createFileRoute("/")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    if (data.session) throw redirect({ to: "/menu" });
  },
  head: () => ({
    meta: [
      { title: "Chat Organization — private chats with a 6-digit key" },
      {
        name: "description",
        content: "Sign in, start a chat, pick a 6-digit key and share it to let people in.",
      },
      { property: "og:title", content: "Chat Organization — private chats with a 6-digit key" },
      {
        property: "og:description",
        content: "Sign in, start a chat, pick a 6-digit key and share it to let people in.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Welcome,
});

function Welcome() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center px-5 py-12">
      <p className="font-mono text-sm tracking-[0.3em]">CHAT ORGANIZATION</p>
      <h1 className="mt-4 font-display text-5xl font-bold tracking-tight sm:text-6xl">
        Chats only your people can enter.
      </h1>
      <p className="mt-5 max-w-lg text-lg text-muted-foreground">
        Sign in, make a chat and choose its 6-digit key. Only people with an account and the key
        get in.
      </p>
      <div className="mt-8">
        <Button asChild size="lg">
          <Link to="/auth">Sign in</Link>
        </Button>
      </div>
    </main>
  );
}
