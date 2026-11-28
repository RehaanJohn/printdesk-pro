-- No more Supabase logins: who you are comes from your Tailscale address (Batsy, via server.mjs).
-- The browser now talks to Supabase as `anon`, so the authenticated-only check has to let anon through.
create or replace function public.is_authorized_user() returns boolean as $$
begin
  return auth.role() in ('anon', 'authenticated');
end;
$$ language plpgsql security definer;
