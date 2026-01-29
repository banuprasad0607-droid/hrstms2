import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { Database } from '@/integrations/supabase/types';

type AppRole = Database['public']['Enums']['app_role'];

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  department: string | null;
  phone: string | null;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
  updated_at: string;
  roles?: AppRole[];
}

export function useProfiles() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const { user } = useAuth();

  const fetchProfiles = async () => {
    try {
      const { data: profilesData, error: profilesError } = await supabase.from('profiles').select('*').order('created_at', { ascending: false });
      if (profilesError) throw profilesError;

      const { data: rolesData } = await supabase.from('user_roles').select('user_id, role');
      const rolesByUser: Record<string, AppRole[]> = {};
      rolesData?.forEach(r => { if (!rolesByUser[r.user_id]) rolesByUser[r.user_id] = []; rolesByUser[r.user_id].push(r.role); });

      setProfiles(profilesData?.map(p => ({ ...p, roles: rolesByUser[p.id] || [] })) || []);
    } catch (error: any) {
      console.error('Error fetching profiles:', error);
    } finally {
      setLoading(false);
    }
  };

  const approveEmployee = async (profileId: string) => {
    await supabase.from('profiles').update({ status: 'approved' }).eq('id', profileId);
    toast({ title: "Employee Approved", description: "The employee can now login to the system" });
    await fetchProfiles();
    return { error: null };
  };

  const rejectEmployee = async (profileId: string) => {
    await supabase.from('profiles').update({ status: 'rejected' }).eq('id', profileId);
    toast({ title: "Employee Rejected", description: "The employee access has been rejected" });
    await fetchProfiles();
    return { error: null };
  };

  const updateRole = async (userId: string, newRole: AppRole, userName?: string) => {
    // Get old role before updating
    const { data: oldRoleData } = await supabase.from('user_roles').select('role').eq('user_id', userId).maybeSingle();
    const oldRole = oldRoleData?.role || 'none';

    await supabase.from('user_roles').delete().eq('user_id', userId);
    const { error } = await supabase.from('user_roles').insert([{ user_id: userId, role: newRole }]);
    
    if (!error) {
      // Log the role change to audit logs
      await supabase.rpc('log_audit_event', {
        p_action: 'role_changed',
        p_entity_type: 'user_role',
        p_entity_id: userId,
        p_details: {
          user_name: userName || 'Unknown',
          old_role: oldRole,
          new_role: newRole,
          changed_by: user?.email || 'Unknown'
        }
      });
      
      toast({ title: "Role Updated", description: "User role has been updated successfully" });
    }
    await fetchProfiles();
    return { error };
  };

  useEffect(() => {
    fetchProfiles();
    const channel = supabase.channel('profiles-changes').on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => fetchProfiles()).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  return { profiles, loading, approveEmployee, rejectEmployee, updateRole, refreshProfiles: fetchProfiles };
}
