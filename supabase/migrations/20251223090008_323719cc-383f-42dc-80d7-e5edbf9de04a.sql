-- Create stock history table to track solvent quantity changes
CREATE TABLE public.stock_history (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  solvent_id UUID NOT NULL REFERENCES public.solvents(id) ON DELETE CASCADE,
  quantity_change NUMERIC NOT NULL,
  new_total NUMERIC NOT NULL,
  change_type TEXT NOT NULL, -- 'issue', 'restock', 'adjustment'
  notes TEXT,
  performed_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.stock_history ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Admin/HR/Store can view stock history"
ON public.stock_history
FOR SELECT
USING (is_admin_or_hr(auth.uid()) OR is_store_incharge(auth.uid()));

CREATE POLICY "System can insert stock history"
ON public.stock_history
FOR INSERT
WITH CHECK (true);

-- Create function to log stock changes when solvents are updated
CREATE OR REPLACE FUNCTION public.log_solvent_stock_change()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.total_quantity != NEW.total_quantity THEN
    INSERT INTO public.stock_history (solvent_id, quantity_change, new_total, change_type, performed_by)
    VALUES (
      NEW.id,
      NEW.total_quantity - OLD.total_quantity,
      NEW.total_quantity,
      CASE 
        WHEN NEW.total_quantity > OLD.total_quantity THEN 'restock'
        ELSE 'adjustment'
      END,
      auth.uid()
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Create trigger for solvent updates
CREATE TRIGGER log_solvent_changes
AFTER UPDATE ON public.solvents
FOR EACH ROW
EXECUTE FUNCTION public.log_solvent_stock_change();

-- Create function to log issues
CREATE OR REPLACE FUNCTION public.log_solvent_issue()
RETURNS TRIGGER AS $$
DECLARE
  current_total NUMERIC;
BEGIN
  SELECT total_quantity INTO current_total FROM public.solvents WHERE id = NEW.solvent_id;
  
  INSERT INTO public.stock_history (solvent_id, quantity_change, new_total, change_type, performed_by, notes)
  VALUES (
    NEW.solvent_id,
    -NEW.quantity,
    current_total,
    'issue',
    NEW.issued_by,
    'Issued to employee'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Create trigger for issues
CREATE TRIGGER log_solvent_issues
AFTER INSERT ON public.solvent_issues
FOR EACH ROW
EXECUTE FUNCTION public.log_solvent_issue();

-- Enable realtime for stock history
ALTER PUBLICATION supabase_realtime ADD TABLE public.stock_history;