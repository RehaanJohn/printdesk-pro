-- Team/Workspace Management Tables
create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  owner_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Team Members table
create table if not exists public.team_members (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member', -- 'owner', 'admin', 'member'
  joined_at timestamptz not null default now(),
  unique(team_id, user_id)
);

-- Invitations table
create table if not exists public.team_invitations (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  email text not null,
  role text not null default 'member', -- 'admin', 'member'
  invited_by uuid not null references auth.users(id) on delete cascade,
  token text not null unique,
  expires_at timestamptz not null,
  accepted_at timestamptz,
  accepted_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Enable RLS (Row Level Security)
alter table public.teams enable row level security;
alter table public.team_members enable row level security;
alter table public.team_invitations enable row level security;

-- Teams RLS Policies
create policy "Users can view their own teams" on public.teams
  for select using (
    owner_id = auth.uid() or 
    id in (select team_id from public.team_members where user_id = auth.uid())
  );

create policy "Users can create teams" on public.teams
  for insert with check (auth.uid() = owner_id);

create policy "Team owners can update their teams" on public.teams
  for update using (auth.uid() = owner_id);

-- Team Members RLS Policies
create policy "Team members can view team members" on public.team_members
  for select using (
    team_id in (select id from public.teams where owner_id = auth.uid()) or
    team_id in (select team_id from public.team_members where user_id = auth.uid())
  );

create policy "Team owners can manage members" on public.team_members
  for insert with check (
    team_id in (select id from public.teams where owner_id = auth.uid())
  );

-- Invitations RLS Policies
create policy "Users can view invitations sent to them" on public.team_invitations
  for select using (
    email = (select email from auth.users where id = auth.uid()) or
    invited_by = auth.uid() or
    team_id in (select id from public.teams where owner_id = auth.uid())
  );

create policy "Team owners can create invitations" on public.team_invitations
  for insert with check (
    team_id in (select id from public.teams where owner_id = auth.uid())
  );

create policy "Invited users can accept invitations" on public.team_invitations
  for update using (
    email = (select email from auth.users where id = auth.uid()) and
    accepted_at is null and
    expires_at > now()
  );
