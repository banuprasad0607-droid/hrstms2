import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface AuditLog {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  performed_by: string | null;
  details: Record<string, unknown> | null;
  created_at: string;
  performer_name?: string;
}

export function useAuditLogs() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchLogs = async () => {
    try {
      const { data: logsData } = await supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(500);
      const { data: profiles } = await supabase.from('profiles').select('id, full_name');
      const profileMap = new Map(profiles?.map(p => [p.id, p.full_name]) || []);

      setLogs(logsData?.map(log => ({
        ...log,
        details: typeof log.details === 'object' ? log.details as Record<string, unknown> : null,
        performer_name: log.performed_by ? profileMap.get(log.performed_by) || 'System' : 'System',
      })) || []);
    } catch (error: any) {
      console.error('Error fetching audit logs:', error);
    } finally {
      setLoading(false);
    }
  };

  const exportToCsv = () => {
    const headers = ['Date', 'Action', 'Entity Type', 'Performed By', 'Details'];
    const rows = logs.map(log => [new Date(log.created_at).toLocaleString(), log.action, log.entity_type, log.performer_name || 'System', JSON.stringify(log.details || {})]);
    const csvContent = [headers.join(','), ...rows.map(row => row.map(cell => `"${cell}"`).join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.setAttribute('href', URL.createObjectURL(blob));
    link.setAttribute('download', `audit_logs_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast({ title: "Export Complete", description: "Audit logs have been exported to CSV" });
  };

  useEffect(() => { fetchLogs(); }, []);
  return { logs, loading, fetchLogs, exportToCsv, refreshLogs: () => fetchLogs() };
}
