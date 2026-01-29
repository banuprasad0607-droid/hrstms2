-- Create departments table
CREATE TABLE public.departments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  code TEXT NOT NULL UNIQUE,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;

-- Everyone can view active departments
CREATE POLICY "Anyone can view active departments"
ON public.departments
FOR SELECT
USING (is_active = true);

-- Admins and HR admins can manage departments
CREATE POLICY "Admins can manage departments"
ON public.departments
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role IN ('admin', 'hr_admin')
  )
);

-- Insert default departments
INSERT INTO public.departments (name, code, display_order) VALUES
  ('Production', 'production', 1),
  ('Quality Control', 'quality_control', 2),
  ('Quality Assurance', 'quality_assurance', 3),
  ('Research & Development', 'research_development', 4),
  ('Warehouse', 'warehouse', 5),
  ('Maintenance', 'maintenance', 6),
  ('Human Resources', 'human_resources', 7),
  ('Finance', 'finance', 8),
  ('Administration', 'administration', 9),
  ('IT', 'it', 10),
  ('Safety', 'safety', 11),
  ('Other', 'other', 99);

-- Create trigger for updated_at
CREATE TRIGGER update_departments_updated_at
BEFORE UPDATE ON public.departments
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();