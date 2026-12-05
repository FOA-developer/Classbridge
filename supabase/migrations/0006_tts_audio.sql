-- Private bucket for spoken audio (YarnGPT). Each sentence is generated once and replayed from here.
-- The app reads and writes it with the service role and hands out short-lived signed links.
insert into storage.buckets (id, name, public, file_size_limit)
values ('tts', 'tts', false, 10485760)
on conflict (id) do nothing;
