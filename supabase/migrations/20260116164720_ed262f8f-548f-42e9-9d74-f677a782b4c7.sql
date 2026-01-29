-- Create leave_types table with default leave types
CREATE TABLE public.leave_types (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  description TEXT,
  default_days INTEGER NOT NULL DEFAULT 0,
  is_paid BOOLEAN NOT NULL DEFAULT true,
  color TEXT NOT NULL DEFAULT '#3B82F6',
  icon TEXT NOT NULL DEFAULT 'calendar',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on leave_types
ALTER TABLE public.leave_types ENABLE ROW LEVEL SECURITY;

-- Everyone can view leave types
CREATE POLICY "Authenticated users can view leave types"
ON public.leave_types FOR SELECT
USING (auth.uid() IS NOT NULL);

-- Only HR/Admin can manage leave types
CREATE POLICY "Admin/HR can manage leave types"
ON public.leave_types FOR ALL
USING (is_admin_or_hr(auth.uid()));

-- Insert default leave types
INSERT INTO public.leave_types (name, code, description, default_days, is_paid, color, icon) VALUES
  ('Casual Leave', 'CL', 'For personal matters and short-term absences', 12, true, '#3B82F6', 'sun'),
  ('Sick Leave', 'SL', 'For medical reasons and health issues', 10, true, '#EF4444', 'heart-pulse'),
  ('Paid Leave', 'PL', 'Earned paid time off', 15, true, '#10B981', 'wallet'),
  ('Loss of Pay', 'LOP', 'Unpaid leave when other leaves are exhausted', 0, false, '#6B7280', 'minus-circle');

-- Create leave_balances table to track employee leave balances
CREATE TABLE public.leave_balances (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  employee_id UUID NOT NULL,
  leave_type_id UUID NOT NULL REFERENCES public.leave_types(id) ON DELETE CASCADE,
  year INTEGER NOT NULL DEFAULT EXTRACT(YEAR FROM CURRENT_DATE),
  total_days INTEGER NOT NULL DEFAULT 0,
  used_days NUMERIC(5,1) NOT NULL DEFAULT 0,
  pending_days NUMERIC(5,1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(employee_id, leave_type_id, year)
);

-- Enable RLS on leave_balances
ALTER TABLE public.leave_balances ENABLE ROW LEVEL SECURITY;

-- Employees can view their own balances
CREATE POLICY "Employees can view own leave balances"
ON public.leave_balances FOR SELECT
USING (auth.uid() = employee_id);

-- HR/Admin can view all balances
CREATE POLICY "Admin/HR can view all leave balances"
ON public.leave_balances FOR SELECT
USING (is_admin_or_hr(auth.uid()));

-- HR/Admin can manage all balances
CREATE POLICY "Admin/HR can manage leave balances"
ON public.leave_balances FOR ALL
USING (is_admin_or_hr(auth.uid()));

-- Create leave_requests table
CREATE TABLE public.leave_requests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  employee_id UUID NOT NULL,
  leave_type_id UUID NOT NULL REFERENCES public.leave_types(id) ON DELETE RESTRICT,
  from_date DATE NOT NULL,
  to_date DATE NOT NULL,
  total_days NUMERIC(5,1) NOT NULL,
  reason TEXT NOT NULL,
  attachment_path TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled')),
  approved_by UUID,
  approved_at TIMESTAMP WITH TIME ZONE,
  rejection_reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on leave_requests
ALTER TABLE public.leave_requests ENABLE ROW LEVEL SECURITY;

-- Employees can view their own requests
CREATE POLICY "Employees can view own leave requests"
ON public.leave_requests FOR SELECT
USING (auth.uid() = employee_id);

-- Employees can create their own requests
CREATE POLICY "Employees can create leave requests"
ON public.leave_requests FOR INSERT
WITH CHECK (auth.uid() = employee_id);

-- Employees can update their own pending requests (cancel)
CREATE POLICY "Employees can update own pending requests"
ON public.leave_requests FOR UPDATE
USING (auth.uid() = employee_id AND status = 'pending');

-- HR/Admin can view all requests
CREATE POLICY "Admin/HR can view all leave requests"
ON public.leave_requests FOR SELECT
USING (is_admin_or_hr(auth.uid()));

-- HR/Admin can update all requests (approve/reject)
CREATE POLICY "Admin/HR can update leave requests"
ON public.leave_requests FOR UPDATE
USING (is_admin_or_hr(auth.uid()));

-- Create trigger to update leave balance when request is approved
CREATE OR REPLACE FUNCTION public.update_leave_balance_on_approval()
RETURNS TRIGGER AS $$
BEGIN
  -- If status changed to approved
  IF NEW.status = 'approved' AND OLD.status = 'pending' THEN
    -- Update pending and used days
    UPDATE public.leave_balances
    SET 
      used_days = used_days + NEW.total_days,
      pending_days = GREATEST(0, pending_days - NEW.total_days),
      updated_at = now()
    WHERE employee_id = NEW.employee_id 
      AND leave_type_id = NEW.leave_type_id
      AND year = EXTRACT(YEAR FROM NEW.from_date);
  END IF;
  
  -- If status changed to rejected from pending
  IF NEW.status = 'rejected' AND OLD.status = 'pending' THEN
    -- Remove from pending days
    UPDATE public.leave_balances
    SET 
      pending_days = GREATEST(0, pending_days - NEW.total_days),
      updated_at = now()
    WHERE employee_id = NEW.employee_id 
      AND leave_type_id = NEW.leave_type_id
      AND year = EXTRACT(YEAR FROM NEW.from_date);
  END IF;
  
  -- If status changed to cancelled from pending
  IF NEW.status = 'cancelled' AND OLD.status = 'pending' THEN
    UPDATE public.leave_balances
    SET 
      pending_days = GREATEST(0, pending_days - NEW.total_days),
      updated_at = now()
    WHERE employee_id = NEW.employee_id 
      AND leave_type_id = NEW.leave_type_id
      AND year = EXTRACT(YEAR FROM NEW.from_date);
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER update_leave_balance_trigger
AFTER UPDATE ON public.leave_requests
FOR EACH ROW
EXECUTE FUNCTION public.update_leave_balance_on_approval();

-- Create trigger to add pending days when new request is created
CREATE OR REPLACE FUNCTION public.add_pending_leave_on_request()
RETURNS TRIGGER AS $$
BEGIN
  -- Ensure leave balance exists for this year
  INSERT INTO public.leave_balances (employee_id, leave_type_id, year, total_days)
  SELECT NEW.employee_id, NEW.leave_type_id, EXTRACT(YEAR FROM NEW.from_date), lt.default_days
  FROM public.leave_types lt
  WHERE lt.id = NEW.leave_type_id
  ON CONFLICT (employee_id, leave_type_id, year) DO NOTHING;
  
  -- Add to pending days
  UPDATE public.leave_balances
  SET pending_days = pending_days + NEW.total_days, updated_at = now()
  WHERE employee_id = NEW.employee_id 
    AND leave_type_id = NEW.leave_type_id
    AND year = EXTRACT(YEAR FROM NEW.from_date);
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER add_pending_leave_trigger
AFTER INSERT ON public.leave_requests
FOR EACH ROW
EXECUTE FUNCTION public.add_pending_leave_on_request();

-- Create function to initialize leave balances for a new employee
CREATE OR REPLACE FUNCTION public.initialize_leave_balances(p_employee_id UUID)
RETURNS void AS $$
BEGIN
  INSERT INTO public.leave_balances (employee_id, leave_type_id, year, total_days)
  SELECT p_employee_id, id, EXTRACT(YEAR FROM CURRENT_DATE), default_days
  FROM public.leave_types
  ON CONFLICT (employee_id, leave_type_id, year) DO NOTHING;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;