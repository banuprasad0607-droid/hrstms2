-- MASTER FIX: Multi-Tenancy Setup
-- Run this single script to fix "companies table missing" and enable everything.

-- 1. Create Companies Table (If missing)
CREATE TABLE IF NOT EXISTS public.companies (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- 2. Enable RLS on Companies
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own company" ON public.companies;
CREATE POLICY "Users can view their own company"
ON public.companies FOR SELECT
USING (
    id IN (SELECT company_id FROM public.profiles WHERE id = auth.uid())
);

-- 3. Insert Default Company & Demo Company
INSERT INTO public.companies (name) VALUES ('Main Company') ON CONFLICT DO NOTHING;
INSERT INTO public.companies (name) VALUES ('TechFlow Solutions (Demo Company)') ON CONFLICT DO NOTHING;

-- 4. Add company_id to Profiles and Backfill
DO $$
DECLARE
    main_company_id UUID;
BEGIN
    SELECT id INTO main_company_id FROM public.companies WHERE name = 'Main Company' LIMIT 1;

    -- Update Profiles
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'company_id') THEN
        ALTER TABLE public.profiles ADD COLUMN company_id UUID REFERENCES public.companies(id);
        UPDATE public.profiles SET company_id = main_company_id WHERE company_id IS NULL;
    END IF;

    -- Update Offer Letters
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'offer_letters' AND column_name = 'company_id') THEN
        ALTER TABLE public.offer_letters ADD COLUMN company_id UUID REFERENCES public.companies(id);
        UPDATE public.offer_letters SET company_id = main_company_id WHERE company_id IS NULL;
        ALTER TABLE public.offer_letters ALTER COLUMN company_id SET NOT NULL;
    END IF;
END $$;

-- 5. Update RLS Policy for Offer Letters (Strict Isolation)
DROP POLICY IF EXISTS "Enable all access for authenticated users" ON public.offer_letters;
DROP POLICY IF EXISTS "Tenant Isolation Policy" ON public.offer_letters;

CREATE POLICY "Tenant Isolation Policy" 
ON public.offer_letters 
FOR ALL 
USING (
    company_id IN (
        SELECT company_id FROM public.profiles WHERE id = auth.uid()
    )
);

-- 6. Update New User Handler (Auto-assign Company on Signup)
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
  -- 1. Try to find company_id from metadata
  v_company_id := (NEW.raw_user_meta_data ->> 'company_id')::UUID;
  
  -- 2. Fallback: Assign to 'Main Company' if not specified
  IF v_company_id IS NULL THEN
      SELECT id INTO v_company_id FROM public.companies WHERE name = 'Main Company' LIMIT 1;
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
  
  v_role := COALESCE(NEW.raw_user_meta_data ->> 'role', 'employee');
  IF v_role NOT IN ('admin', 'hr_admin', 'store_incharge', 'employee') THEN
    v_role := 'employee';
  END IF;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, v_role::app_role);
  
  RETURN NEW;
END;
$$;

-- 7. Trigger to auto-assign company_id for Offer Letters
CREATE OR REPLACE FUNCTION public.set_company_id()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.company_id IS NULL THEN
        SELECT company_id INTO NEW.company_id 
        FROM public.profiles 
        WHERE id = auth.uid();
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_offer_letter_company_id ON public.offer_letters;
CREATE TRIGGER set_offer_letter_company_id
    BEFORE INSERT ON public.offer_letters
    FOR EACH ROW
    EXECUTE FUNCTION public.set_company_id();
