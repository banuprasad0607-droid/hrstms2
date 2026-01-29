import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';

export interface Department {
  id: string;
  name: string;
  code: string;
  description: string | null;
  is_active: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export function useDepartments() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const { isAdmin, isHrAdmin } = useAuth();

  const isManagement = isAdmin || isHrAdmin;

  const fetchDepartments = async () => {
    try {
      const { data, error } = await supabase
        .from('departments')
        .select('*')
        .order('display_order', { ascending: true });

      if (error) throw error;
      setDepartments(data || []);
    } catch (error: any) {
      console.error('Error fetching departments:', error);
    } finally {
      setLoading(false);
    }
  };

  const createDepartment = async (name: string, code: string, description?: string) => {
    if (!isManagement) {
      toast({ title: "Unauthorized", description: "You don't have permission to create departments", variant: "destructive" });
      return { error: new Error('Unauthorized') };
    }

    try {
      const maxOrder = Math.max(...departments.map(d => d.display_order), 0);
      const { error } = await supabase
        .from('departments')
        .insert([{ 
          name, 
          code: code.toLowerCase().replace(/\s+/g, '_'),
          description,
          display_order: maxOrder + 1
        }]);

      if (error) throw error;

      toast({ title: "Department Created", description: `${name} has been added` });
      await fetchDepartments();
      return { error: null };
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
      return { error };
    }
  };

  const updateDepartment = async (id: string, updates: Partial<Pick<Department, 'name' | 'code' | 'description' | 'is_active' | 'display_order'>>) => {
    if (!isManagement) {
      toast({ title: "Unauthorized", description: "You don't have permission to update departments", variant: "destructive" });
      return { error: new Error('Unauthorized') };
    }

    try {
      const { error } = await supabase
        .from('departments')
        .update(updates)
        .eq('id', id);

      if (error) throw error;

      toast({ title: "Department Updated", description: "Changes saved successfully" });
      await fetchDepartments();
      return { error: null };
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
      return { error };
    }
  };

  const deleteDepartment = async (id: string) => {
    if (!isManagement) {
      toast({ title: "Unauthorized", description: "You don't have permission to delete departments", variant: "destructive" });
      return { error: new Error('Unauthorized') };
    }

    try {
      const { error } = await supabase
        .from('departments')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast({ title: "Department Deleted", description: "Department has been removed" });
      await fetchDepartments();
      return { error: null };
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
      return { error };
    }
  };

  const toggleDepartmentActive = async (id: string, isActive: boolean) => {
    return updateDepartment(id, { is_active: isActive });
  };

  useEffect(() => {
    fetchDepartments();
  }, []);

  return {
    departments,
    activeDepartments: departments.filter(d => d.is_active),
    loading,
    createDepartment,
    updateDepartment,
    deleteDepartment,
    toggleDepartmentActive,
    refreshDepartments: fetchDepartments,
    isManagement
  };
}
