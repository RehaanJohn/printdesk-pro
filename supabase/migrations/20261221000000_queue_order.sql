-- The Pending column's order (PrintDesk's "Suggested order" and drag to reorder), and the website's
-- "deliver no earlier than" date (also added by dreamforge/supabase_checkout_migration.sql).
alter table public.orders
  add column if not exists queue_position numeric,
  add column if not exists due_date date,
  add column if not exists earliest_date date;
