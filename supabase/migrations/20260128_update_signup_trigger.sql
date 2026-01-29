-- 1. Update the handle_new_user function to support company_id
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role text;
  v_company_id UUID;
BEGIN
  -- Try to find company_id from metadata, otherwise fall back to the first company found (Default)
  v_company_id := (NEW.raw_user_meta_data ->> 'company_id')::UUID;
  
  IF v_company_id IS NULL THEN
      SELECT id INTO v_company_id FROM public.companies LIMIT 1;
  END IF;

  INSERT INTO public.profiles (id, email, full_name, department, phone, company_id)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'department', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'phone', ''),
    v_company_id
  );
  
  -- Determine role from metadata, default to 'employee'
  v_role := COALESCE(NEW.raw_user_meta_data ->> 'role', 'employee');
  
  -- Validate role column exists check (omitted for brevity, assuming enum is valid)
  IF v_role NOT IN ('admin', 'hr_admin', 'store_incharge', 'employee') THEN
    v_role := 'employee';
  END IF;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, v_role::app_role);
  
  RETURN NEW;
END;
$$;

-- 2. Create a Second Company (Demo)
INSERT INTO public.companies (name) VALUES ('TechFlow Solutions (Demo Company)');

-- 3. (Optional) Example: Move a specific user to the new company
-- UPDATE public.profiles 
-- SET company_id = (SELECT id FROM public.companies WHERE name = 'TechFlow Solutions (Demo Company)')
-- WHERE email = 'test@example.com';
