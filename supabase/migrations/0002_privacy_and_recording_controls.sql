-- NOEEUM Migration 0002: Allow users to edit their recording title/transcript or remove audio only.
-- Paste this into Supabase Dashboard > SQL Editor > New query, then click "Run".

create policy "Users can edit their own attempt title, transcript, or clear audio"
  on public.practice_attempts for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Only allow updating title, transcript, or clearing audio_path; scores/feedback remain server-only.
grant update (topic_title, transcript, audio_path)
  on public.practice_attempts to authenticated;
