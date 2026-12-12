// "Open the app" happens once per page load: after that, the main menu stays reachable.
let appOpenHandled = false;
export function isAppOpenHandled(): boolean {
  return appOpenHandled;
}
export function markAppOpenHandled(): void {
  appOpenHandled = true;
}
