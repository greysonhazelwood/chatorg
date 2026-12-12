ALTER TABLE public.chat_members ADD COLUMN user_id uuid;
CREATE UNIQUE INDEX chat_members_chat_id_user_id_idx ON public.chat_members (chat_id, user_id);
CREATE INDEX chat_members_user_id_idx ON public.chat_members (user_id);
COMMENT ON COLUMN public.chat_members.device_hash IS 'DEPRECATED: replaced by user_id; new rows store the user id as text here';