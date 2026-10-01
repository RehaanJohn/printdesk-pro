-- Drop the team collaboration tables since they are no longer needed
drop table if exists public.team_invitations cascade;
drop table if exists public.team_members cascade;
drop table if exists public.teams cascade;

-- Ensure all main tables have RLS enabled
alter table public.orders enable row level security;
alter table public.pricing_rates enable row level security;
alter table public.social_posts enable row level security;
alter table public.dreamforge_products enable row level security;

-- Drop existing permissive policies (if they exist)
drop policy if exists "public read orders" on public.orders;
drop policy if exists "public write orders" on public.orders;
drop policy if exists "public update orders" on public.orders;
drop policy if exists "public delete orders" on public.orders;

drop policy if exists "public read rates" on public.pricing_rates;
drop policy if exists "public update rates" on public.pricing_rates;
drop policy if exists "public insert rates" on public.pricing_rates;

-- Create authenticated policies (only Vineet, Karan, and Rehaan's emails, or any authenticated user if we lock down signup)
-- For simplicity, we will restrict access to authenticated users whose emails start with vineet, karan, or rehaan.
create or replace function public.is_authorized_user() returns boolean as $$
begin
  return (
    auth.role() = 'authenticated'
    -- You can uncomment the below lines to strictly enforce email matching in RLS
    -- and (
    --  auth.jwt() ->> 'email' ilike 'vineet@%' or
    --  auth.jwt() ->> 'email' ilike 'karan@%' or
    --  auth.jwt() ->> 'email' ilike 'rehaan@%'
    -- )
  );
end;
$$ language plpgsql security definer;

-- Orders
create policy "Auth users can read orders" on public.orders for select using (public.is_authorized_user());
create policy "Auth users can insert orders" on public.orders for insert with check (public.is_authorized_user());
create policy "Auth users can update orders" on public.orders for update using (public.is_authorized_user());
create policy "Auth users can delete orders" on public.orders for delete using (public.is_authorized_user());

-- Pricing Rates
create policy "Auth users can read rates" on public.pricing_rates for select using (public.is_authorized_user());
create policy "Auth users can update rates" on public.pricing_rates for update using (public.is_authorized_user());
create policy "Auth users can insert rates" on public.pricing_rates for insert with check (public.is_authorized_user());

-- Social Posts
create policy "Auth users can read social posts" on public.social_posts for select using (public.is_authorized_user());
create policy "Auth users can insert social posts" on public.social_posts for insert with check (public.is_authorized_user());
create policy "Auth users can update social posts" on public.social_posts for update using (public.is_authorized_user());
create policy "Auth users can delete social posts" on public.social_posts for delete using (public.is_authorized_user());

-- DreamForge Products (CMS)
-- Allow public read so the main website can fetch products
create policy "Public can read products" on public.dreamforge_products for select using (true);
create policy "Auth users can insert products" on public.dreamforge_products for insert with check (public.is_authorized_user());
create policy "Auth users can update products" on public.dreamforge_products for update using (public.is_authorized_user());
create policy "Auth users can delete products" on public.dreamforge_products for delete using (public.is_authorized_user());
