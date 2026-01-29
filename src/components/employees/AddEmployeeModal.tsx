import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useDocumentFolders } from '@/hooks/useDocumentFolders';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { UserPlus, Loader2, Upload, FileText, X, Folder, CheckCircle } from 'lucide-react';

interface DocumentUpload {
  folderId: string;
  file: File;
}

interface AddEmployeeModalProps {
  onSuccess: () => void;
}

const DEPARTMENTS = [
  'Production',
  'Quality Control',
  'Research & Development',
  'Human Resources',
  'Administration',
  'Warehouse',
  'Maintenance',
  'Safety',
];

export function AddEmployeeModal({ onSuccess }: AddEmployeeModalProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState('details');
  const { toast } = useToast();
  const { folders } = useDocumentFolders();

  // Form state
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    phone: '',
    department: '',
    employee_id: '',
    aadhaar: '',
    pan: '',
  });

  // Document uploads per folder
  const [documentUploads, setDocumentUploads] = useState<Record<string, File | null>>({});
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleFileSelect = (folderId: string, file: File | null) => {
    setDocumentUploads(prev => ({ ...prev, [folderId]: file }));
  };

  const removeFile = (folderId: string) => {
    setDocumentUploads(prev => ({ ...prev, [folderId]: null }));
  };

  const handleSubmit = async () => {
    if (!formData.full_name || !formData.email) {
      toast({ title: "Error", description: "Name and Email are required", variant: "destructive" });
      return;
    }

    setLoading(true);

    try {
      // Create auth user with temporary password
      const tempPassword = `Temp${Math.random().toString(36).slice(2, 10)}!`;
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: formData.email,
        password: tempPassword,
        options: {
          data: {
            full_name: formData.full_name,
            department: formData.department,
            phone: formData.phone,
          }
        }
      });

      if (authError) throw authError;
      if (!authData.user) throw new Error('Failed to create user');

      const userId = authData.user.id;

      // Update profile with additional info
      await supabase.from('profiles').update({
        department: formData.department,
        phone: formData.phone,
        status: 'approved' // Auto-approve when added by HR
      }).eq('id', userId);

      // Assign employee role
      await supabase.from('user_roles').insert([{
        user_id: userId,
        role: 'employee'
      }]);

      // Upload documents
      const documentsToUpload = Object.entries(documentUploads).filter(([_, file]) => file !== null);
      
      for (const [folderId, file] of documentsToUpload) {
        if (!file) continue;
        
        const filePath = `${userId}/${Date.now()}_${file.name}`;
        const { error: uploadError } = await supabase.storage.from('documents').upload(filePath, file);
        
        if (!uploadError) {
          const folder = folders.find(f => f.id === folderId);
          await supabase.from('documents').insert([{
            employee_id: userId,
            document_type: folder?.name || 'other',
            file_name: file.name,
            file_path: filePath,
            file_size: file.size,
            folder_id: folderId
          }]);
        }
      }

      toast({ 
        title: "Employee Added", 
        description: `${formData.full_name} has been added successfully. A verification email has been sent.` 
      });

      // Reset form
      setFormData({ full_name: '', email: '', phone: '', department: '', employee_id: '', aadhaar: '', pan: '' });
      setDocumentUploads({});
      setOpen(false);
      setTab('details');
      onSuccess();

    } catch (error: any) {
      console.error('Error adding employee:', error);
      toast({ 
        title: "Error", 
        description: error.message || "Failed to add employee", 
        variant: "destructive" 
      });
    } finally {
      setLoading(false);
    }
  };

  const uploadedCount = Object.values(documentUploads).filter(f => f !== null).length;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2">
          <UserPlus className="h-4 w-4" />
          Add Employee
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[85vh] p-0">
        <DialogHeader className="px-6 pt-6 pb-2">
          <DialogTitle>Add New Employee</DialogTitle>
          <DialogDescription>
            Enter employee details and upload required documents
          </DialogDescription>
        </DialogHeader>

        <Tabs value={tab} onValueChange={setTab} className="flex-1">
          <div className="px-6">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="details" className="gap-2">
                <UserPlus className="h-4 w-4" />
                Personal Details
              </TabsTrigger>
              <TabsTrigger value="documents" className="gap-2">
                <Folder className="h-4 w-4" />
                Documents
                {uploadedCount > 0 && (
                  <span className="ml-1 bg-primary text-primary-foreground text-xs rounded-full px-1.5">
                    {uploadedCount}
                  </span>
                )}
              </TabsTrigger>
            </TabsList>
          </div>

          <ScrollArea className="h-[400px] px-6 py-4">
            <TabsContent value="details" className="mt-0 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="full_name">Full Name *</Label>
                  <Input
                    id="full_name"
                    placeholder="John Doe"
                    value={formData.full_name}
                    onChange={(e) => handleInputChange('full_name', e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email Address *</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="john@company.com"
                    value={formData.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input
                    id="phone"
                    placeholder="+91 98765 43210"
                    value={formData.phone}
                    onChange={(e) => handleInputChange('phone', e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="employee_id">Employee ID</Label>
                  <Input
                    id="employee_id"
                    placeholder="EMP001"
                    value={formData.employee_id}
                    onChange={(e) => handleInputChange('employee_id', e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="department">Department</Label>
                <Select value={formData.department} onValueChange={(v) => handleInputChange('department', v)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select department" />
                  </SelectTrigger>
                  <SelectContent>
                    {DEPARTMENTS.map(dept => (
                      <SelectItem key={dept} value={dept}>{dept}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="aadhaar">Aadhaar Number</Label>
                  <Input
                    id="aadhaar"
                    placeholder="XXXX XXXX XXXX"
                    value={formData.aadhaar}
                    onChange={(e) => handleInputChange('aadhaar', e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="pan">PAN Number</Label>
                  <Input
                    id="pan"
                    placeholder="ABCDE1234F"
                    value={formData.pan}
                    onChange={(e) => handleInputChange('pan', e.target.value)}
                  />
                </div>
              </div>
            </TabsContent>

            <TabsContent value="documents" className="mt-0 space-y-3">
              <p className="text-sm text-muted-foreground mb-4">
                Upload documents into their respective folders. These will be available in the HR Documents section.
              </p>
              
              {folders.map(folder => (
                <div 
                  key={folder.id}
                  className="border border-border rounded-lg p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Folder className="h-4 w-4 text-primary" />
                      <span className="font-medium text-sm">{folder.name}</span>
                    </div>
                    {documentUploads[folder.id] && (
                      <CheckCircle className="h-4 w-4 text-success" />
                    )}
                  </div>
                  
                  {folder.description && (
                    <p className="text-xs text-muted-foreground">{folder.description}</p>
                  )}

                  <input
                    type="file"
                    ref={(el) => { fileInputRefs.current[folder.id] = el; }}
                    className="hidden"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={(e) => handleFileSelect(folder.id, e.target.files?.[0] || null)}
                  />

                  {documentUploads[folder.id] ? (
                    <div className="flex items-center justify-between bg-muted/50 rounded-md px-3 py-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText className="h-4 w-4 text-primary flex-shrink-0" />
                        <span className="text-sm truncate">{documentUploads[folder.id]?.name}</span>
                        <span className="text-xs text-muted-foreground flex-shrink-0">
                          ({((documentUploads[folder.id]?.size || 0) / 1024).toFixed(1)} KB)
                        </span>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 flex-shrink-0"
                        onClick={() => removeFile(folder.id)}
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full gap-2"
                      onClick={() => fileInputRefs.current[folder.id]?.click()}
                    >
                      <Upload className="h-3 w-3" />
                      Upload File
                    </Button>
                  )}
                </div>
              ))}
            </TabsContent>
          </ScrollArea>
        </Tabs>

        <DialogFooter className="px-6 py-4 border-t border-border">
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={loading}>
            {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Add Employee
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
