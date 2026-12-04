-- Run in Supabase > SQL Editor once.
-- Demo records only: protect the site before using real names/contact details.
create table if not exists public.parcels (
  id uuid primary key default gen_random_uuid(),
  tracking_number text not null unique,
  price numeric(10,2) not null check (price >= 0),
  status text not null default 'Registered' check (status in ('Registered','Processing','Received')),
  created_at timestamptz not null default now(),
  received_at timestamptz,
  notification text
);
alter table public.parcels enable row level security;
-- No public anon policies. Website server uses SERVICE_ROLE_KEY privately.
