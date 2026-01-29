-- Fix: Remove permissive INSERT policy on stock_history table
-- This ensures only SECURITY DEFINER trigger functions can insert audit records
-- (log_solvent_stock_change and log_solvent_issue triggers bypass RLS)

DROP POLICY IF EXISTS "System can insert stock history" ON public.stock_history;