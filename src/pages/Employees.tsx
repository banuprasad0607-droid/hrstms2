import { useState, useMemo } from 'react';
import { useProfiles, Profile } from '@/hooks/useProfiles';
import { useAuth } from '@/hooks/useAuth';
import { DashboardLayout } from '@/components/DashboardLayout';
import { PageHeader, DataCard, StatCard, StatusBadge, EmptyState, FloatingCard } from '@/components/enterprise';
import { AddEmployeeModal, EmployeeFilters } from '@/components/employees';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Users, Loader2, CheckCircle, XCircle, Clock, Building2, UserCheck, FileText, Eye } from 'lucide-react';
import { format } from 'date-fns';
import { Database } from '@/integrations/supabase/types';
import { useNavigate } from 'react-router-dom';

type AppRole = Database['public']['Enums']['app_role'];

export default function Employees() {
  const { isAdmin, isHrAdmin } = useAuth();
  const { profiles, loading, approveEmployee, rejectEmployee, updateRole, refreshProfiles } = useProfiles();
  const navigate = useNavigate();
  
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('');
  const [tab, setTab] = useState('pending');

  // Extract unique departments
  const departments = useMemo(() => {
    const depts = new Set(profiles.map(p => p.department).filter(Boolean) as string[]);
    return Array.from(depts).sort();
  }, [profiles]);

  // Filter profiles
  const filteredProfiles = useMemo(() => {
    return profiles.filter(p => {
      const matchesSearch = p.full_name.toLowerCase().includes(search.toLowerCase()) ||
        p.email.toLowerCase().includes(search.toLowerCase());
      const matchesDept = !department || department === 'all' || p.department === department;
      const matchesTab = tab === 'all' || p.status === tab;
      return matchesSearch && matchesDept && matchesTab;
    });
  }, [profiles, search, department, tab]);

  // Stats
  const pendingCount = profiles.filter(p => p.status === 'pending').length;
  const approvedCount = profiles.filter(p => p.status === 'approved').length;
  const rejectedCount = profiles.filter(p => p.status === 'rejected').length;

  const isManagement = isAdmin || isHrAdmin;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <PageHeader
          title="Employee Management"
          description="Manage employee accounts, roles and documents"
          actions={
            isManagement && (
              <div className="flex items-center gap-3">
                <Button variant="outline" className="gap-2" onClick={() => navigate('/documents')}>
                  <FileText className="h-4 w-4" />
                  View Documents
                </Button>
                <AddEmployeeModal onSuccess={refreshProfiles} />
              </div>
            )
          }
        />

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard
            title="Pending Approval"
            value={pendingCount}
            icon={<Clock className="h-5 w-5 text-warning" />}
            iconBg="bg-warning/10"
          />
          <StatCard
            title="Approved"
            value={approvedCount}
            icon={<UserCheck className="h-5 w-5 text-success" />}
            iconBg="bg-success/10"
          />
          <StatCard
            title="Rejected"
            value={rejectedCount}
            icon={<XCircle className="h-5 w-5 text-destructive" />}
            iconBg="bg-destructive/10"
          />
          <StatCard
            title="Total Employees"
            value={profiles.length}
            icon={<Users className="h-5 w-5 text-primary" />}
          />
        </div>

        {/* Main Content */}
        <FloatingCard className="overflow-hidden">
          {/* Header with filters */}
          <div className="px-5 py-4 border-b border-border/60 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h3 className="text-base font-semibold text-foreground">Employees</h3>
                <p className="text-sm text-muted-foreground">
                  {filteredProfiles.length} of {profiles.length} employees
                </p>
              </div>
              <EmployeeFilters
                search={search}
                onSearchChange={setSearch}
                department={department}
                onDepartmentChange={setDepartment}
                departments={departments}
              />
            </div>

            {/* Tabs */}
            <Tabs value={tab} onValueChange={setTab}>
              <TabsList className="h-9 bg-muted/50">
                <TabsTrigger value="pending" className="text-xs gap-1.5">
                  <Clock className="h-3.5 w-3.5" />
                  Pending
                  {pendingCount > 0 && (
                    <Badge variant="secondary" className="h-5 px-1.5 ml-1 text-[10px]">
                      {pendingCount}
                    </Badge>
                  )}
                </TabsTrigger>
                <TabsTrigger value="approved" className="text-xs gap-1.5">
                  <CheckCircle className="h-3.5 w-3.5" />
                  Approved
                </TabsTrigger>
                <TabsTrigger value="rejected" className="text-xs gap-1.5">
                  <XCircle className="h-3.5 w-3.5" />
                  Rejected
                </TabsTrigger>
                <TabsTrigger value="all" className="text-xs">
                  All
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          {/* Table */}
          <div className="p-4">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : filteredProfiles.length === 0 ? (
              <EmptyState 
                icon={<Users className="h-6 w-6" />} 
                title="No employees found"
                description={search || department ? "Try adjusting your filters" : "Add employees to get started"}
              />
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent border-border/60">
                      <TableHead className="text-xs font-medium text-muted-foreground">Employee</TableHead>
                      <TableHead className="text-xs font-medium text-muted-foreground">Department</TableHead>
                      <TableHead className="text-xs font-medium text-muted-foreground">Role</TableHead>
                      <TableHead className="text-xs font-medium text-muted-foreground">Status</TableHead>
                      <TableHead className="text-xs font-medium text-muted-foreground">Joined</TableHead>
                      <TableHead className="text-xs font-medium text-muted-foreground text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredProfiles.map(profile => (
                      <EmployeeRow
                        key={profile.id}
                        profile={profile}
                        isAdmin={isAdmin}
                        onApprove={() => approveEmployee(profile.id)}
                        onReject={() => rejectEmployee(profile.id)}
                        onUpdateRole={(role) => updateRole(profile.id, role)}
                      />
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
        </FloatingCard>
      </div>
    </DashboardLayout>
  );
}

