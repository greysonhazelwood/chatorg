ALTER TABLE public.chats ADD COLUMN device_lock boolean NOT NULL DEFAULT false;
ALTER TABLE public.chat_members ADD COLUMN device_lock_hash text;
COMMENT ON COLUMN public.chats.device_lock IS 'WiFi security: when true, each member can only open the chat from the device they made or entered it on.';
COMMENT ON COLUMN public.chat_members.device_lock_hash IS 'SHA-256 of "<chat id>:<device code>" for the device this member set the chat up on; only used when chats.device_lock is true.';
COMMENT ON COLUMN public.chats.wifi_lock_hash IS 'DEPRECATED: replaced by device_lock and chat_members.device_lock_hash';