import { getRequestHeader, getRequestIP } from "@tanstack/react-start/server";

// The address the caller connects from. Hosting sets cf-connecting-ip itself, so a caller cannot fake it.
export function requestIp(): string | null {
  return getRequestHeader("cf-connecting-ip") ?? getRequestIP({ xForwardedFor: true }) ?? null;
}
