import { useEffect, useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getChat, sendMessage } from "@/lib/chats.functions";
import { markAppOpenHandled } from "@/lib/app-open";

export const Route = createFileRoute("/_authenticated/chat/$chatId")({
  head: () => ({
    meta: [
      { title: "Chat — Chat Organization" },
      { name: "description", content: "A private Chat Organization conversation." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Chat — Chat Organization" },
      { property: "og:description", content: "A private Chat Organization conversation." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ChatPage,
});

function MainMenuButton() {
  return (
    <Button asChild variant="outline" className="shrink-0">
      <Link to="/menu">Main menu</Link>
    </Button>
  );
}

function ChatPage() {
  const { chatId } = Route.useParams();
  const queryClient = useQueryClient();
  const load = useServerFn(getChat);
  const send = useServerFn(sendMessage);
  const [draft, setDraft] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  // Being in a chat means the app has already opened; the main menu must stay reachable.
  useEffect(() => markAppOpenHandled(), []);

  const chatQuery = useQuery({
    queryKey: ["chat", chatId],
    queryFn: () => load({ data: { chatId } }),
    refetchInterval: 2500,
    retry: false,
  });
  const data = chatQuery.data;
  const messageCount = data?.found ? data.messages.length : 0;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [messageCount]);

  const sendMutation = useMutation({
    mutationFn: (body: string) => send({ data: { chatId, body } }),
    onSuccess: () => {
      setDraft("");
      return queryClient.invalidateQueries({ queryKey: ["chat", chatId] });
    },
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const body = draft.trim();
    if (!body || sendMutation.isPending) return;
    sendMutation.mutate(body);
  };

  if (data && !data.found && data.reason === "wrong_wifi") {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-5 text-center">
        <h1 className="font-display text-2xl font-semibold">WiFi security is on</h1>
        <p className="max-w-sm text-muted-foreground">
          This chat only opens on the WiFi it was made on. Connect to that WiFi and it will open.
        </p>
        <MainMenuButton />
      </main>
    );
  }

  if (chatQuery.isError || (data && !data.found)) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-5 text-center">
        <h1 className="font-display text-2xl font-semibold">You're not in this chat</h1>
        <p className="text-muted-foreground">Enter it from the main menu with its 6-digit key.</p>
        <MainMenuButton />
      </main>
    );
  }

  if (!data?.found) {
    return (
      <main className="flex min-h-screen items-center justify-center text-muted-foreground">
        Opening chat…
      </main>
    );
  }

  return (
    <main className="mx-auto flex h-dvh max-w-2xl flex-col px-5">
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-b py-4">
        <div className="min-w-0">
          <h1 className="truncate font-display text-2xl font-bold">{data.chat.name}</h1>
          <p className="font-mono text-sm text-muted-foreground">
            Key <span className="text-foreground">{data.chat.joinKey}</span> · {data.memberCount}{" "}
            {data.memberCount === 1 ? "person" : "people"}
            {data.chat.wifiLocked && " · WiFi security on"}
          </p>
        </div>
        <MainMenuButton />
      </header>

      <div className="flex-1 space-y-3 overflow-y-auto py-5" aria-label="Messages">
        {data.messages.length === 0 && (
          <p className="pt-10 text-center text-sm text-muted-foreground">
            No messages yet. Share the key {data.chat.joinKey} to let people in.
          </p>
        )}
        {data.messages.map((m) => (
          <div key={m.id} className={m.mine ? "flex justify-end" : "flex justify-start"}>
            <div
              className={
                m.mine
                  ? "max-w-[80%] rounded-2xl rounded-br-sm bg-primary px-4 py-2 text-primary-foreground"
                  : "max-w-[80%] rounded-2xl rounded-bl-sm bg-secondary px-4 py-2 text-secondary-foreground"
              }
            >
              {!m.mine && <p className="text-xs font-semibold opacity-70">{m.author}</p>}
              <p className="break-words whitespace-pre-wrap">{m.body}</p>
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={submit} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 border-t py-4">
        <Input
          aria-label="Message"
          placeholder="Write a message"
          maxLength={2000}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <Button type="submit" disabled={sendMutation.isPending}>
          Send
        </Button>
      </form>
    </main>
  );
}
