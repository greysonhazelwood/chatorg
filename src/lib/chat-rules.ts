// Pure chat rules shared by the browser and the server.
export const KEY_LENGTH = 6;

export function isValidJoinKey(key: string): boolean {
  return /^\d{6}$/.test(key);
}

// When the app opens and the person is in exactly one chat, that chat is shown first.
export function chatToOpenFirst<T extends { id: string }>(chats: readonly T[]): T | null {
  if (chats.length !== 1) return null;
  return chats[0] ?? null;
}
