import { useEffect, useState } from "react";

const TOKEN_KEY = "keychat-device";
const NAME_KEY = "keychat-name";

// The device token identifies this person without an account; read it only in the browser.
export function useDeviceToken(): string | null {
  const [token, setToken] = useState<string | null>(null);
  useEffect(() => {
    let value = window.localStorage.getItem(TOKEN_KEY);
    if (!value) {
      value = `${crypto.randomUUID()}-${crypto.randomUUID()}`;
      window.localStorage.setItem(TOKEN_KEY, value);
    }
    setToken(value);
  }, []);
  return token;
}

export function readLastName(): string {
  return window.localStorage.getItem(NAME_KEY) ?? "";
}

export function saveLastName(name: string): void {
  window.localStorage.setItem(NAME_KEY, name);
}

// "Open the app" happens once per page load: after that, the main menu stays reachable.
let appOpenHandled = false;
export function isAppOpenHandled(): boolean {
  return appOpenHandled;
}
export function markAppOpenHandled(): void {
  appOpenHandled = true;
}
