-- Create app_role enum
CREATE TYPE public.app_role AS ENUM ('admin', 'hr_admin', 'store_incharge', 'employee');

-- Create approval_status enum
CREATE TYPE public.approval_status AS ENUM ('pending', 'approved', 'rejected');

-- Create profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT NOT NULL,
  department TEXT,
  phone TEXT,
  status approval_status DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create user_roles table
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE (user_id, role)
);

-- Create solvents table
CREATE TABLE public.solvents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  total_quantity DECIMAL(10,2) NOT NULL DEFAULT 0,
  unit TEXT DEFAULT 'kg',
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create solvent_requests table
CREATE TABLE public.solvent_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  solvent_id UUID REFERENCES public.solvents(id) ON DELETE CASCADE NOT NULL,
  requested_quantity DECIMAL(10,2) NOT NULL,
  purpose TEXT NOT NULL,
  status approval_status DEFAULT 'pending',
  approved_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  approved_at TIMESTAMP WITH TIME ZONE,
  rejection_reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create solvent_issues table (tracks actual issued quantities)
CREATE TABLE public.solvent_issues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id UUID REFERENCES public.solvent_requests(id) ON DELETE CASCADE NOT NULL,
  solvent_id UUID REFERENCES public.solvents(id) ON DELETE CASCADE NOT NULL,
  employee_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  quantity DECIMAL(10,2) NOT NULL,
  issued_by UUID REFERENCES auth.users(id) ON DELETE SET NULL NOT NULL,
  issued_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create documents table
CREATE TABLE public.documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  document_type TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  file_size INTEGER,
  verified BOOLEAN DEFAULT false,
  verified_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  verified_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create audit_logs table
CREATE TABLE public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  performed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  details JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.solvents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.solvent_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.solvent_issues ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Create security definer function for role checking
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- Create function to check if user is admin or hr_admin
CREATE OR REPLACE FUNCTION public.is_admin_or_hr(_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role IN ('admin', 'hr_admin')
  )
$$;

-- Create function to check if user is store incharge
CREATE OR REPLACE FUNCTION public.is_store_incharge(_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = 'store_incharge'
  )
$$;

-- Create function to get available stock
CREATE OR REPLACE FUNCTION public.get_available_stock(solvent_uuid UUID)
RETURNS DECIMAL
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(s.total_quantity, 0) - COALESCE(SUM(si.quantity), 0)
  FROM public.solvents s
  LEFT JOIN public.solvent_issues si ON si.solvent_id = s.id
  WHERE s.id = solvent_uuid
  GROUP BY s.id, s.total_quantity
$$;

-- Profiles policies
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Admin/HR can view all profiles"
  ON public.profiles FOR SELECT
  USING (public.is_admin_or_hr(auth.uid()));

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Admin/HR can update all profiles"
  ON public.profiles FOR UPDATE
  USING (public.is_admin_or_hr(auth.uid()));

CREATE POLICY "Anyone can insert profile during signup"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- User roles policies
CREATE POLICY "Users can view own roles"
  ON public.user_roles FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Admin can manage all roles"
  ON public.user_roles FOR ALL
  USING (public.has_role(auth.uid(), 'admin'));

-- Solvents policies
CREATE POLICY "All authenticated users can view solvents"
  ON public.solvents FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admin/HR/Store can manage solvents"
  ON public.solvents FOR ALL
  USING (
    public.is_admin_or_hr(auth.uid()) OR 
    public.is_store_incharge(auth.uid())
  );

-- Solvent requests policies
CREATE POLICY "Employees can view own requests"
  ON public.solvent_requests FOR SELECT
  USING (auth.uid() = employee_id);

CREATE POLICY "Admin/HR/Store can view all requests"
  ON public.solvent_requests FOR SELECT
  USING (
    public.is_admin_or_hr(auth.uid()) OR 
    public.is_store_incharge(auth.uid())
  );

CREATE POLICY "Authenticated users can create requests"
  ON public.solvent_requests FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = employee_id);

CREATE POLICY "Store incharge can update requests"
  ON public.solvent_requests FOR UPDATE
  USING (public.is_store_incharge(auth.uid()) OR public.is_admin_or_hr(auth.uid()));

-- Solvent issues policies
CREATE POLICY "Employees can view own issues"
  ON public.solvent_issues FOR SELECT
  USING (auth.uid() = employee_id);

CREATE POLICY "Admin/HR/Store can view all issues"
  ON public.solvent_issues FOR SELECT
  USING (
    public.is_admin_or_hr(auth.uid()) OR 
    public.is_store_incharge(auth.uid())
  );

CREATE POLICY "Store incharge can create issues"
  ON public.solvent_issues FOR INSERT
  WITH CHECK (
    public.is_store_incharge(auth.uid()) OR 
    public.is_admin_or_hr(auth.uid())
  );

-- Documents policies
CREATE POLICY "Employees can view own documents"
  ON public.documents FOR SELECT
  USING (auth.uid() = employee_id);

CREATE POLICY "Admin/HR can view all documents"
  ON public.documents FOR SELECT
  USING (public.is_admin_or_hr(auth.uid()));

CREATE POLICY "Employees can upload own documents"
  ON public.documents FOR INSERT
  WITH CHECK (auth.uid() = employee_id);

CREATE POLICY "Admin/HR can update documents"
  ON public.documents FOR UPDATE
  USING (public.is_admin_or_hr(auth.uid()));

-- Audit logs policies
CREATE POLICY "Admin/HR can view audit logs"
  ON public.audit_logs FOR SELECT
  USING (public.is_admin_or_hr(auth.uid()));

CREATE POLICY "System can insert audit logs"
  ON public.audit_logs FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Create trigger for profile creation on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role text;
BEGIN
  INSERT INTO public.profiles (id, email, full_name, department, phone)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'department', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'phone', '')
  );
  
  -- Determine role from metadata, default to 'employee'
  v_role := COALESCE(NEW.raw_user_meta_data ->> 'role', 'employee');
  
  -- Validate role
  IF v_role NOT IN ('admin', 'hr_admin', 'store_incharge', 'employee') THEN
    v_role := 'employee';
  END IF;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, v_role::app_role);
  
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add triggers for updated_at
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_solvents_updated_at
  BEFORE UPDATE ON public.solvents
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_solvent_requests_updated_at
  BEFORE UPDATE ON public.solvent_requests
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Enable realtime for key tables
ALTER PUBLICATION supabase_realtime ADD TABLE public.solvent_requests;
ALTER PUBLICATION supabase_realtime ADD TABLE public.solvent_issues;
ALTER PUBLICATION supabase_realtime ADD TABLE public.profiles;
ALTER PUBLICATION supabase_realtime ADD TABLE public.solvents;

-- Create storage bucket for documents
INSERT INTO storage.buckets (id, name, public)
VALUES ('documents', 'documents', false);

-- Storage policies for documents bucket
CREATE POLICY "Users can upload own documents"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'documents' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can view own documents"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'documents' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Admin/HR can view all documents"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'documents' AND public.is_admin_or_hr(auth.uid()));