function EmployeeRow({ profile, isAdmin, onApprove, onReject, onUpdateRole }: {
  profile: Profile;
  isAdmin: boolean;
  onApprove: () => void;
  onReject: () => void;
  onUpdateRole: (role: AppRole) => void;
}) {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleApprove = async () => { setLoading(true); await onApprove(); setLoading(false); };
  const handleReject = async () => { setLoading(true); await onReject(); setLoading(false); };

  const roleLabel = (role: string) => {
    switch (role) {
      case 'admin': return 'Admin';
      case 'hr_admin': return 'HR Admin';
      case 'store_incharge': return 'Store Incharge';
      default: return 'Employee';
    }
  };

  return (
    <TableRow className="border-border/60">
      <TableCell className="py-3">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center">
            <span className="text-sm font-medium text-primary">
              {profile.full_name.charAt(0).toUpperCase()}
            </span>
          </div>
          <div>
            <p className="font-medium text-sm text-foreground">{profile.full_name}</p>
            <p className="text-xs text-muted-foreground">{profile.email}</p>
          </div>
        </div>
      </TableCell>
      <TableCell className="py-3">
        {profile.department ? (
          <div className="flex items-center gap-1.5">
            <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="text-sm">{profile.department}</span>
          </div>
        ) : (
          <span className="text-sm text-muted-foreground">—</span>
        )}
      </TableCell>
      <TableCell className="py-3">
        {isAdmin && profile.status === 'approved' ? (
          <Select value={profile.roles?.[0] || 'employee'} onValueChange={(v) => onUpdateRole(v as AppRole)}>
            <SelectTrigger className="w-32 h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="employee">Employee</SelectItem>
              <SelectItem value="store_incharge">Store Incharge</SelectItem>
              <SelectItem value="hr_admin">HR Admin</SelectItem>
              <SelectItem value="admin">Admin</SelectItem>
            </SelectContent>
          </Select>
        ) : (
          <Badge variant="outline" className="text-xs font-normal">
            {roleLabel(profile.roles?.[0] || 'employee')}
          </Badge>
        )}
      </TableCell>
      <TableCell className="py-3">
        <StatusBadge status={profile.status || 'pending'} />
      </TableCell>
      <TableCell className="text-muted-foreground text-sm py-3">
        {format(new Date(profile.created_at), 'MMM d, yyyy')}
      </TableCell>
      <TableCell className="text-right py-3">
        <div className="flex justify-end gap-2">
          <Button 
            size="sm" 
            variant="ghost" 
            className="h-8 text-xs gap-1.5"
            onClick={() => navigate(`/employees/${profile.id}`)}
          >
            <Eye className="h-3.5 w-3.5" />
            View
          </Button>
          
          {profile.status === 'pending' && (
            <>
              <Button 
                size="sm" 
                className="h-8 text-xs gap-1.5" 
                onClick={handleApprove} 
                disabled={loading}
              >
                {loading ? <Loader2 className="h-3 w-3 animate-spin" /> : <CheckCircle className="h-3.5 w-3.5" />}
                Approve
              </Button>
              <Button 
                size="sm" 
                variant="outline" 
                className="h-8 text-xs gap-1.5" 
                onClick={handleReject} 
                disabled={loading}
              >
                <XCircle className="h-3.5 w-3.5" />
                Reject
              </Button>
            </>
          )}
          
          {profile.status === 'rejected' && (
            <Button 
              size="sm" 
              variant="outline" 
              className="h-8 text-xs gap-1.5" 
              onClick={handleApprove} 
              disabled={loading}
            >
              {loading ? <Loader2 className="h-3 w-3 animate-spin" /> : <CheckCircle className="h-3.5 w-3.5" />}
              Re-approve
            </Button>
          )}
        </div>
      </TableCell>
    </TableRow>
  );
}
