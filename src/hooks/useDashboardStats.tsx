import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface DashboardStats {
  totalEmployees: number;
  pendingApprovals: number;
  totalSolvents: number;
  totalStock: number;
  todayIssuedQuantity: number;
  pendingRequests: number;
}

export function useDashboardStats() {
  const [stats, setStats] = useState<DashboardStats>({
    totalEmployees: 0,
    pendingApprovals: 0,
    totalSolvents: 0,
    totalStock: 0,
    todayIssuedQuantity: 0,
    pendingRequests: 0,
  });
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    try {
      // Get total employees (approved)
      const { count: totalEmployees } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'approved');

      // Get pending approvals
      const { count: pendingApprovals } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'pending');

      // Get total solvents
      const { count: totalSolvents } = await supabase
        .from('solvents')
        .select('*', { count: 'exact', head: true });

      // Get total stock
      const { data: solventsData } = await supabase
        .from('solvents')
        .select('total_quantity');

      const totalStock = solventsData?.reduce((sum, s) => sum + Number(s.total_quantity), 0) || 0;

      // Get today's issued quantity
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const { data: todayIssues } = await supabase
        .from('solvent_issues')
        .select('quantity')
        .gte('issued_at', today.toISOString());

      const todayIssuedQuantity = todayIssues?.reduce((sum, i) => sum + Number(i.quantity), 0) || 0;

      // Get pending requests
      const { count: pendingRequests } = await supabase
        .from('solvent_requests')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'pending');

      setStats({
        totalEmployees: totalEmployees || 0,
        pendingApprovals: pendingApprovals || 0,
        totalSolvents: totalSolvents || 0,
        totalStock,
        todayIssuedQuantity,
        pendingRequests: pendingRequests || 0,
      });
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();

    // Set up realtime subscriptions for all relevant tables
    const channel = supabase
      .channel('dashboard-stats')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => fetchStats())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'solvents' }, () => fetchStats())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'solvent_requests' }, () => fetchStats())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'solvent_issues' }, () => fetchStats())
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return { stats, loading, refreshStats: fetchStats };
}
