import { useState, useRef } from 'react';
import { useDocuments } from '@/hooks/useDocuments';
import type { Document } from '@/hooks/useDocuments';
import { useDocumentFolders } from '@/hooks/useDocumentFolders';
import { useAuth } from '@/hooks/useAuth';
import { DashboardLayout } from '@/components/DashboardLayout';
import { FolderManagement } from '@/components/documents/FolderManagement';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Search, Loader2, FolderOpen, Upload, FileText, CheckCircle, Eye, MoreVertical, FolderInput } from 'lucide-react';
import { format } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import JSZip from 'jszip';

const DOCUMENT_TYPES = [
  { value: 'aadhaar', label: 'Aadhaar / ID Proof' },
  { value: 'appointment_letter', label: 'Appointment Letter' },
  { value: 'education', label: 'Education Certificates' },
  { value: 'safety_training', label: 'Safety Training Docs' },
  { value: 'other', label: 'Other Documents' },
];

export default function Documents() {
  const { isAdmin, isHrAdmin } = useAuth();
  const { documents, loading, uploadDocument, verifyDocument, getDocumentUrl, refreshDocuments } = useDocuments();
  const { folders, loading: foldersLoading, createFolder, renameFolder, deleteFolder, isManagement } = useDocumentFolders();
  const [search, setSearch] = useState('');
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const { toast } = useToast();

  const filteredDocs = documents.filter(d => {
    const matchesSearch = 
      d.file_name.toLowerCase().includes(search.toLowerCase()) ||
      d.document_type.toLowerCase().includes(search.toLowerCase()) ||
      d.employee_name?.toLowerCase().includes(search.toLowerCase());
    
    const matchesFolder = selectedFolderId === null || d.folder_id === selectedFolderId;
    
    return matchesSearch && matchesFolder;
  });

  const handleView = async (filePath: string) => {
    const url = await getDocumentUrl(filePath);
    if (url) window.open(url, '_blank');
  };

  const handleMoveToFolder = async (documentId: string, folderId: string | null) => {
    try {
      const { error } = await supabase
        .from('documents')
        .update({ folder_id: folderId })
        .eq('id', documentId);

      if (error) throw error;

      toast({ 
        title: "Document Moved", 
        description: folderId 
          ? `Document moved to ${folders.find(f => f.id === folderId)?.name}` 
          : "Document moved to uncategorized"
      });
      await refreshDocuments();
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const handleDownloadFolder = async (folderId: string | null, folderName: string) => {
    const folderDocs = documents.filter(d => 
      folderId === null ? true : d.folder_id === folderId
    );
    
    if (folderDocs.length === 0) {
      toast({ title: "No Documents", description: "No documents in this folder to download", variant: "destructive" });
      return;
    }

    setIsDownloading(true);
    toast({ title: "Preparing Download", description: `Downloading ${folderDocs.length} documents...` });

    try {
      const zip = new JSZip();
      
      // Fetch all documents and add to zip
      const downloadPromises = folderDocs.map(async (doc) => {
        try {
          const url = await getDocumentUrl(doc.file_path);
          if (url) {
            const response = await fetch(url);
            if (response.ok) {
              const blob = await response.blob();
              zip.file(doc.file_name, blob);
            }
          }
        } catch (error) {
          console.error(`Failed to download ${doc.file_name}:`, error);
        }
      });

      await Promise.all(downloadPromises);

      // Generate and download zip
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const downloadUrl = URL.createObjectURL(zipBlob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = `${folderName.replace(/[^a-zA-Z0-9]/g, '_')}_documents.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(downloadUrl);

      toast({ title: "Download Complete", description: `Downloaded ${folderDocs.length} documents as zip` });
    } catch (error: any) {
      console.error('Download failed:', error);
      toast({ title: "Download Failed", description: error.message || "Failed to create zip file", variant: "destructive" });
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="p-6">
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Sidebar - Folder Management */}
          <div className="w-full lg:w-64 shrink-0">
            <Card className="sticky top-6">
              <CardContent className="p-4">
                <FolderManagement
                  folders={folders}
                  selectedFolderId={selectedFolderId}
                  onSelectFolder={setSelectedFolderId}
                  onCreateFolder={createFolder}
                  onRenameFolder={renameFolder}
                  onDeleteFolder={deleteFolder}
                  onDownloadFolder={handleDownloadFolder}
                  isDownloading={isDownloading}
                  isManagement={isManagement}
                  loading={foldersLoading}
                />
              </CardContent>
            </Card>
          </div>

          {/* Main Content */}
          <div className="flex-1 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h1 className="text-2xl font-display font-bold text-foreground">Document Management</h1>
                <p className="text-muted-foreground">
                  {isManagement ? 'View and verify employee documents' : 'Upload and manage your HR documents'}
                </p>
              </div>
              {!isManagement && (
                <UploadDialog 
                  onUpload={uploadDocument} 
                  folders={folders}
                  selectedFolderId={selectedFolderId}
                />
              )}
            </div>

            {/* Stats for employees */}
            {!isManagement && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Card>
                  <CardContent className="pt-6 flex items-center gap-3">
                    <FileText className="h-8 w-8 text-primary" />
                    <div>
                      <p className="text-2xl font-bold">{documents.length}</p>
                      <p className="text-sm text-muted-foreground">Total Documents</p>
                    </div>
                  </CardContent>
                </Card>
                <Card className="bg-success/10 border-success/20">
                  <CardContent className="pt-6 flex items-center gap-3">
                    <CheckCircle className="h-8 w-8 text-success" />
                    <div>
                      <p className="text-2xl font-bold text-success">{documents.filter(d => d.verified).length}</p>
                      <p className="text-sm text-muted-foreground">Verified</p>
                    </div>
                  </CardContent>
                </Card>
                <Card className="bg-warning/10 border-warning/20">
                  <CardContent className="pt-6 flex items-center gap-3">
                    <FolderOpen className="h-8 w-8 text-warning" />
                    <div>
                      <p className="text-2xl font-bold text-warning">{documents.filter(d => !d.verified).length}</p>
                      <p className="text-sm text-muted-foreground">Pending Verification</p>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            <Card>
              <CardHeader>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <CardTitle>
                      {selectedFolderId 
                        ? folders.find(f => f.id === selectedFolderId)?.name || 'Documents'
                        : 'All Documents'
                      }
                    </CardTitle>
                    <CardDescription>{filteredDocs.length} documents</CardDescription>
                  </div>
                  <div className="relative w-full sm:w-64">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input placeholder="Search documents..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                  </div>
                ) : filteredDocs.length === 0 ? (
                  <div className="text-center py-12">
                    <FolderOpen className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
                    <p className="text-muted-foreground">No documents found</p>
                    {!isManagement && <p className="text-sm text-muted-foreground mt-2">Upload your HR documents to get started</p>}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          {isManagement && <TableHead>Employee</TableHead>}
                          <TableHead>Document Type</TableHead>
                          <TableHead>File Name</TableHead>
                          <TableHead>Folder</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Uploaded</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredDocs.map(doc => (
                          <DocumentRow
                            key={doc.id}
                            document={doc}
                            folders={folders}
                            isManagement={isManagement}
                            onView={() => handleView(doc.file_path)}
                            onVerify={() => verifyDocument(doc.id)}
                            onMoveToFolder={(folderId) => handleMoveToFolder(doc.id, folderId)}
                          />
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

interface DocumentFolder {
  id: string;
  name: string;
  description: string | null;
  icon: string | null;
  display_order: number | null;
  created_at: string;
  document_count?: number;
}

function DocumentRow({ 
  document, 
  folders,
  isManagement, 
  onView, 
  onVerify,
  onMoveToFolder
}: { 
  document: Document; 
  folders: DocumentFolder[];
  isManagement: boolean; 
  onView: () => void; 
  onVerify: () => void;
  onMoveToFolder: (folderId: string | null) => void;
}) {
  const [loading, setLoading] = useState(false);
  const handleVerify = async () => { setLoading(true); await onVerify(); setLoading(false); };

  const typeLabel = DOCUMENT_TYPES.find(t => t.value === document.document_type)?.label || document.document_type;
  const folderName = document.folder_id 
    ? folders.find(f => f.id === document.folder_id)?.name || 'Unknown'
    : 'Uncategorized';

  return (
    <TableRow>
      {isManagement && <TableCell className="font-medium">{document.employee_name}</TableCell>}
      <TableCell><Badge variant="outline">{typeLabel}</Badge></TableCell>
      <TableCell className="font-medium">{document.file_name}</TableCell>
      <TableCell>
        <Badge variant="secondary" className="font-normal">
          <FolderOpen className="h-3 w-3 mr-1" />
          {folderName}
        </Badge>
      </TableCell>
      <TableCell>
        <Badge variant={document.verified ? 'default' : 'secondary'}>
          {document.verified ? 'Verified' : 'Pending'}
        </Badge>
      </TableCell>
      <TableCell className="text-muted-foreground">{format(new Date(document.created_at), 'PP')}</TableCell>
      <TableCell className="text-right">
        <div className="flex justify-end gap-1">
          <Button size="sm" variant="ghost" onClick={onView}>
            <Eye className="h-4 w-4 mr-1" /> View
          </Button>
          
          {isManagement && !document.verified && (
            <Button size="sm" onClick={handleVerify} disabled={loading}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <><CheckCircle className="h-4 w-4 mr-1" /> Verify</>}
            </Button>
          )}

          {isManagement && folders.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm" variant="ghost">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <div className="px-2 py-1.5 text-xs font-medium text-muted-foreground">Move to folder</div>
                <DropdownMenuSeparator />
                <DropdownMenuItem 
                  onClick={() => onMoveToFolder(null)}
                  className={!document.folder_id ? 'bg-muted' : ''}
                >
                  <FolderOpen className="h-4 w-4 mr-2" /> Uncategorized
                </DropdownMenuItem>
                {folders.map(folder => (
                  <DropdownMenuItem 
                    key={folder.id}
                    onClick={() => onMoveToFolder(folder.id)}
                    className={document.folder_id === folder.id ? 'bg-muted' : ''}
                  >
                    <FolderInput className="h-4 w-4 mr-2" /> {folder.name}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </TableCell>
    </TableRow>
  );
}

function UploadDialog({ 
  onUpload, 
  folders,
  selectedFolderId
}: { 
  onUpload: (file: File, type: string, folderId?: string) => Promise<{ error: Error | null }>; 
  folders: DocumentFolder[];
  selectedFolderId: string | null;
}) {
  const [open, setOpen] = useState(false);
  const [documentType, setDocumentType] = useState('');
  const [folderId, setFolderId] = useState<string>(selectedFolderId || '');
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = async () => {
    if (!file || !documentType) return;
    setLoading(true);
    const actualFolderId = folderId === 'uncategorized' ? undefined : folderId || undefined;
    const { error } = await onUpload(file, documentType, actualFolderId);
    setLoading(false);
    if (!error) { 
      setOpen(false); 
      setDocumentType(''); 
      setFolderId('');
      setFile(null); 
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button><Upload className="h-4 w-4 mr-2" /> Upload Document</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Upload Document</DialogTitle>
          <DialogDescription>Upload HR onboarding documents (PDF, Image)</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Document Type</Label>
            <Select value={documentType} onValueChange={setDocumentType}>
              <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
              <SelectContent>
                {DOCUMENT_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          
          {folders.length > 0 && (
            <div className="space-y-2">
              <Label>Folder (Optional)</Label>
              <Select value={folderId} onValueChange={setFolderId}>
                <SelectTrigger><SelectValue placeholder="Select folder" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="uncategorized">Uncategorized</SelectItem>
                  {folders.map(f => <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-2">
            <Label>File</Label>
            <input type="file" ref={fileInputRef} className="hidden" accept=".pdf,.jpg,.jpeg,.png" onChange={e => setFile(e.target.files?.[0] || null)} />
            <div className="border-2 border-dashed border-border rounded-lg p-6 text-center cursor-pointer hover:border-primary transition-colors" onClick={() => fileInputRef.current?.click()}>
              {file ? (
                <div className="flex items-center justify-center gap-2">
                  <FileText className="h-5 w-5 text-primary" />
                  <span className="font-medium">{file.name}</span>
                  <span className="text-muted-foreground text-sm">({(file.size / 1024).toFixed(1)} KB)</span>
                </div>
              ) : (
                <>
                  <Upload className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                  <p className="text-sm text-muted-foreground">Click to upload or drag and drop</p>
                  <p className="text-xs text-muted-foreground">PDF, JPG, PNG up to 10MB</p>
                </>
              )}
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={loading || !file || !documentType}>
            {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Upload
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
