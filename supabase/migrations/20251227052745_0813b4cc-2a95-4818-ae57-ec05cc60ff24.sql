-- Drop the permissive INSERT policy that allows any authenticated user to insert
DROP POLICY IF EXISTS "System can insert audit logs" ON public.audit_logs;

-- Create a secure SECURITY DEFINER function for audit logging
-- This ensures only controlled, validated audit entries can be created
CREATE OR REPLACE FUNCTION public.log_audit_event(
  p_action TEXT,
  p_entity_type TEXT,
  p_entity_id UUID DEFAULT NULL,
  p_details JSONB DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Validate required inputs
  IF p_action IS NULL OR TRIM(p_action) = '' THEN
    RAISE EXCEPTION 'Action is required';
  END IF;
  
  IF p_entity_type IS NULL OR TRIM(p_entity_type) = '' THEN
    RAISE EXCEPTION 'Entity type is required';
  END IF;
  
  -- Insert audit log with the authenticated user's ID
  INSERT INTO public.audit_logs (
    action, 
    entity_type, 
    entity_id, 
    performed_by, 
    details
  ) VALUES (
    TRIM(p_action), 
    TRIM(p_entity_type), 
    p_entity_id, 
    auth.uid(), 
    p_details
  );
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.log_audit_event(TEXT, TEXT, UUID, JSONB) TO authenticated;