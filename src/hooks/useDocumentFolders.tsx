import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';

export interface DocumentFolder {
  id: string;
  name: string;
  description: string | null;
  icon: string | null;
  display_order: number | null;
  created_at: string;
  document_count?: number;
}

export function useDocumentFolders() {
  const [folders, setFolders] = useState<DocumentFolder[]>([]);
  const [loading, setLoading] = useState(true);
  const { user, isAdmin, isHrAdmin } = useAuth();
  const { toast } = useToast();

  const isManagement = isAdmin || isHrAdmin;

  const fetchFolders = async () => {
    if (!user) return;

    try {
      const { data: foldersData, error } = await supabase
        .from('document_folders')
        .select('*')
        .order('display_order', { ascending: true });

      if (error) throw error;

      // Get document counts for each folder
      const { data: documents } = await supabase
        .from('documents')
        .select('folder_id');

      const folderCounts = new Map<string, number>();
      documents?.forEach(doc => {
        if (doc.folder_id) {
          folderCounts.set(doc.folder_id, (folderCounts.get(doc.folder_id) || 0) + 1);
        }
      });

      setFolders(foldersData?.map(f => ({
        ...f,
        document_count: folderCounts.get(f.id) || 0
      })) || []);
    } catch (error) {
      console.error('Error fetching document folders:', error);
    } finally {
      setLoading(false);
    }
  };

  const createFolder = async (name: string, description?: string, icon?: string) => {
    if (!user || !isManagement) {
      toast({ title: "Permission Denied", description: "Only HR/Admin can create folders", variant: "destructive" });
      return { error: new Error('Permission denied') };
    }

    try {
      const maxOrder = folders.length > 0 ? Math.max(...folders.map(f => f.display_order || 0)) : 0;
      
      const { error } = await supabase
        .from('document_folders')
        .insert([{ 
          name, 
          description: description || null, 
          icon: icon || 'folder',
          display_order: maxOrder + 1
        }]);

      if (error) throw error;

      toast({ title: "Folder Created", description: `"${name}" folder has been created` });
      await fetchFolders();
      return { error: null };
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
      return { error };
    }
  };

  const renameFolder = async (id: string, name: string, description?: string) => {
    if (!user || !isManagement) {
      toast({ title: "Permission Denied", description: "Only HR/Admin can rename folders", variant: "destructive" });
      return { error: new Error('Permission denied') };
    }

    try {
      const { error } = await supabase
        .from('document_folders')
        .update({ name, description: description || null })
        .eq('id', id);

      if (error) throw error;

      toast({ title: "Folder Updated", description: `Folder renamed to "${name}"` });
      await fetchFolders();
      return { error: null };
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
      return { error };
    }
  };

  const deleteFolder = async (id: string) => {
    if (!user || !isManagement) {
      toast({ title: "Permission Denied", description: "Only HR/Admin can delete folders", variant: "destructive" });
      return { error: new Error('Permission denied') };
    }

    try {
      // First, unassign documents from this folder
      await supabase
        .from('documents')
        .update({ folder_id: null })
        .eq('folder_id', id);

      const { error } = await supabase
        .from('document_folders')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast({ title: "Folder Deleted", description: "Folder has been deleted. Documents have been moved to uncategorized." });
      await fetchFolders();
      return { error: null };
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
      return { error };
    }
  };

  const updateFolderIcon = async (id: string, icon: string) => {
    if (!user || !isManagement) return { error: new Error('Permission denied') };

    try {
      const { error } = await supabase
        .from('document_folders')
        .update({ icon })
        .eq('id', id);

      if (error) throw error;
      await fetchFolders();
      return { error: null };
    } catch (error: any) {
      return { error };
    }
  };

  useEffect(() => {
    if (user) fetchFolders();
  }, [user]);

  return { 
    folders, 
    loading, 
    createFolder, 
    renameFolder, 
    deleteFolder, 
    updateFolderIcon,
    refreshFolders: fetchFolders,
    isManagement
  };
}
