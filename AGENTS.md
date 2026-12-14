<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Chat tables have RLS on and no policies; all reads and writes go through server functions in `src/lib/chats.functions.ts` that use `requireSupabaseAuth`, then check chat membership for `context.userId` before using `supabaseAdmin`. Why: entering a chat by key needs a lookup the person has no row-level right to, and the browser must never query chat data directly.
- Membership is keyed by `chat_members.user_id`; `device_hash` is deprecated and only filled with the user id. Why: chats belong to accounts, not devices.
- Signed-in screens live under `src/routes/_authenticated/` (client-only gate); `/` and `/auth` are client-only public routes that redirect signed-in people to `/menu`. Why: the session lives in the browser and exactly one file may claim `/`.
- Chat screens refresh by polling, not Realtime subscriptions. Why: no policy lets the browser read messages.
- WiFi security is enforced in `src/lib/chats.server.ts` on every read, send and join, by comparing a hash of the caller's network (from `requestIp()` via `networkOf`) with `chats.wifi_lock_hash`; raw addresses are never stored and the browser never supplies the network. Why: a client-sent value could be faked.
- Pure chat rules (key format, which chat opens first) live in `src/lib/chat-rules.ts` with tests in `src/test/chat-rules.test.ts`.
- All color tokens in `src/styles.css` keep zero chroma; the Google, Microsoft and Lovable sign-in buttons are the only exception. Why: the owner wants a black and white app, and provider branding rules fix those marks.
