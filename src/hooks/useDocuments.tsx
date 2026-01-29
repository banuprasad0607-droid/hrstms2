import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';

export interface Document {
  id: string;
  employee_id: string;
  document_type: string;
  file_name: string;
  file_path: string;
  file_size: number | null;
  verified: boolean;
  verified_by: string | null;
  verified_at: string | null;
  created_at: string;
  folder_id: string | null;
  employee_name?: string;
  folder_name?: string;
}

export function useDocuments() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const { user, isAdmin, isHrAdmin } = useAuth();

  const fetchDocuments = async () => {
    if (!user) return;

    try {
      let query = supabase.from('documents').select('*').order('created_at', { ascending: false });
      if (!isAdmin && !isHrAdmin) query = query.eq('employee_id', user.id);
      const { data: docsData, error } = await query;
      if (error) throw error;

      const { data: profiles } = await supabase.from('profiles').select('id, full_name');
      const profileMap = new Map(profiles?.map(p => [p.id, p.full_name]) || []);

      const { data: folders } = await supabase.from('document_folders').select('id, name');
      const folderMap = new Map(folders?.map(f => [f.id, f.name]) || []);

      setDocuments(docsData?.map(d => ({ 
        ...d, 
        employee_name: profileMap.get(d.employee_id) || '',
        folder_name: d.folder_id ? folderMap.get(d.folder_id) || '' : ''
      })) || []);
    } catch (error: any) {
      console.error('Error fetching documents:', error);
    } finally {
      setLoading(false);
    }
  };

  const uploadDocument = async (file: File, documentType: string, folderId?: string) => {
    if (!user) return { error: new Error('Not authenticated') };
    const filePath = `${user.id}/${Date.now()}_${file.name}`;
    const { error: uploadError } = await supabase.storage.from('documents').upload(filePath, file);
    if (uploadError) { toast({ title: "Upload Failed", description: uploadError.message, variant: "destructive" }); return { error: uploadError }; }
    
    const { error: dbError } = await supabase.from('documents').insert([{ 
      employee_id: user.id, 
      document_type: documentType, 
      file_name: file.name, 
      file_path: filePath, 
      file_size: file.size,
      folder_id: folderId || null
    }]);
    if (!dbError) { toast({ title: "Document Uploaded", description: "Your document has been uploaded successfully" }); await fetchDocuments(); }
    return { error: dbError };
  };

  const verifyDocument = async (documentId: string) => {
    if (!user) return { error: new Error('Not authenticated') };
    await supabase.from('documents').update({ verified: true, verified_by: user.id, verified_at: new Date().toISOString() }).eq('id', documentId);
    toast({ title: "Document Verified", description: "The document has been verified successfully" });
    await fetchDocuments();
    return { error: null };
  };

  const getDocumentUrl = async (filePath: string) => {
    const { data } = await supabase.storage.from('documents').createSignedUrl(filePath, 3600);
    return data?.signedUrl;
  };

  useEffect(() => { if (user) fetchDocuments(); }, [user, isAdmin, isHrAdmin]);
  return { documents, loading, uploadDocument, verifyDocument, getDocumentUrl, refreshDocuments: fetchDocuments };
}
