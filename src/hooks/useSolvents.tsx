import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface Solvent {
  id: string;
  name: string;
  code: string;
  total_quantity: number;
  unit: string;
  description: string | null;
  low_stock_threshold: number | null;
  created_at: string;
  updated_at: string;
  available_quantity?: number;
}

export function useSolvents() {
  const [solvents, setSolvents] = useState<Solvent[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchSolvents = async () => {
    try {
      const { data: solventsData, error: solventsError } = await supabase
        .from('solvents')
        .select('*')
        .order('name');

      if (solventsError) throw solventsError;

      // Calculate available quantity for each solvent
      const { data: issuesData, error: issuesError } = await supabase
        .from('solvent_issues')
        .select('solvent_id, quantity');

      if (issuesError) throw issuesError;

      const issuedBysolvent: Record<string, number> = {};
      issuesData?.forEach(issue => {
        issuedBysolvent[issue.solvent_id] = (issuedBysolvent[issue.solvent_id] || 0) + Number(issue.quantity);
      });

      const solventsWithAvailable = solventsData?.map(solvent => ({
        ...solvent,
        total_quantity: Number(solvent.total_quantity),
        available_quantity: Number(solvent.total_quantity) - (issuedBysolvent[solvent.id] || 0),
      })) || [];

      setSolvents(solventsWithAvailable);
    } catch (error: any) {
      console.error('Error fetching solvents:', error);
      toast({
        title: "Error",
        description: "Failed to fetch solvents",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const addSolvent = async (solvent: Omit<Solvent, 'id' | 'created_at' | 'updated_at' | 'available_quantity'>) => {
    try {
      // Check if solvent with same name exists
      const { data: existingSolvents } = await supabase
        .from('solvents')
        .select('*')
        .ilike('name', solvent.name)
        .limit(1);

      if (existingSolvents && existingSolvents.length > 0) {
        const existing = existingSolvents[0];
        const newTotalQuantity = Number(existing.total_quantity) + Number(solvent.total_quantity);

        const { error } = await supabase
          .from('solvents')
          .update({
            total_quantity: newTotalQuantity,
            updated_at: new Date().toISOString()
          })
          .eq('id', existing.id);

        if (error) throw error;

        toast({
          title: "Stock Updated",
          description: `Added ${solvent.total_quantity} ${solvent.unit} to existing ${existing.name} stock.`,
        });
      } else {
        // Create new solvent
        const { error } = await supabase
          .from('solvents')
          .insert([solvent]);

        if (error) throw error;

        toast({
          title: "Success",
          description: "New solvent added to inventory",
        });
      }

      await fetchSolvents();
      return { error: null };
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
      return { error };
    }
  };

  const updateSolvent = async (id: string, updates: Partial<Solvent>) => {
    try {
      const { error } = await supabase
        .from('solvents')
        .update(updates)
        .eq('id', id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Solvent updated successfully",
      });

      await fetchSolvents();
      return { error: null };
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
      return { error };
    }
  };

  const deleteSolvent = async (id: string) => {
    try {
      const { error } = await supabase
        .from('solvents')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Solvent deleted successfully",
      });

      await fetchSolvents();
      return { error: null };
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
      return { error };
    }
  };

  useEffect(() => {
    fetchSolvents();

    // Set up realtime subscription
    const channel = supabase
      .channel('solvents-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'solvents' },
        () => fetchSolvents()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'solvent_issues' },
        () => fetchSolvents()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return {
    solvents,
    loading,
    addSolvent,
    updateSolvent,
    deleteSolvent,
    refreshSolvents: fetchSolvents,
  };
}
