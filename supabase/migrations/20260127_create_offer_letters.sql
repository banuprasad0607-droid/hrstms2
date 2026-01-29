-- "EASY WAY" Migration for Offer Letters
-- Run this entire script in Supabase SQL Editor to reset/create the module.

-- 1. Drop table if it exists (Changes the database to allow fresh start)
DROP TABLE IF EXISTS public.offer_letters;

-- 2. Create table with loose constraints (Text instead of strict FKs)
CREATE TABLE public.offer_letters (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    
    -- Candidate Details
    candidate_name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL,
    address TEXT,
    
    -- Job Details
    designation TEXT NOT NULL,
    department TEXT NOT NULL,
    reporting_manager TEXT,
    work_location TEXT,
    employment_type TEXT DEFAULT 'Full-time',
    
    -- Status & Key Info
    joining_date DATE NOT NULL,
    status TEXT DEFAULT 'Draft', -- Removed CHECK constraint to allow flexibility
    offer_letter_number TEXT,
    
    -- JSON Data for flexible structure
    salary_details JSONB DEFAULT '{}'::jsonb NOT NULL,
    terms_conditions JSONB DEFAULT '{}'::jsonb NOT NULL,
    system_details JSONB DEFAULT '{}'::jsonb NOT NULL,
    
    -- Meta (Changed to TEXT to avoid 'auth.users' dependency issues)
    created_by TEXT 
);

-- 3. Enable RLS (Security)
ALTER TABLE public.offer_letters ENABLE ROW LEVEL SECURITY;

-- 4. Create simple "Allow All" policies for Authenticated users
-- This makes it "easy" - any logged in user can do anything on this table.
DROP POLICY IF EXISTS "Enable all access for authenticated users" ON public.offer_letters;

CREATE POLICY "Enable all access for authenticated users" 
ON public.offer_letters 
FOR ALL 
USING (auth.role() = 'authenticated');

-- 5. Create specific updated_at trigger logic inline to avoid dependency on shared functions
CREATE OR REPLACE FUNCTION update_offer_letters_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_offer_letters_updated_at ON public.offer_letters;

CREATE TRIGGER update_offer_letters_updated_at
    BEFORE UPDATE ON public.offer_letters
    FOR EACH ROW
    EXECUTE FUNCTION update_offer_letters_timestamp();
