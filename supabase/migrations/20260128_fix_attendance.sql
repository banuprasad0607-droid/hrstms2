-- FIX ATTENDANCE TABLE SCRIPT (ROBUST VERSION)
-- Run this in the Supabase SQL Editor.

-- 1. Ensure table exists
CREATE TABLE IF NOT EXISTS public.attendance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  date DATE DEFAULT CURRENT_DATE NOT NULL,
  clock_in TIMESTAMP WITH TIME ZONE DEFAULT now(),
  clock_out TIMESTAMP WITH TIME ZONE,
  status TEXT DEFAULT 'present',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(employee_id, date)
);

-- 2. Clean up existing policies for attendance
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;

DO $$ 
BEGIN
    DROP POLICY IF EXISTS "Employees can view own attendance" ON public.attendance;
    DROP POLICY IF EXISTS "Admin/HR can view all attendance" ON public.attendance;
    DROP POLICY IF EXISTS "Employees can clock in (insert)" ON public.attendance;
    DROP POLICY IF EXISTS "Employees can clock out (update)" ON public.attendance;
    DROP POLICY IF EXISTS "Employees can insert own attendance" ON public.attendance;
    DROP POLICY IF EXISTS "Employees can update own attendance" ON public.attendance;
    DROP POLICY IF EXISTS "Employee Access" ON public.attendance;
EXCEPTION
    WHEN undefined_object THEN null;
END $$;

-- 3. Create Simplified Policies

-- HR/Admin: Full Access
CREATE POLICY "HR Admin Policy"
  ON public.attendance FOR ALL
  USING (public.is_admin_or_hr(auth.uid()));

-- Employee: Manage OWN attendance (View, Insert, Update)
CREATE POLICY "Employee Access"
  ON public.attendance FOR ALL
  USING (auth.uid() = employee_id)
  WITH CHECK (auth.uid() = employee_id);

-- 4. Enable Realtime
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'attendance') then
    ALTER PUBLICATION supabase_realtime ADD TABLE public.attendance;
  end if;
end;
$$;
