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

// WiFi security: the network a request comes from. Devices on one WiFi share a whole
// IPv4 address, or the first half (/64) of an IPv6 address. Null when it can't be told.
export function networkOf(ip: string | null | undefined): string | null {
  let value = (ip ?? "").trim().toLowerCase().split("%")[0] ?? "";
  const mapped = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/.exec(value);
  if (mapped?.[1]) value = mapped[1];
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(value)) {
    return value.split(".").every((part) => Number(part) <= 255) ? value : null;
  }
  if (!/^[0-9a-f:]+$/.test(value) || !value.includes(":")) return null;
  const halves = value.split("::");
  if (halves.length > 2) return null;
  const head = halves[0] ? halves[0].split(":") : [];
  const tail = halves[1] ? halves[1].split(":") : [];
  const missing = 8 - head.length - tail.length;
  if (halves.length === 1 ? missing !== 0 : missing < 1) return null;
  const groups = [...head, ...Array.from({ length: missing }, () => "0"), ...tail];
  if (groups.some((group) => group.length === 0 || group.length > 4)) return null;
  return groups
    .slice(0, 4)
    .map((group) => parseInt(group, 16).toString(16))
    .join(":");
}
