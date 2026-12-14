import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { REGEXP_ONLY_DIGITS } from "input-otp";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Label } from "@/components/ui/label";
import { chatToOpenFirst, isValidJoinKey, KEY_LENGTH } from "@/lib/chat-rules";
import { createChat, joinChat, listMyChats } from "@/lib/chats.functions";
import { supabase } from "@/integrations/supabase/client";
import { isAppOpenHandled, markAppOpenHandled } from "@/lib/app-open";

export const Route = createFileRoute("/_authenticated/menu")({
  head: () => ({
    meta: [
      { title: "Main menu — Chat Organization" },
      { name: "description", content: "Your chats, and where you make or enter one." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Main menu — Chat Organization" },
      { property: "og:description", content: "Your chats, and where you make or enter one." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: MainMenu,
});

function KeyField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <InputOTP
        maxLength={KEY_LENGTH}
        pattern={REGEXP_ONLY_DIGITS}
        inputMode="numeric"
        aria-label={label}
        value={value}
        onChange={onChange}
      >
        <InputOTPGroup>
          {Array.from({ length: KEY_LENGTH }, (_, i) => (
            <InputOTPSlot key={i} index={i} className="size-11 font-mono text-lg" />
          ))}
        </InputOTPGroup>
      </InputOTP>
    </div>
  );
}

function MainMenu() {
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const list = useServerFn(listMyChats);
  const create = useServerFn(createChat);
  const join = useServerFn(joinChat);

  const chatsQuery = useQuery({
    queryKey: ["chats"],
    queryFn: () => list(),
  });
  const chats = chatsQuery.data;

  // On app open, a person in exactly one chat lands in it.
  const [ready, setReady] = useState(isAppOpenHandled());
  useEffect(() => {
    if (!chats || isAppOpenHandled()) return;
    markAppOpenHandled();
    const only = chatToOpenFirst(chats);
    if (only) {
      void navigate({ to: "/chat/$chatId", params: { chatId: only.id }, replace: true });
    } else {
      setReady(true);
    }
  }, [chats, navigate]);

  const metaName: unknown = user.user_metadata["full_name"] ?? user.user_metadata["name"];
  const [yourName, setYourName] = useState(
    (typeof metaName === "string" && metaName ? metaName : (user.email?.split("@")[0] ?? "")).slice(
      0,
      30,
    ),
  );
  const [chatName, setChatName] = useState("");
  const [newKey, setNewKey] = useState("");
  const [joinKey, setJoinKey] = useState("");
  const [createError, setCreateError] = useState("");
  const [joinError, setJoinError] = useState("");
  const [askWifi, setAskWifi] = useState(false);

  const onDone = async (result: { ok: true; chatId: string } | { ok: false; error: string }) => {
    if (!result.ok) return result.error;
    await queryClient.invalidateQueries({ queryKey: ["chats"] });
    await navigate({ to: "/chat/$chatId", params: { chatId: result.chatId } });
    return "";
  };

  const createMutation = useMutation({
    mutationFn: (wifiLock: boolean) =>
      create({ data: { name: chatName, joinKey: newKey, displayName: yourName, wifiLock } }),
    onSuccess: async (r) => setCreateError(await onDone(r)),
    onError: () => setCreateError("Something went wrong. Please try again."),
  });
  const joinMutation = useMutation({
    mutationFn: () => join({ data: { joinKey, displayName: yourName } }),
    onSuccess: async (r) => setJoinError(await onDone(r)),
    onError: () => setJoinError("Something went wrong. Please try again."),
  });

  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  };

  const nameOk = yourName.trim().length > 0;
  const submitCreate = (e: FormEvent) => {
    e.preventDefault();
    if (!nameOk) return setCreateError("Enter your name at the top first.");
    if (!chatName.trim()) return setCreateError("Give the chat a name.");
    if (!isValidJoinKey(newKey)) return setCreateError("The key must be exactly 6 digits.");
    setCreateError("");
    // Every new chat asks about WiFi security before it is made.
    setAskWifi(true);
  };
  const submitJoin = (e: FormEvent) => {
    e.preventDefault();
    if (!nameOk) return setJoinError("Enter your name at the top first.");
    if (!isValidJoinKey(joinKey)) return setJoinError("The key must be exactly 6 digits.");
    setJoinError("");
    joinMutation.mutate();
  };

  if (!ready || !chats) {
    return (
      <main className="flex min-h-screen items-center justify-center text-muted-foreground">
        {chatsQuery.isError ? "Couldn't load your chats. Refresh to try again." : "Opening Chat Organization…"}
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-screen max-w-2xl px-5 py-12">
      <header className="mb-10">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
          <p className="truncate font-mono text-sm tracking-[0.3em]">CHAT ORGANIZATION</p>
          <Button variant="outline" size="sm" className="shrink-0" onClick={() => void signOut()}>
            Sign out
          </Button>
        </div>
        <p className="mt-2 truncate text-sm text-muted-foreground">Signed in as {user.email}</p>
        <h1 className="mt-3 font-display text-4xl font-bold tracking-tight sm:text-5xl">
          Main menu
        </h1>
        <p className="mt-3 text-muted-foreground">
          Start a chat with your own 6-digit key, or enter one someone shared with you.
        </p>
      </header>

      <section className="mb-8 rounded-xl border bg-card p-5">
        <Label htmlFor="your-name">Your name</Label>
        <Input
          id="your-name"
          className="mt-2"
          maxLength={30}
          placeholder="How others will see you"
          value={yourName}
          onChange={(e) => setYourName(e.target.value)}
        />
      </section>

      <section className="mb-8">
        <h2 className="mb-3 font-display text-xl font-semibold">Your chats</h2>
        {chats.length === 0 ? (
          <p className="rounded-xl border border-dashed p-5 text-sm text-muted-foreground">
            You're not in any chats yet.
          </p>
        ) : (
          <ul className="space-y-3">
            {chats.map((chat) => (
              <li
                key={chat.id}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 rounded-xl border bg-card p-4"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold">{chat.name}</p>
                  <p className="font-mono text-sm text-muted-foreground">
                    Key {chat.joinKey}
                    {chat.wifiLocked && " · WiFi security on"}
                  </p>
                </div>
                <Button asChild className="shrink-0">
                  <Link to="/chat/$chatId" params={{ chatId: chat.id }}>
                    Enter chat
                  </Link>
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid gap-5 sm:grid-cols-2">
        <form onSubmit={submitCreate} className="space-y-4 rounded-xl border bg-card p-5">
          <h2 className="font-display text-xl font-semibold">Make a chat</h2>
          <div className="space-y-2">
            <Label htmlFor="chat-name">Chat name</Label>
            <Input
              id="chat-name"
              maxLength={40}
              placeholder="Family, Team, Friends…"
              value={chatName}
              onChange={(e) => setChatName(e.target.value)}
            />
          </div>
          <KeyField label="Make a 6-digit key" value={newKey} onChange={setNewKey} />
          {createError && (
            <p role="alert" className="border-l-2 border-foreground pl-3 text-sm">
              {createError}
            </p>
          )}
          <Button type="submit" className="w-full" disabled={createMutation.isPending}>
            Create chat
          </Button>
        </form>

        <form onSubmit={submitJoin} className="space-y-4 rounded-xl border bg-card p-5">
          <h2 className="font-display text-xl font-semibold">Enter a chat</h2>
          <p className="text-sm text-muted-foreground">Type the key you were given.</p>
          <KeyField label="Chat key" value={joinKey} onChange={setJoinKey} />
          {joinError && (
            <p role="alert" className="border-l-2 border-foreground pl-3 text-sm">
              {joinError}
            </p>
          )}
          <Button
            type="submit"
            variant="secondary"
            className="w-full"
            disabled={joinMutation.isPending}
          >
            Enter with key
          </Button>
        </form>
      </div>

      <AlertDialog open={askWifi} onOpenChange={setAskWifi}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Turn on WiFi security?</AlertDialogTitle>
            <AlertDialogDescription>
              With WiFi security on, this chat only opens for people connected to the WiFi you're on
              right now. Everyone else is kept out, even with the key — and so are you when you're on
              another network.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => createMutation.mutate(false)}>
              No, leave it off
            </AlertDialogCancel>
            <AlertDialogAction onClick={() => createMutation.mutate(true)}>
              Yes, turn it on
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  );
}
