import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  createChatFor,
  getChatFor,
  joinChatFor,
  listChatsFor,
  sendMessageFor,
} from "./chats.server";
import { requestIp } from "./request-ip.server";

const joinKey = z.string().regex(/^\d{6}$/);
const displayName = z.string().trim().min(1).max(30);

export const listMyChats = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => listChatsFor(context.userId));

export const createChat = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        joinKey,
        displayName,
        name: z.string().trim().min(1).max(40),
        wifiLock: z.boolean(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => 
    createChatFor({ ...data, userId: context.userId, ip: requestIp() }),
  );

export const joinChat = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ joinKey, displayName }).parse(d))
  .handler(async ({ data, context }) => 
    joinChatFor({ ...data, userId: context.userId, ip: requestIp() }),
  );

export const getChat = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ chatId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => getChatFor(context.userId, data.chatId, requestIp()));

export const sendMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ chatId: z.string().uuid(), body: z.string().trim().min(1).max(2000) }).parse(d),
  )
  .handler(async ({ data, context }) => 
    sendMessageFor(context.userId, data.chatId, data.body, requestIp()),
  );
