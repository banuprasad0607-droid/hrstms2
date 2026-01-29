-- Create employee_salaries table
CREATE TABLE public.employee_salaries (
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

-- Create payslips table
CREATE TABLE public.payslips (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  month TEXT NOT NULL, -- e.g. "January"
  year INTEGER NOT NULL, -- e.g. 2026
  salary_snapshot JSONB NOT NULL, -- Full snapshot of salary components at time of generation
  net_amount DECIMAL(12,2) NOT NULL,
  status TEXT DEFAULT 'Pending', -- 'Paid', 'Pending'
  generated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(employee_id, month, year)
);

-- RLS for employee_salaries
ALTER TABLE public.employee_salaries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "HR/Admin can manage salaries"
  ON public.employee_salaries FOR ALL
  USING (public.is_admin_or_hr(auth.uid()));

CREATE POLICY "Employees can view own salary"
  ON public.employee_salaries FOR SELECT
  USING (auth.uid() = user_id);

-- RLS for payslips
ALTER TABLE public.payslips ENABLE ROW LEVEL SECURITY;

CREATE POLICY "HR/Admin can manage payslips"
  ON public.payslips FOR ALL
  USING (public.is_admin_or_hr(auth.uid()));

CREATE POLICY "Employees can view own payslips"
  ON public.payslips FOR SELECT
  USING (auth.uid() = employee_id);

-- Trigger for updated_at
CREATE TRIGGER update_employee_salaries_updated_at
  BEFORE UPDATE ON public.employee_salaries
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
