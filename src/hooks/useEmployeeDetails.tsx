import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

export interface EmployeeProfile {
  id: string;
  email: string;
  full_name: string;
  department: string | null;
  phone: string | null;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
  updated_at: string | null;
  roles: string[];
}

export interface EmployeeDocument {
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
  folder_name?: string;
}

export interface EmployeeLeaveRequest {
  id: string;
  employee_id: string;
  leave_type_id: string;
  from_date: string;
  to_date: string;
  total_days: number;
  reason: string;
  attachment_path: string | null;
  status: string;
  approved_by: string | null;
  approved_at: string | null;
  rejection_reason: string | null;
  created_at: string;
  leave_type?: {
    id: string;
    name: string;
    code: string;
    color: string;
    icon: string;
  };
  approver?: {
    full_name: string;
  };
}

export interface EmployeeSolventRequest {
  id: string;
  employee_id: string;
  solvent_id: string;
  requested_quantity: number;
  purpose: string;
  status: string;
  approved_by: string | null;
  approved_at: string | null;
  rejection_reason: string | null;
  created_at: string;
  solvent_name?: string;
  solvent_code?: string;
  solvent_unit?: string;
}

export interface EmployeeDetails {
  profile: EmployeeProfile | null;
  documents: EmployeeDocument[];
  leaveRequests: EmployeeLeaveRequest[];
  solventRequests: EmployeeSolventRequest[];
}

export function useEmployeeDetails(employeeId: string | undefined) {
  const [details, setDetails] = useState<EmployeeDetails>({
    profile: null,
    documents: [],
    leaveRequests: [],
    solventRequests: [],
  });
  const [loading, setLoading] = useState(true);
  const { user, isAdmin, isHrAdmin } = useAuth();

  useEffect(() => {
    if (!employeeId || !user) {
      setLoading(false);
      return;
    }

    const fetchDetails = async () => {
      setLoading(true);

      try {
        // Fetch profile
        const { data: profileData } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', employeeId)
          .single();

        // Fetch roles
        const { data: rolesData } = await supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', employeeId);

        // Fetch documents
        const { data: documentsData } = await supabase
          .from('documents')
          .select('*')
          .eq('employee_id', employeeId)
          .order('created_at', { ascending: false });

        // Fetch folders for document names
        const { data: folders } = await supabase
          .from('document_folders')
          .select('id, name');
        const folderMap = new Map(folders?.map(f => [f.id, f.name]) || []);

        // Fetch leave requests
        const { data: leaveData } = await supabase
          .from('leave_requests')
          .select(`
            *,
            leave_type:leave_types(id, name, code, color, icon)
          `)
          .eq('employee_id', employeeId)
          .order('created_at', { ascending: false });

        // Fetch approvers for leave requests
        const approverIds = [...new Set(leaveData?.filter(r => r.approved_by).map(r => r.approved_by) || [])];
        const { data: approvers } = await supabase
          .from('profiles')
          .select('id, full_name')
          .in('id', approverIds.filter(Boolean) as string[]);
        const approverMap = new Map(approvers?.map(a => [a.id, a]) || []);

        // Fetch solvent requests
        const { data: solventReqData } = await supabase
          .from('solvent_requests')
          .select('*')
          .eq('employee_id', employeeId)
          .order('created_at', { ascending: false });

        // Fetch solvents for names
        const solventIds = [...new Set(solventReqData?.map(r => r.solvent_id) || [])];
        const { data: solvents } = await supabase
          .from('solvents')
          .select('id, name, code, unit')
          .in('id', solventIds);
        const solventMap = new Map(solvents?.map(s => [s.id, s]) || []);

        setDetails({
          profile: profileData ? {
            ...profileData,
            roles: rolesData?.map(r => r.role) || [],
          } : null,
          documents: documentsData?.map(d => ({
            ...d,
            folder_name: d.folder_id ? folderMap.get(d.folder_id) || '' : '',
          })) || [],
          leaveRequests: leaveData?.map(r => ({
            ...r,
            total_days: Number(r.total_days),
            approver: r.approved_by ? approverMap.get(r.approved_by) : undefined,
          })) || [],
          solventRequests: solventReqData?.map(r => {
            const solvent = solventMap.get(r.solvent_id);
            return {
              ...r,
              requested_quantity: Number(r.requested_quantity),
              solvent_name: solvent?.name || '',
              solvent_code: solvent?.code || '',
              solvent_unit: solvent?.unit || 'kg',
            };
          }) || [],
        });
      } catch (error) {
        console.error('Error fetching employee details:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDetails();
  }, [employeeId, user, isAdmin, isHrAdmin]);

  const getDocumentUrl = async (filePath: string, options?: { download?: boolean | string }) => {
    const { data } = await supabase.storage.from('documents').createSignedUrl(filePath, 3600, options);
    return data?.signedUrl;
  };

  return { ...details, loading, getDocumentUrl };
}
