-- COMPLETE PAYROLL SETUP SCRIPT
-- Run this in the Supabase SQL Editor to set up the entire module at once.

-- 1. Create employee_salaries table
CREATE TABLE IF NOT EXISTS public.employee_salaries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL UNIQUE,
  ctc DECIMAL(12,2) NOT NULL DEFAULT 0,
  basic DECIMAL(12,2) NOT NULL DEFAULT 0,
  hra DECIMAL(12,2) NOT NULL DEFAULT 0,
  allowances JSONB DEFAULT '{}'::jsonb,
  deductions JSONB DEFAULT '{}'::jsonb,
  net_salary DECIMAL(12,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 2. Create payslips table
CREATE TABLE IF NOT EXISTS public.payslips (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  month TEXT NOT NULL,
  year INTEGER NOT NULL,
  salary_snapshot JSONB NOT NULL,
  net_amount DECIMAL(12,2) NOT NULL,
  status TEXT DEFAULT 'Pending',
  generated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(employee_id, month, year)
);

-- 3. Enable RLS and Create Policies
ALTER TABLE public.employee_salaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payslips ENABLE ROW LEVEL SECURITY;

-- Drop existing policies to avoid conflicts if re-running
DROP POLICY IF EXISTS "HR/Admin can manage salaries" ON public.employee_salaries;
DROP POLICY IF EXISTS "Employees can view own salary" ON public.employee_salaries;
DROP POLICY IF EXISTS "HR/Admin can manage payslips" ON public.payslips;
DROP POLICY IF EXISTS "Employees can view own payslips" ON public.payslips;

CREATE POLICY "HR/Admin can manage salaries"
  ON public.employee_salaries FOR ALL
  USING (public.is_admin_or_hr(auth.uid()));

CREATE POLICY "Employees can view own salary"
  ON public.employee_salaries FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "HR/Admin can manage payslips"
  ON public.payslips FOR ALL
  USING (public.is_admin_or_hr(auth.uid()));

CREATE POLICY "Employees can view own payslips"
  ON public.payslips FOR SELECT
  USING (auth.uid() = employee_id);

-- 4. Create Triggers
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_employee_salaries_updated_at ON public.employee_salaries;
CREATE TRIGGER update_employee_salaries_updated_at
  BEFORE UPDATE ON public.employee_salaries
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 5. SEED DATA (Initialize Salaries)
INSERT INTO public.employee_salaries (user_id, ctc, basic, hra, allowances, deductions, net_salary)
SELECT 
  id, 
  1200000, 
  50000,   
  20000,   
  '{"Transport": 5000, "Medical": 5000}'::jsonb, 
  '{"PF": 3600, "Tax": 1400}'::jsonb, 
  75000 
FROM public.profiles
WHERE id NOT IN (SELECT user_id FROM public.employee_salaries);
