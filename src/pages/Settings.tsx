import { useState } from 'react';
import { DashboardLayout } from '@/components/DashboardLayout';
import { PageHeader, FloatingCard, EmptyState } from '@/components/enterprise';
import { useDepartments, Department } from '@/hooks/useDepartments';
import { useProfiles, Profile } from '@/hooks/useProfiles';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Building2, Plus, Pencil, Trash2, Loader2, Shield, Users } from 'lucide-react';
import { Navigate } from 'react-router-dom';
import { Database } from '@/integrations/supabase/types';

type AppRole = Database['public']['Enums']['app_role'];

const ROLE_LABELS: Record<AppRole, string> = {
  admin: 'Admin',
  hr_admin: 'HR Admin',
  store_incharge: 'Store Incharge',
  employee: 'Employee',
};

const ROLE_COLORS: Record<AppRole, string> = {
  admin: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
  hr_admin: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400',
  store_incharge: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
  employee: 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400',
};

export default function Settings() {
  const { isAdmin, isHrAdmin } = useAuth();
  const { departments, loading, createDepartment, updateDepartment, deleteDepartment, toggleDepartmentActive } = useDepartments();
  const { profiles, loading: profilesLoading, updateRole } = useProfiles();
  
  const [activeTab, setActiveTab] = useState('departments');
  const [createOpen, setCreateOpen] = useState(false);
  const [editDept, setEditDept] = useState<Department | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [roleChangeUser, setRoleChangeUser] = useState<Profile | null>(null);
  const [selectedRole, setSelectedRole] = useState<AppRole>('employee');
  const [roleLoading, setRoleLoading] = useState(false);

  // Redirect non-admins
  if (!isAdmin && !isHrAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <PageHeader
          title="Settings"
          description="Manage system configuration and preferences"
        />

        <FloatingCard className="overflow-hidden">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <div className="px-5 py-3 border-b border-border/60">
              <TabsList className="h-10 bg-muted/50">
                <TabsTrigger value="departments" className="gap-2 text-sm">
                  <Building2 className="h-4 w-4" />
                  Departments
                </TabsTrigger>
                <TabsTrigger value="roles" className="gap-2 text-sm">
                  <Users className="h-4 w-4" />
                  User Roles
                </TabsTrigger>
                <TabsTrigger value="security" className="gap-2 text-sm">
                  <Shield className="h-4 w-4" />
                  Security
                </TabsTrigger>
              </TabsList>
            </div>

            <div className="p-5">
              <TabsContent value="departments" className="mt-0">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-semibold">Department Management</h3>
                      <p className="text-sm text-muted-foreground">
                        Manage the list of departments available during employee registration
                      </p>
                    </div>
                    <CreateDepartmentDialog
                      open={createOpen}
                      onOpenChange={setCreateOpen}
                      onSubmit={createDepartment}
                    />
                  </div>

                  {loading ? (
                    <div className="flex items-center justify-center py-12">
                      <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                    </div>
                  ) : departments.length === 0 ? (
                    <EmptyState
                      icon={<Building2 className="h-6 w-6" />}
                      title="No departments"
                      description="Create your first department to get started"
                    />
                  ) : (
                    <div className="border rounded-lg overflow-hidden">
                      <Table>
                        <TableHeader>
                          <TableRow className="border-border/60">
                            <TableHead className="text-xs">Name</TableHead>
                            <TableHead className="text-xs">Code</TableHead>
                            <TableHead className="text-xs">Description</TableHead>
                            <TableHead className="text-xs">Status</TableHead>
                            <TableHead className="text-xs text-right">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {departments.map(dept => (
                            <TableRow key={dept.id} className="border-border/60">
                              <TableCell className="font-medium">{dept.name}</TableCell>
                              <TableCell>
                                <Badge variant="outline" className="text-xs font-mono">
                                  {dept.code}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate">
                                {dept.description || '—'}
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center gap-2">
                                  <Switch
                                    checked={dept.is_active}
                                    onCheckedChange={(checked) => toggleDepartmentActive(dept.id, checked)}
                                  />
                                  <span className="text-xs text-muted-foreground">
                                    {dept.is_active ? 'Active' : 'Inactive'}
                                  </span>
                                </div>
                              </TableCell>
                              <TableCell className="text-right">
                                <div className="flex items-center justify-end gap-1">
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-8 w-8 p-0"
                                    onClick={() => setEditDept(dept)}
                                  >
                                    <Pencil className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                                    onClick={() => setDeleteId(dept.id)}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="roles" className="mt-0">
                <div className="space-y-4">
                  <div>
                    <h3 className="text-lg font-semibold">User Role Management</h3>
                    <p className="text-sm text-muted-foreground">
                      Assign and manage roles for approved users
                    </p>
                  </div>

                  {profilesLoading ? (
                    <div className="flex items-center justify-center py-12">
                      <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                    </div>
                  ) : profiles.filter(p => p.status === 'approved').length === 0 ? (
                    <EmptyState
                      icon={<Users className="h-6 w-6" />}
                      title="No approved users"
                      description="There are no approved users to manage roles for"
                    />
                  ) : (
                    <div className="border rounded-lg overflow-hidden">
                      <Table>
                        <TableHeader>
                          <TableRow className="border-border/60">
                            <TableHead className="text-xs">Name</TableHead>
                            <TableHead className="text-xs">Email</TableHead>
                            <TableHead className="text-xs">Department</TableHead>
                            <TableHead className="text-xs">Current Roles</TableHead>
                            <TableHead className="text-xs text-right">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {profiles
                            .filter(p => p.status === 'approved')
                            .map(profile => (
                              <TableRow key={profile.id} className="border-border/60">
                                <TableCell className="font-medium">{profile.full_name}</TableCell>
                                <TableCell className="text-sm text-muted-foreground">
                                  {profile.email}
                                </TableCell>
                                <TableCell>
                                  {profile.department ? (
                                    <Badge variant="outline" className="text-xs">
                                      {profile.department}
                                    </Badge>
                                  ) : (
                                    <span className="text-muted-foreground">—</span>
                                  )}
                                </TableCell>
                                <TableCell>
                                  <div className="flex flex-wrap gap-1">
                                    {profile.roles && profile.roles.length > 0 ? (
                                      profile.roles.map(role => (
                                        <Badge
                                          key={role}
                                          className={`text-xs ${ROLE_COLORS[role]}`}
                                        >
                                          {ROLE_LABELS[role]}
                                        </Badge>
                                      ))
                                    ) : (
                                      <span className="text-muted-foreground text-sm">No role</span>
                                    )}
                                  </div>
                                </TableCell>
                                <TableCell className="text-right">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => {
                                      setRoleChangeUser(profile);
                                      setSelectedRole(profile.roles?.[0] || 'employee');
                                    }}
                                  >
                                    Change Role
                                  </Button>
                                </TableCell>
                              </TableRow>
                            ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="security" className="mt-0">
                <div className="space-y-4">
                  <div>
                    <h3 className="text-lg font-semibold">Security Settings</h3>
                    <p className="text-sm text-muted-foreground">
                      Configure security options for your organization
                    </p>
                  </div>
                  <EmptyState
                    icon={<Shield className="h-6 w-6" />}
                    title="Coming Soon"
                    description="Security settings will be available in a future update"
                  />
                </div>
              </TabsContent>
            </div>
          </Tabs>
        </FloatingCard>
      </div>

      {/* Edit Department Dialog */}
      {editDept && (
        <EditDepartmentDialog
          department={editDept}
          open={!!editDept}
          onOpenChange={(open) => !open && setEditDept(null)}
          onSubmit={updateDepartment}
        />
      )}

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Department?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete this department. Employees assigned to this department will keep their current assignment.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={async () => {
                if (deleteId) {
                  await deleteDepartment(deleteId);
                  setDeleteId(null);
                }
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Role Change Dialog */}
      <Dialog open={!!roleChangeUser} onOpenChange={(open) => !open && setRoleChangeUser(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change User Role</DialogTitle>
            <DialogDescription>
              Update the role for {roleChangeUser?.full_name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Current Role</Label>
              <div className="flex flex-wrap gap-1">
                {roleChangeUser?.roles?.map(role => (
                  <Badge key={role} className={ROLE_COLORS[role]}>
                    {ROLE_LABELS[role]}
                  </Badge>
                )) || <span className="text-muted-foreground">No role assigned</span>}
              </div>
            </div>
            <div className="space-y-2">
              <Label>New Role</Label>
              <Select value={selectedRole} onValueChange={(v) => setSelectedRole(v as AppRole)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="hr_admin">HR Admin</SelectItem>
                  <SelectItem value="store_incharge">Store Incharge</SelectItem>
                  <SelectItem value="employee">Employee</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                This will replace all existing roles with the selected role
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRoleChangeUser(null)}>Cancel</Button>
            <Button
              onClick={async () => {
                if (roleChangeUser) {
                  setRoleLoading(true);
                  await updateRole(roleChangeUser.id, selectedRole, roleChangeUser.full_name);
                  setRoleLoading(false);
                  setRoleChangeUser(null);
                }
              }}
              disabled={roleLoading}
            >
              {roleLoading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Update Role
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}

function CreateDepartmentDialog({
  open,
  onOpenChange,
  onSubmit
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (name: string, code: string, description?: string) => Promise<{ error: Error | null }>;
}) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);

  const handleNameChange = (value: string) => {
    setName(value);
    // Auto-generate code from name
    setCode(value.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''));
  };

  const handleSubmit = async () => {
    if (!name.trim() || !code.trim()) return;
    setLoading(true);
    const { error } = await onSubmit(name.trim(), code.trim(), description.trim() || undefined);
    setLoading(false);
    if (!error) {
      setName('');
      setCode('');
      setDescription('');
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button size="sm" className="gap-2">
          <Plus className="h-4 w-4" />
          Add Department
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Department</DialogTitle>
          <DialogDescription>
            Create a new department for employee registration
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Department Name</Label>
            <Input
              placeholder="e.g., Marketing"
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label>Code</Label>
            <Input
              placeholder="e.g., marketing"
              value={code}
              onChange={(e) => setCode(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
              className="font-mono"
            />
            <p className="text-xs text-muted-foreground">
              Unique identifier used internally
            </p>
          </div>
          <div className="space-y-2">
            <Label>Description (Optional)</Label>
            <Textarea
              placeholder="Brief description of this department"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={loading || !name.trim() || !code.trim()}>
            {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Create
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function EditDepartmentDialog({
  department,
  open,
  onOpenChange,
  onSubmit
}: {
  department: Department;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (id: string, updates: Partial<Pick<Department, 'name' | 'code' | 'description'>>) => Promise<{ error: Error | null }>;
}) {
  const [name, setName] = useState(department.name);
  const [code, setCode] = useState(department.code);
  const [description, setDescription] = useState(department.description || '');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!name.trim() || !code.trim()) return;
    setLoading(true);
    const { error } = await onSubmit(department.id, {
      name: name.trim(),
      code: code.trim(),
      description: description.trim() || null
    });
    setLoading(false);
    if (!error) {
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit Department</DialogTitle>
          <DialogDescription>
            Update department details
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Department Name</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label>Code</Label>
            <Input
              value={code}
              onChange={(e) => setCode(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
              className="font-mono"
            />
          </div>
          <div className="space-y-2">
            <Label>Description (Optional)</Label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={loading || !name.trim() || !code.trim()}>
            {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Save Changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
