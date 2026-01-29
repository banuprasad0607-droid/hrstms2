-- HELPER: Move a User to the Demo Company
-- Use this to "switch" a user to the new company for testing.

DO $$
DECLARE
    v_new_company_id UUID;
    v_user_email TEXT := 'your_test_email@example.com'; -- <<< REPLACE THIS WITH YOUR EMAIL
BEGIN
    -- 1. Get the ID of the Demo Company
    SELECT id INTO v_new_company_id 
    FROM public.companies 
    WHERE name = 'TechFlow Solutions (Demo Company)' 
    LIMIT 1;

    IF v_new_company_id IS NULL THEN
        RAISE EXCEPTION 'Demo Company not found! Did you run the migration?';
    END IF;

    -- 2. Update the user's profile to belong to the new company
    UPDATE public.profiles
    SET company_id = v_new_company_id
    WHERE email = v_user_email;

    -- 3. (Optional) Verify the change
    IF FOUND THEN
        RAISE NOTICE 'User % moved to TechFlow Solutions (ID: %)', v_user_email, v_new_company_id;
    ELSE
        RAISE NOTICE 'User % not found in profiles table.', v_user_email;
    END IF;
END $$;
