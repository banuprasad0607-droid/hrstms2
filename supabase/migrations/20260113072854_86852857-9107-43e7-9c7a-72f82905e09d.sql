-- Create document_folders table for organizing employee documents
CREATE TABLE public.document_folders (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  icon TEXT DEFAULT 'folder',
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.document_folders ENABLE ROW LEVEL SECURITY;

-- All authenticated users can view folders
CREATE POLICY "Authenticated users can view folders"
  ON public.document_folders
  FOR SELECT
  USING (auth.uid() IS NOT NULL);

-- Only Admin/HR can manage folders
CREATE POLICY "Admin/HR can manage folders"
  ON public.document_folders
  FOR ALL
  USING (is_admin_or_hr(auth.uid()));

-- Add folder_id to documents table
ALTER TABLE public.documents
  ADD COLUMN folder_id UUID REFERENCES public.document_folders(id);

-- Insert default document folders for HR onboarding
INSERT INTO public.document_folders (name, description, icon, display_order) VALUES
  ('ID Proof', 'Aadhaar card, PAN card, Passport, Voter ID', 'id-card', 1),
  ('Appointment Letter', 'Offer letter, Appointment letter, Employment contract', 'file-text', 2),
  ('Education Certificates', 'Degree certificates, Marksheets, Diplomas', 'graduation-cap', 3),
  ('Safety Training', 'Safety training certificates, Compliance documents', 'shield-check', 4),
  ('Bank Details', 'Bank account details, Cancelled cheque', 'landmark', 5),
  ('Other Documents', 'Miscellaneous documents', 'folder', 6);