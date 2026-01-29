-- Create solvent_inwards table
create table public.solvent_inwards (
  id uuid not null default gen_random_uuid(),
  created_at timestamp with time zone not null default now(),
  solvent_id uuid not null references public.solvents(id) on delete cascade,
  quantity numeric(10,2) not null check (quantity > 0),
  supplier_name text not null,
  invoice_number text,
  invoice_date date not null default current_date,
  notes text,
  added_by uuid references auth.users(id),
  
  constraint solvent_inwards_pkey primary key (id)
);

-- RLS Policies
alter table public.solvent_inwards enable row level security;

create policy "Enable read access for authenticated users"
on public.solvent_inwards for select
to authenticated
using (true);

create policy "Enable insert for store incharge and admin"
on public.solvent_inwards for insert
to authenticated
with check (
  public.is_admin_or_hr(auth.uid()) OR 
  public.is_store_incharge(auth.uid())
);

-- Function to handle Inward Stock (Update Total + History)
create or replace function public.handle_inward_stock()
returns trigger
language plpgsql
security definer
as $$
declare
  v_current_total numeric;
  v_new_total numeric;
begin
  -- 1. Get current total
  select total_quantity into v_current_total from public.solvents where id = new.solvent_id;
  
  if v_current_total is null then
    v_current_total := 0;
  end if;
  
  v_new_total := v_current_total + new.quantity;
  
  -- 2. Update solvent total
  update public.solvents 
  set total_quantity = v_new_total, 
      updated_at = now() 
  where id = new.solvent_id;
  
  -- 3. Log to stock_history (if table exists)
  -- We assume stock_history exists based on usage in the app.
  -- If it doesn't, this part might fail, but users app has stock history.
  begin
    insert into public.stock_history (
      solvent_id,
      quantity_change,
      new_total,
      change_type,
      notes,
      performed_by
    ) values (
      new.solvent_id,
      new.quantity,
      v_new_total,
      'restock',
      'Inward: ' || new.supplier_name || ' (' || coalesce(new.invoice_number, 'No Inv') || ')',
      new.added_by
    );
  exception when undefined_table then
    -- Ignore if stock_history missing (graceful degradation)
    null;
  end;
  
  return new;
end;
$$;

-- Trigger
drop trigger if exists on_solvent_inward on public.solvent_inwards;
create trigger on_solvent_inward
  after insert on public.solvent_inwards
  for each row execute function public.handle_inward_stock();
