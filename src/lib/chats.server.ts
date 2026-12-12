import { supabaseAdmin } from "@/integrations/supabase/client.server";

export type ChatSummary = { id: string; name: string; joinKey: string; displayName: string };
export type ChatMessage = {
  id: string;
  body: string;
  createdAt: string;
  author: string;
  mine: boolean;
};
export type ChatDetail =
  | { found: false }
  | { found: true; chat: ChatSummary; memberCount: number; messages: ChatMessage[] };
export type ChatResult = { ok: true; chatId: string } | { ok: false; error: string };

// The device token is the person's credential; only its hash is stored.
async function hashToken(token: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function findMember(chatId: string, deviceHash: string) {
  const { data, error } = await supabaseAdmin
    .from("chat_members")
    .select("id, display_name")
    .eq("chat_id", chatId)
    .eq("device_hash", deviceHash)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

export async function listChatsFor(deviceToken: string): Promise<ChatSummary[]> {
  const deviceHash = await hashToken(deviceToken);
  const { data: members, error } = await supabaseAdmin
    .from("chat_members")
    .select("chat_id, display_name, joined_at")
    .eq("device_hash", deviceHash)
    .order("joined_at", { ascending: true });
  if (error) throw new Error(error.message);
  if (members.length === 0) return [];
  const { data: chats, error: chatError } = await supabaseAdmin
    .from("chats")
    .select("id, name, join_key")
    .in(
      "id",
      members.map((m) => m.chat_id),
    );
  if (chatError) throw new Error(chatError.message);
  const byId = new Map(chats.map((c) => [c.id, c]));
  return members.flatMap((m) => {
    const chat = byId.get(m.chat_id);
    return chat
      ? [{ id: chat.id, name: chat.name, joinKey: chat.join_key, displayName: m.display_name }]
      : [];
  });
}

export async function createChatFor(input: {
  deviceToken: string;
  name: string;
  joinKey: string;
  displayName: string;
}): Promise<ChatResult> {
  const deviceHash = await hashToken(input.deviceToken);
  const { data: chat, error } = await supabaseAdmin
    .from("chats")
    .insert({ name: input.name, join_key: input.joinKey })
    .select("id")
    .single();
  if (error) {
    if (error.code === "23505") {
      return { ok: false, error: "That key is already used by another chat. Pick a different one." };
    }
    throw new Error(error.message);
  }
  const { error: memberError } = await supabaseAdmin
    .from("chat_members")
    .insert({ chat_id: chat.id, device_hash: deviceHash, display_name: input.displayName });
  if (memberError) throw new Error(memberError.message);
  return { ok: true, chatId: chat.id };
}

export async function joinChatFor(input: {
  deviceToken: string;
  joinKey: string;
  displayName: string;
}): Promise<ChatResult> {
  const deviceHash = await hashToken(input.deviceToken);
  const { data: chat, error } = await supabaseAdmin
    .from("chats")
    .select("id")
    .eq("join_key", input.joinKey)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!chat) return { ok: false, error: "No chat uses that key. Check the 6 digits and try again." };
  const { error: memberError } = await supabaseAdmin
    .from("chat_members")
    .upsert(
      { chat_id: chat.id, device_hash: deviceHash, display_name: input.displayName },
      { onConflict: "chat_id,device_hash" },
    );
  if (memberError) throw new Error(memberError.message);
  return { ok: true, chatId: chat.id };
}

export async function getChatFor(deviceToken: string, chatId: string): Promise<ChatDetail> {
  const deviceHash = await hashToken(deviceToken);
  const me = await findMember(chatId, deviceHash);
  if (!me) return { found: false };
  const [chatRes, membersRes, messagesRes] = await Promise.all([
    supabaseAdmin.from("chats").select("id, name, join_key").eq("id", chatId).single(),
    supabaseAdmin.from("chat_members").select("id, display_name").eq("chat_id", chatId),
    supabaseAdmin
      .from("messages")
      .select("id, body, created_at, member_id")
      .eq("chat_id", chatId)
      .order("created_at", { ascending: false })
      .limit(200),
  ]);
  if (chatRes.error) throw new Error(chatRes.error.message);
  if (membersRes.error) throw new Error(membersRes.error.message);
  if (messagesRes.error) throw new Error(messagesRes.error.message);
  const names = new Map(membersRes.data.map((m) => [m.id, m.display_name]));
  return {
    found: true,
    chat: {
      id: chatRes.data.id,
      name: chatRes.data.name,
      joinKey: chatRes.data.join_key,
      displayName: me.display_name,
    },
    memberCount: membersRes.data.length,
    messages: messagesRes.data.reverse().map((m) => ({
      id: m.id,
      body: m.body,
      createdAt: m.created_at,
      author: names.get(m.member_id) ?? "Someone",
      mine: m.member_id === me.id,
    })),
  };
}

export async function sendMessageFor(
  deviceToken: string,
  chatId: string,
  body: string,
): Promise<{ ok: boolean }> {
  const deviceHash = await hashToken(deviceToken);
  const me = await findMember(chatId, deviceHash);
  if (!me) return { ok: false };
  const { error } = await supabaseAdmin
    .from("messages")
    .insert({ chat_id: chatId, member_id: me.id, body });
  if (error) throw new Error(error.message);
  return { ok: true };
}
