-- Add low_stock_threshold column to solvents table
ALTER TABLE public.solvents 
ADD COLUMN low_stock_threshold numeric DEFAULT 50;

-- Update existing solvents with reasonable thresholds based on their quantities
UPDATE public.solvents SET low_stock_threshold = GREATEST(total_quantity * 0.2, 10);