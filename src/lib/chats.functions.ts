import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  createChatFor,
  getChatFor,
  joinChatFor,
  listChatsFor,
  sendMessageFor,
} from "./chats.server";

const deviceToken = z.string().min(20).max(100);
const joinKey = z.string().regex(/^\d{6}$/);
const displayName = z.string().trim().min(1).max(30);

export const listMyChats = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ deviceToken }).parse(d))
  .handler(async ({ data }) => listChatsFor(data.deviceToken));

export const createChat = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({ deviceToken, joinKey, displayName, name: z.string().trim().min(1).max(40) })
      .parse(d),
  )
  .handler(async ({ data }) => createChatFor(data));

export const joinChat = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ deviceToken, joinKey, displayName }).parse(d))
  .handler(async ({ data }) => joinChatFor(data));

export const getChat = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ deviceToken, chatId: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => getChatFor(data.deviceToken, data.chatId));

export const sendMessage = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({ deviceToken, chatId: z.string().uuid(), body: z.string().trim().min(1).max(2000) })
      .parse(d),
  )
  .handler(async ({ data }) => sendMessageFor(data.deviceToken, data.chatId, data.body));
