import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';

export interface SolventRequest {
  id: string;
  employee_id: string;
  solvent_id: string;
  requested_quantity: number;
  purpose: string;
  status: 'pending' | 'approved' | 'rejected';
  approved_by: string | null;
  approved_at: string | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
  employee_name?: string;
  employee_department?: string;
  solvent_name?: string;
  solvent_code?: string;
  solvent_unit?: string;
  is_issued?: boolean;
}

export function useSolventRequests() {
  const [requests, setRequests] = useState<SolventRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const { user, isAdmin, isHrAdmin, isStoreIncharge } = useAuth();

  const fetchRequests = async () => {
    if (!user) return;

    try {
      let query = supabase
        .from('solvent_requests')
        .select('*, solvent_issues(id)')
        .order('created_at', { ascending: false });

      if (!isAdmin && !isHrAdmin && !isStoreIncharge) {
        query = query.eq('employee_id', user.id);
      }

      const { data: requestsData, error: requestsError } = await query;
      if (requestsError) throw requestsError;

      // Fetch profiles and solvents separately
      const { data: profiles } = await supabase.from('profiles').select('id, full_name, department');
      const { data: solvents } = await supabase.from('solvents').select('id, name, code, unit');

      const profileMap = new Map(profiles?.map(p => [p.id, p]) || []);
      const solventMap = new Map(solvents?.map(s => [s.id, s]) || []);

      const formattedData = requestsData?.map(req => ({
        ...req,
        requested_quantity: Number(req.requested_quantity),
        employee_name: profileMap.get(req.employee_id)?.full_name || '',
        employee_department: profileMap.get(req.employee_id)?.department || '',
        solvent_name: solventMap.get(req.solvent_id)?.name || '',
        solvent_code: solventMap.get(req.solvent_id)?.code || '',
        solvent_unit: solventMap.get(req.solvent_id)?.unit || 'kg',
        is_issued: req.solvent_issues && req.solvent_issues.length > 0,
      })) || [];

      setRequests(formattedData);
    } catch (error: any) {
      console.error('Error fetching requests:', error);
    } finally {
      setLoading(false);
    }
  };

  const createRequest = async (solventId: string, quantity: number, purpose: string) => {
    if (!user) return { error: new Error('Not authenticated') };

    const { error } = await supabase
      .from('solvent_requests')
      .insert([{ employee_id: user.id, solvent_id: solventId, requested_quantity: quantity, purpose }]);

    if (!error) {
      toast({ title: "Request Submitted", description: "Your solvent request has been submitted for approval" });
      await fetchRequests();
    } else {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
    return { error };
  };

  const approveRequest = async (requestId: string) => {
    if (!user) return { error: new Error('Not authenticated') };

    const { data: request } = await supabase.from('solvent_requests').select('*').eq('id', requestId).single();
    if (!request) return { error: new Error('Request not found') };

    await supabase.from('solvent_requests').update({ status: 'approved', approved_by: user.id, approved_at: new Date().toISOString() }).eq('id', requestId);

    toast({ title: "Request Approved", description: "Request has been approved. Store Admin can now issue the solvent." });
    await fetchRequests();
    return { error: null };
  };

  const issueRequest = async (requestId: string) => {
    if (!user) return { error: new Error('Not authenticated') };

    const { data: request } = await supabase.from('solvent_requests').select('*').eq('id', requestId).single();
    if (!request) return { error: new Error('Request not found') };

    const { error } = await supabase.from('solvent_issues').insert([{ request_id: requestId, solvent_id: request.solvent_id, employee_id: request.employee_id, quantity: request.requested_quantity, issued_by: user.id }]);

    if (!error) {
      toast({ title: "Solvent Issued", description: "Solvent has been successfully issued to the employee" });
      await fetchRequests();
    } else {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
    return { error };
  };

  const rejectRequest = async (requestId: string, reason: string) => {
    if (!user) return { error: new Error('Not authenticated') };

    await supabase.from('solvent_requests').update({ status: 'rejected', approved_by: user.id, approved_at: new Date().toISOString(), rejection_reason: reason }).eq('id', requestId);

    toast({ title: "Request Rejected", description: "The solvent request has been rejected" });
    await fetchRequests();
    return { error: null };
  };

  useEffect(() => {
    if (user) fetchRequests();

    const channel = supabase.channel('requests-changes').on('postgres_changes', { event: '*', schema: 'public', table: 'solvent_requests' }, () => fetchRequests()).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user, isAdmin, isHrAdmin, isStoreIncharge]);

  return { requests, loading, createRequest, approveRequest, rejectRequest, issueRequest, refreshRequests: fetchRequests };
}
