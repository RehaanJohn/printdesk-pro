
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null,
  item_description text not null,
  type text not null default 'general',
  due_date date,
  notes text,
  filament_grams numeric not null default 0,
  print_hours numeric not null default 0,
  status text not null default 'pending',
  final_price numeric not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.pricing_rates (
  id uuid primary key default gen_random_uuid(),
  filament_cost_per_gram numeric not null default 2.5,
  machine_rate_per_hour numeric not null default 30,
  electricity_rate_per_hour numeric not null default 8,
  maintenance_pct numeric not null default 5,
  risk_pct numeric not null default 5,
  labour_pct numeric not null default 10,
  design_pct numeric not null default 5,
  packaging_flat numeric not null default 50,
  profit_margin_pct numeric not null default 30,
  updated_at timestamptz not null default now()
);

insert into public.pricing_rates default values;

alter table public.orders enable row level security;
alter table public.pricing_rates enable row level security;

-- Pre-auth permissive policies (will be replaced when auth is added)
create policy "public read orders" on public.orders for select using (true);
create policy "public write orders" on public.orders for insert with check (true);
create policy "public update orders" on public.orders for update using (true);
create policy "public delete orders" on public.orders for delete using (true);

create policy "public read rates" on public.pricing_rates for select using (true);
create policy "public update rates" on public.pricing_rates for update using (true);
create policy "public insert rates" on public.pricing_rates for insert with check (true);

alter publication supabase_realtime add table public.orders;
alter table public.orders replica identity full;

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;

create trigger orders_touch before update on public.orders
for each row execute function public.touch_updated_at();
create trigger rates_touch before update on public.pricing_rates
for each row execute function public.touch_updated_at();
