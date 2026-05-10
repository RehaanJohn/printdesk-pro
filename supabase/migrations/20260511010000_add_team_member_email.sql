alter table public.team_members
add column if not exists user_email text not null default '';
