import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "@/hooks/use-toast";

export interface LeaveType {
  id: string;
  name: string;
  code: string;
  description: string | null;
  default_days: number;
  is_paid: boolean;
  color: string;
  icon: string;
}

export interface LeaveBalance {
  id: string;
  employee_id: string;
  leave_type_id: string;
  year: number;
  total_days: number;
  used_days: number;
  pending_days: number;
  leave_type?: LeaveType;
}

export interface LeaveRequest {
  id: string;
  employee_id: string;
  leave_type_id: string;
  from_date: string;
  to_date: string;
  total_days: number;
  reason: string;
  attachment_path: string | null;
  status: "pending" | "approved" | "rejected" | "cancelled";
  approved_by: string | null;
  approved_at: string | null;
  rejection_reason: string | null;
  created_at: string;
  leave_type?: LeaveType;
  employee?: {
    id: string;
    full_name: string;
    department: string | null;
  };
  approver?: {
    full_name: string;
  };
}

export function useLeaveTypes() {
  return useQuery({
    queryKey: ["leave-types"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("leave_types")
        .select("*")
        .order("name");

      if (error) throw error;
      return data as LeaveType[];
    },
  });
}

export function useLeaveBalances(employeeId?: string) {
  const { user } = useAuth();
  const targetId = employeeId || user?.id;

  return useQuery({
    queryKey: ["leave-balances", targetId],
    queryFn: async () => {
      if (!targetId) return [];

      const currentYear = new Date().getFullYear();
      const { data, error } = await supabase
        .from("leave_balances")
        .select(`
          *,
          leave_type:leave_types(*)
        `)
        .eq("employee_id", targetId)
        .eq("year", currentYear);

      if (error) throw error;
      return data as LeaveBalance[];
    },
    enabled: !!targetId,
  });
}

export function useLeaveRequests(employeeId?: string) {
  const { user, isAdmin, isHrAdmin } = useAuth();
  const isHrOrAdmin = isAdmin || isHrAdmin;

  return useQuery({
    queryKey: ["leave-requests", employeeId, isHrOrAdmin],
    queryFn: async () => {
      let query = supabase
        .from("leave_requests")
        .select(`
          *,
          leave_type:leave_types(*)
        `)
        .order("created_at", { ascending: false });

      // If not HR/Admin, only show own requests
      if (!isHrOrAdmin && user) {
        query = query.eq("employee_id", user.id);
      } else if (employeeId) {
        query = query.eq("employee_id", employeeId);
      }

      const { data, error } = await query;
      if (error) throw error;

      // Fetch employee and approver names separately
      const employeeIds = [...new Set(data.map((r) => r.employee_id))];
      const approverIds = [...new Set(data.filter((r) => r.approved_by).map((r) => r.approved_by))];

      const { data: employees } = await supabase
        .from("profiles")
        .select("id, full_name, department")
        .in("id", employeeIds);

      const { data: approvers } = await supabase
        .from("profiles")
        .select("id, full_name")
        .in("id", approverIds.filter(Boolean) as string[]);

      const employeeMap = new Map(employees?.map((e) => [e.id, e]) || []);
      const approverMap = new Map(approvers?.map((a) => [a.id, a]) || []);

      return data.map((request) => ({
        ...request,
        employee: employeeMap.get(request.employee_id),
        approver: request.approved_by ? approverMap.get(request.approved_by) : null,
      })) as LeaveRequest[];
    },
    enabled: !!user,
  });
}

export function useCreateLeaveRequest() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (data: {
      leave_type_id: string;
      from_date: string;
      to_date: string;
      total_days: number;
      reason: string;
      attachment_path?: string;
    }) => {
      if (!user) throw new Error("Not authenticated");

      const { error } = await supabase.from("leave_requests").insert({
        employee_id: user.id,
        leave_type_id: data.leave_type_id,
        from_date: data.from_date,
        to_date: data.to_date,
        total_days: data.total_days,
        reason: data.reason,
        attachment_path: data.attachment_path || null,
      });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["leave-requests"] });
      queryClient.invalidateQueries({ queryKey: ["leave-balances"] });
      toast({
        title: "Leave Request Submitted",
        description: "Your leave request has been submitted for approval.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });
}

export function useUpdateLeaveRequest() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({
      id,
      status,
      rejection_reason,
    }: {
      id: string;
      status: "approved" | "rejected" | "cancelled";
      rejection_reason?: string;
    }) => {
      if (!user) throw new Error("Not authenticated");

      const updateData: Record<string, unknown> = {
        status,
        updated_at: new Date().toISOString(),
      };

      if (status === "approved" || status === "rejected") {
        updateData.approved_by = user.id;
        updateData.approved_at = new Date().toISOString();
      }

      if (rejection_reason) {
        updateData.rejection_reason = rejection_reason;
      }

      const { error } = await supabase
        .from("leave_requests")
        .update(updateData)
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["leave-requests"] });
      queryClient.invalidateQueries({ queryKey: ["leave-balances"] });
      
      const actionText = variables.status === "approved" 
        ? "approved" 
        : variables.status === "rejected" 
        ? "rejected" 
        : "cancelled";
      
      toast({
        title: `Leave Request ${actionText.charAt(0).toUpperCase() + actionText.slice(1)}`,
        description: `The leave request has been ${actionText}.`,
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });
}

export function useInitializeLeaveBalances() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (employeeId: string) => {
      const { error } = await supabase.rpc("initialize_leave_balances", {
        p_employee_id: employeeId,
      });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["leave-balances"] });
    },
  });
}
