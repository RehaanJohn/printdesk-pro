-- Website software enquiries share the orders table and existing authorisation policies.
begin;

alter table public.orders
  add column if not exists customer_phone text,
  add column if not exists customer_email text,
  add column if not exists delivery_address text,
  add column if not exists order_mode text,
  add column if not exists quoted_price numeric not null default 0,
  add column if not exists enquiry_details jsonb;

comment on column public.orders.enquiry_details is
  'Structured website project questionnaire. A human-readable copy is also stored in notes for PrintDesk Pro.';

create index if not exists orders_website_enquiry_created_idx
  on public.orders (created_at desc)
  where order_mode = 'enquiry';

commit;

notify pgrst, 'reload schema';
