-- 1. Create Companies Table
CREATE TABLE IF NOT EXISTS public.companies (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- 2. Enable RLS on Companies (Only readable by members)
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own company"
ON public.companies
FOR SELECT
USING (
    id IN (
        SELECT company_id FROM public.profiles WHERE id = auth.uid()
    )
);

-- 3. Insert Default Company (Safe for existing data)
-- We capture the ID to use it for backfilling
WITH new_company AS (
    INSERT INTO public.companies (name) 
    VALUES ('Main Company') 
    ON CONFLICT DO NOTHING
    RETURNING id
)
SELECT id FROM new_company
UNION
SELECT id FROM public.companies LIMIT 1; -- Fallback if already exists

-- 4. Add company_id to Profiles and Backfill
DO $$
DECLARE
    default_company_id UUID;
BEGIN
    SELECT id INTO default_company_id FROM public.companies LIMIT 1;

    -- Update Profiles
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'company_id') THEN
        ALTER TABLE public.profiles ADD COLUMN company_id UUID REFERENCES public.companies(id);
        UPDATE public.profiles SET company_id = default_company_id WHERE company_id IS NULL;
        -- We won't set NOT NULL yet to avoid breaking signup flow if it doesn't handle company_id
    END IF;

    -- Update Offer Letters
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'offer_letters' AND column_name = 'company_id') THEN
        ALTER TABLE public.offer_letters ADD COLUMN company_id UUID REFERENCES public.companies(id);
        UPDATE public.offer_letters SET company_id = default_company_id WHERE company_id IS NULL;
        ALTER TABLE public.offer_letters ALTER COLUMN company_id SET NOT NULL;
    END IF;
END $$;

-- 5. Update RLS Policy for Offer Letters
DROP POLICY IF EXISTS "Enable all access for authenticated users" ON public.offer_letters;

-- This is the KEY logic for Multi-Tenancy:
-- "Allow access ONLY if the row's company_id matches the user's company_id"
CREATE POLICY "Tenant Isolation Policy" 
ON public.offer_letters 
FOR ALL 
USING (
    company_id IN (
        SELECT company_id FROM public.profiles WHERE id = auth.uid()
    )
);

-- 6. Trigger to auto-assign company_id on Insert
--    This ensures that when a user creates an offer letter, it is automatically
--    tagged with THEIR company ID.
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
