import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface StockHistoryEntry {
  id: string;
  solvent_id: string;
  quantity_change: number;
  new_total: number;
  change_type: string;
  notes: string | null;
  performed_by: string | null;
  created_at: string;
  solvent_name?: string;
}

export function useStockHistory(solventId?: string) {
  const [history, setHistory] = useState<StockHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchHistory = async () => {
    try {
      let query = supabase
        .from('stock_history')
        .select('*')
        .order('created_at', { ascending: true });

      if (solventId) {
        query = query.eq('solvent_id', solventId);
      }

      const { data, error } = await query;

      if (error) throw error;

      // Fetch solvent names
      const { data: solvents } = await supabase
        .from('solvents')
        .select('id, name');

      const solventMap = new Map(solvents?.map(s => [s.id, s.name]) || []);

      const historyWithNames = data?.map(entry => ({
        ...entry,
        quantity_change: Number(entry.quantity_change),
        new_total: Number(entry.new_total),
        solvent_name: solventMap.get(entry.solvent_id) || 'Unknown',
      })) || [];

      setHistory(historyWithNames);
    } catch (error: any) {
      console.error('Error fetching stock history:', error);
      toast({
        title: "Error",
        description: "Failed to fetch stock history",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();

    const channel = supabase
      .channel('stock-history-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'stock_history' },
        () => fetchHistory()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [solventId]);

  return {
    history,
    loading,
    refreshHistory: fetchHistory,
  };
}
