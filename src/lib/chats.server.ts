import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { networkOf } from "./chat-rules";

export type ChatSummary = {
  id: string;
  name: string;
  joinKey: string;
  displayName: string;
  wifiLocked: boolean;
};
export type ChatMessage = {
  id: string;
  body: string;
  createdAt: string;
  author: string;
  mine: boolean;
};
export type ChatDetail =
  | { found: false; reason: "not_member" | "wrong_wifi" }
  | { found: true; chat: ChatSummary; memberCount: number; messages: ChatMessage[] };
export type ChatResult = { ok: true; chatId: string } | { ok: false; error: string };

const WRONG_WIFI = "This chat has WiFi security on. Connect to the WiFi it was made on to enter it.";

// WiFi security stores only a scrambled fingerprint of the network, never the address itself.
async function wifiHash(chatId: string, network: string): Promise<string> {
  const bytes = new TextEncoder().encode(`${chatId}:${network}`);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

// A chat with WiFi security opens only from the network it was made on.
async function wifiAllows(
  chat: { id: string; wifi_lock_hash: string | null },
  ip: string | null,
): Promise<boolean> {
  if (!chat.wifi_lock_hash) return true;
  const network = networkOf(ip);
  return network !== null && (await wifiHash(chat.id, network)) === chat.wifi_lock_hash;
}

// Every helper takes the verified account id of the caller and the address they connect from.
async function findMember(chatId: string, userId: string) {
  const { data, error } = await supabaseAdmin
    .from("chat_members")
    .select("id, display_name")
    .eq("chat_id", chatId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

export async function listChatsFor(userId: string): Promise<ChatSummary[]> {
  const { data: members, error } = await supabaseAdmin
    .from("chat_members")
    .select("chat_id, display_name, joined_at")
    .eq("user_id", userId)
    .order("joined_at", { ascending: true });
  if (error) throw new Error(error.message);
  if (members.length === 0) return [];
  const { data: chats, error: chatError } = await supabaseAdmin
    .from("chats")
    .select("id, name, join_key, wifi_lock_hash")
    .in(
      "id",
      members.map((m) => m.chat_id),
    );
  if (chatError) throw new Error(chatError.message);
  const byId = new Map(chats.map((c) => [c.id, c]));
  return members.flatMap((m) => {
    const chat = byId.get(m.chat_id);
    return chat
      ? [
          {
            id: chat.id,
            name: chat.name,
            joinKey: chat.join_key,
            displayName: m.display_name,
            wifiLocked: chat.wifi_lock_hash !== null,
          },
        ]
      : [];
  });
}

export async function createChatFor(input: {
  userId: string;
  name: string;
  joinKey: string;
  displayName: string;
  wifiLock: boolean;
  ip: string | null;
}): Promise<ChatResult> {
  const id = crypto.randomUUID();
  let wifiLockHash: string | null = null;
  if (input.wifiLock) {
    const network = networkOf(input.ip);
    if (!network) {
      return {
        ok: false,
        error: "Couldn't tell which WiFi you're on, so WiFi security can't be turned on right now.",
      };
    }
    wifiLockHash = await wifiHash(id, network);
  }
  const { data: chat, error } = await supabaseAdmin
    .from("chats")
    .insert({ id, name: input.name, join_key: input.joinKey, wifi_lock_hash: wifiLockHash })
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
    .insert({
      chat_id: chat.id,
      user_id: input.userId,
      device_hash: input.userId,
      display_name: input.displayName,
    });
  if (memberError) throw new Error(memberError.message);
  return { ok: true, chatId: chat.id };
}

export async function joinChatFor(input: {
  userId: string;
  joinKey: string;
  displayName: string;
  ip: string | null;
}): Promise<ChatResult> {
  const { data: chat, error } = await supabaseAdmin
    .from("chats")
    .select("id, wifi_lock_hash")
    .eq("join_key", input.joinKey)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!chat) return { ok: false, error: "No chat uses that key. Check the 6 digits and try again." };
  if (!(await wifiAllows(chat, input.ip))) return { ok: false, error: WRONG_WIFI };
  const { error: memberError } = await supabaseAdmin
    .from("chat_members")
    .upsert(
      {
        chat_id: chat.id,
        user_id: input.userId,
        device_hash: input.userId,
        display_name: input.displayName,
      },
      { onConflict: "chat_id,user_id" },
    );
  if (memberError) throw new Error(memberError.message);
  return { ok: true, chatId: chat.id };
}

export async function getChatFor(
  userId: string,
  chatId: string,
  ip: string | null,
): Promise<ChatDetail> {
  const me = await findMember(chatId, userId);
  if (!me) return { found: false, reason: "not_member" };
  const chatRes = await supabaseAdmin
    .from("chats")
    .select("id, name, join_key, wifi_lock_hash")
    .eq("id", chatId)
    .single();
  if (chatRes.error) throw new Error(chatRes.error.message);
  if (!(await wifiAllows(chatRes.data, ip))) return { found: false, reason: "wrong_wifi" };
  const [membersRes, messagesRes] = await Promise.all([
    supabaseAdmin.from("chat_members").select("id, display_name").eq("chat_id", chatId),
    supabaseAdmin
      .from("messages")
      .select("id, body, created_at, member_id")
      .eq("chat_id", chatId)
      .order("created_at", { ascending: false })
      .limit(200),
  ]);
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
      wifiLocked: chatRes.data.wifi_lock_hash !== null,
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
  userId: string,
  chatId: string,
  body: string,
  ip: string | null,
): Promise<{ ok: boolean }> {
  const me = await findMember(chatId, userId);
  if (!me) return { ok: false };
  const { data: chat, error: chatError } = await supabaseAdmin
    .from("chats")
    .select("id, wifi_lock_hash")
    .eq("id", chatId)
    .single();
  if (chatError) throw new Error(chatError.message);
  if (!(await wifiAllows(chat, ip))) return { ok: false };
  const { error } = await supabaseAdmin
    .from("messages")
    .insert({ chat_id: chatId, member_id: me.id, body });
  if (error) throw new Error(error.message);
  return { ok: true };
}
