create table public.clients (
  id uuid not null default gen_random_uuid(),
  created_at timestamp with time zone not null default now(),
  name text not null,
  email text,
  address text,
  gstin text,
  
  constraint clients_pkey primary key (id),
  constraint clients_name_key unique (name)
);

-- RLS Policies
alter table public.clients enable row level security;

create policy "Enable read access for authenticated users"
on public.clients for select
to authenticated
using (true);

create policy "Enable insert access for authenticated users"
on public.clients for insert
to authenticated
with check (true);

create policy "Enable update access for authenticated users"
on public.clients for update
to authenticated
using (true);
