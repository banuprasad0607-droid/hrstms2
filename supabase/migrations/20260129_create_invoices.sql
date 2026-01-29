create type invoice_status as enum ('Draft', 'Sent', 'Paid', 'Overdue', 'Cancelled');

create table public.invoices (
    id uuid not null default gen_random_uuid(),
    created_at timestamp with time zone not null default now(),
    updated_at timestamp with time zone not null default now(),
    
    invoice_number text not null,
    client_name text not null,
    client_email text,
    client_address text,
    
    issue_date date not null,
    due_date date not null,
    
    items jsonb not null default '[]'::jsonb,
    -- items structure: [{ description: string, quantity: number, unit_price: number, total: number }]
    
    subtotal numeric not null default 0,
    tax_rate numeric not null default 0,
    tax_amount numeric not null default 0,
    total_amount numeric not null default 0,
    
    status invoice_status not null default 'Draft',
    notes text,
    
    created_by uuid references auth.users(id),
    
    constraint invoices_pkey primary key (id),
    constraint invoices_invoice_number_key unique (invoice_number)
);

-- RLS Policies
alter table public.invoices enable row level security;

create policy "Enable read access for authenticated users"
on public.invoices for select
to authenticated
using (true);

create policy "Enable insert access for authenticated users"
on public.invoices for insert
to authenticated
with check (true);

create policy "Enable update access for authenticated users"
on public.invoices for update
to authenticated
using (true);

create policy "Enable delete access for authenticated users"
on public.invoices for delete
to authenticated
using (true);

-- Trigger for updated_at
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger handle_invoices_updated_at
  before update on public.invoices
  for each row
  execute function public.handle_updated_at();
