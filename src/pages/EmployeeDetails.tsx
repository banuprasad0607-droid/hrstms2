import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useEmployeeDetails, EmployeeDocument } from '@/hooks/useEmployeeDetails';
import { useAuth } from '@/hooks/useAuth';
import { DashboardLayout } from '@/components/DashboardLayout';
import { PageHeader, FloatingCard, StatusBadge, EmptyState } from '@/components/enterprise';
import { DocumentPreviewModal } from '@/components/documents/DocumentPreviewModal';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import {
  ArrowLeft, User, FileText, Calendar, Beaker, Loader2, Building2,
  Mail, Phone, Clock, CheckCircle, XCircle, Eye, Download,
  CalendarDays, AlertCircle, Folder, FolderOpen, ChevronDown
} from 'lucide-react';
import { format } from 'date-fns';

export default function EmployeeDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isAdmin, isHrAdmin } = useAuth();
  const { profile, documents, leaveRequests, solventRequests, loading, getDocumentUrl } = useEmployeeDetails(id);
  const [activeTab, setActiveTab] = useState('personal');
  const [openFolders, setOpenFolders] = useState<Set<string>>(new Set(['uncategorized']));
  const [previewDoc, setPreviewDoc] = useState<EmployeeDocument | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  const handlePreviewDocument = async (doc: EmployeeDocument) => {
    setPreviewDoc(doc);
    setPreviewOpen(true);
    const url = await getDocumentUrl(doc.file_path);
    setPreviewUrl(url || null);
  };

  const handleDownloadDocument = async (filePath: string, fileName: string) => {
    try {
      const url = await getDocumentUrl(filePath); // Get URL without download header
      if (!url) return;

      // Fetch the file as a blob to force download
      const response = await fetch(url);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);

      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();

      // Cleanup
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch (error) {
      console.error('Download failed:', error);
    }
  };

  // Group documents by folder
  const documentsByFolder = documents.reduce((acc, doc) => {
    const folderId = doc.folder_id || 'uncategorized';
    const folderName = doc.folder_name || 'Uncategorized';
    if (!acc[folderId]) {
      acc[folderId] = { name: folderName, documents: [] };
    }
    acc[folderId].documents.push(doc);
    return acc;
  }, {} as Record<string, { name: string; documents: typeof documents }>);

  const toggleFolder = (folderId: string) => {
    setOpenFolders(prev => {
      const next = new Set(prev);
      if (next.has(folderId)) {
        next.delete(folderId);
      } else {
        next.add(folderId);
      }
      return next;
    });
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </DashboardLayout>
    );
  }

  if (!profile) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
          <AlertCircle className="h-12 w-12 text-muted-foreground" />
          <h2 className="text-lg font-semibold">Employee not found</h2>
          <Button variant="outline" onClick={() => navigate('/employees')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Employees
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  const roleLabel = (role: string) => {
    switch (role) {
      case 'admin': return 'Admin';
      case 'hr_admin': return 'HR Admin';
      case 'store_incharge': return 'Store Incharge';
      default: return 'Employee';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved': return <CheckCircle className="h-4 w-4 text-success" />;
      case 'rejected': return <XCircle className="h-4 w-4 text-destructive" />;
      default: return <Clock className="h-4 w-4 text-warning" />;
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <PageHeader
          title="Employee Details"
          description="View comprehensive employee information"
          actions={
            <Button variant="outline" onClick={() => navigate('/employees')}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Employees
            </Button>
          }
        />

        {/* Profile Header Card */}
        <FloatingCard className="p-6">
          <div className="flex flex-col sm:flex-row gap-6">
            <Avatar className="h-20 w-20 text-2xl">
              <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                {profile.full_name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>

            <div className="flex-1 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                <h2 className="text-xl font-semibold text-foreground">{profile.full_name}</h2>
                <div className="flex items-center gap-2">
                  <StatusBadge status={profile.status} />
                  {profile.roles.map(role => (
                    <Badge key={role} variant="outline" className="text-xs">
                      {roleLabel(role)}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Mail className="h-4 w-4" />
                  <span>{profile.email}</span>
                </div>
                {profile.phone && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Phone className="h-4 w-4" />
                    <span>{profile.phone}</span>
                  </div>
                )}
                {profile.department && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Building2 className="h-4 w-4" />
                    <span>{profile.department}</span>
                  </div>
                )}
              </div>

              <div className="text-xs text-muted-foreground">
                Joined {format(new Date(profile.created_at), 'MMMM d, yyyy')}
              </div>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-3 gap-4 sm:gap-6">
              <div className="text-center">
                <p className="text-2xl font-semibold text-foreground">{documents.length}</p>
                <p className="text-xs text-muted-foreground">Documents</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-semibold text-foreground">{leaveRequests.length}</p>
                <p className="text-xs text-muted-foreground">Leave Requests</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-semibold text-foreground">{solventRequests.length}</p>
                <p className="text-xs text-muted-foreground">Solvent Requests</p>
              </div>
            </div>
          </div>
        </FloatingCard>

        {/* Tabs Content */}
        <FloatingCard className="overflow-hidden">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <div className="px-5 py-3 border-b border-border/60">
              <TabsList className="h-10 bg-muted/50">
                <TabsTrigger value="personal" className="gap-2 text-sm">
                  <User className="h-4 w-4" />
                  Personal Info
                </TabsTrigger>
                <TabsTrigger value="documents" className="gap-2 text-sm">
                  <FileText className="h-4 w-4" />
                  Documents
                  <Badge variant="secondary" className="h-5 px-1.5 text-[10px]">
                    {documents.length}
                  </Badge>
                </TabsTrigger>
                <TabsTrigger value="leave" className="gap-2 text-sm">
                  <Calendar className="h-4 w-4" />
                  Leave History
                  <Badge variant="secondary" className="h-5 px-1.5 text-[10px]">
                    {leaveRequests.length}
                  </Badge>
                </TabsTrigger>
                <TabsTrigger value="solvents" className="gap-2 text-sm">
                  <Beaker className="h-4 w-4" />
                  Solvent Requests
                  <Badge variant="secondary" className="h-5 px-1.5 text-[10px]">
                    {solventRequests.length}
                  </Badge>
                </TabsTrigger>
              </TabsList>
            </div>

            <div className="p-5">
              {/* Personal Info Tab */}
              <TabsContent value="personal" className="mt-0">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                      <User className="h-4 w-4 text-primary" />
                      Basic Information
                    </h3>
                    <div className="space-y-3">
                      <InfoRow label="Full Name" value={profile.full_name} />
                      <InfoRow label="Email" value={profile.email} />
                      <InfoRow label="Phone" value={profile.phone || '—'} />
                      <InfoRow label="Department" value={profile.department || '—'} />
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                      <Building2 className="h-4 w-4 text-primary" />
                      Employment Details
                    </h3>
                    <div className="space-y-3">
                      <InfoRow label="Status" value={<StatusBadge status={profile.status} />} />
                      <InfoRow
                        label="Role"
                        value={
                          <div className="flex gap-1">
                            {profile.roles.map(r => (
                              <Badge key={r} variant="outline" className="text-xs">{roleLabel(r)}</Badge>
                            ))}
                          </div>
                        }
                      />
                      <InfoRow label="Join Date" value={format(new Date(profile.created_at), 'MMMM d, yyyy')} />
                      {profile.updated_at && (
                        <InfoRow label="Last Updated" value={format(new Date(profile.updated_at), 'MMMM d, yyyy')} />
                      )}
                    </div>
                  </div>
                </div>
              </TabsContent>

              {/* Documents Tab */}
              <TabsContent value="documents" className="mt-0">
                {documents.length === 0 ? (
                  <EmptyState
                    icon={<FileText className="h-6 w-6" />}
                    title="No documents uploaded"
                    description="This employee has not uploaded any documents yet"
                  />
                ) : (
                  <div className="space-y-3">
                    {Object.entries(documentsByFolder).map(([folderId, { name, documents: folderDocs }]) => (
                      <Collapsible
                        key={folderId}
                        open={openFolders.has(folderId)}
                        onOpenChange={() => toggleFolder(folderId)}
                      >
                        <CollapsibleTrigger className="w-full">
                          <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 hover:bg-muted/80 transition-colors cursor-pointer">
                            {openFolders.has(folderId) ? (
                              <FolderOpen className="h-5 w-5 text-primary" />
                            ) : (
                              <Folder className="h-5 w-5 text-muted-foreground" />
                            )}
                            <span className="font-medium text-sm flex-1 text-left">{name}</span>
                            <Badge variant="secondary" className="text-xs">
                              {folderDocs.length} {folderDocs.length === 1 ? 'file' : 'files'}
                            </Badge>
                            <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${openFolders.has(folderId) ? 'rotate-180' : ''}`} />
                          </div>
                        </CollapsibleTrigger>
                        <CollapsibleContent>
                          <div className="mt-2 border rounded-lg overflow-hidden">
                            <Table>
                              <TableHeader>
                                <TableRow className="border-border/60">
                                  <TableHead className="text-xs">Document Type</TableHead>
                                  <TableHead className="text-xs">File Name</TableHead>
                                  <TableHead className="text-xs">Size</TableHead>
                                  <TableHead className="text-xs">Status</TableHead>
                                  <TableHead className="text-xs">Uploaded</TableHead>
                                  <TableHead className="text-xs text-right">Actions</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {folderDocs.map(doc => (
                                  <TableRow key={doc.id} className="border-border/60">
                                    <TableCell>
                                      <Badge variant="outline" className="text-xs">{doc.document_type}</Badge>
                                    </TableCell>
                                    <TableCell className="font-medium text-sm">{doc.file_name}</TableCell>
                                    <TableCell className="text-sm text-muted-foreground">
                                      {doc.file_size ? `${(doc.file_size / 1024).toFixed(1)} KB` : '—'}
                                    </TableCell>
                                    <TableCell>
                                      <Badge variant={doc.verified ? 'default' : 'secondary'} className="text-xs">
                                        {doc.verified ? 'Verified' : 'Pending'}
                                      </Badge>
                                    </TableCell>
                                    <TableCell className="text-sm text-muted-foreground">
                                      {format(new Date(doc.created_at), 'MMM d, yyyy')}
                                    </TableCell>
                                    <TableCell className="text-right">
                                      <div className="flex items-center justify-end gap-1">
                                        <Button
                                          size="sm"
                                          variant="ghost"
                                          className="h-8 gap-1.5"
                                          onClick={() => handlePreviewDocument(doc)}
                                        >
                                          <Eye className="h-3.5 w-3.5" />
                                          View
                                        </Button>
                                        <Button
                                          size="sm"
                                          variant="ghost"
                                          className="h-8 gap-1.5"
                                          onClick={() => handleDownloadDocument(doc.file_path, doc.file_name)}
                                        >
                                          <Download className="h-3.5 w-3.5" />
                                          Download
                                        </Button>
                                      </div>
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                        </CollapsibleContent>
                      </Collapsible>
                    ))}
                  </div>
                )}
              </TabsContent>

              {/* Leave History Tab */}
              <TabsContent value="leave" className="mt-0">
                {leaveRequests.length === 0 ? (
                  <EmptyState
                    icon={<Calendar className="h-6 w-6" />}
                    title="No leave requests"
                    description="This employee has not submitted any leave requests"
                  />
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow className="border-border/60">
                        <TableHead className="text-xs">Leave Type</TableHead>
                        <TableHead className="text-xs">Duration</TableHead>
                        <TableHead className="text-xs">Days</TableHead>
                        <TableHead className="text-xs">Reason</TableHead>
                        <TableHead className="text-xs">Status</TableHead>
                        <TableHead className="text-xs">Requested</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {leaveRequests.map(req => (
                        <TableRow key={req.id} className="border-border/60">
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <div
                                className="h-2 w-2 rounded-full"
                                style={{ backgroundColor: req.leave_type?.color || '#3B82F6' }}
                              />
                              <span className="text-sm font-medium">{req.leave_type?.name || 'Unknown'}</span>
                            </div>
                          </TableCell>
                          <TableCell className="text-sm">
                            <div className="flex items-center gap-1.5">
                              <CalendarDays className="h-3.5 w-3.5 text-muted-foreground" />
                              {format(new Date(req.from_date), 'MMM d')} - {format(new Date(req.to_date), 'MMM d, yyyy')}
                            </div>
                          </TableCell>
                          <TableCell className="text-sm font-medium">{req.total_days}</TableCell>
                          <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate">
                            {req.reason}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1.5">
                              {getStatusIcon(req.status)}
                              <span className="text-sm capitalize">{req.status}</span>
                            </div>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {format(new Date(req.created_at), 'MMM d, yyyy')}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </TabsContent>

              {/* Solvent Requests Tab */}
              <TabsContent value="solvents" className="mt-0">
                {solventRequests.length === 0 ? (
                  <EmptyState
                    icon={<Beaker className="h-6 w-6" />}
                    title="No solvent requests"
                    description="This employee has not submitted any solvent requests"
                  />
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow className="border-border/60">
                        <TableHead className="text-xs">Solvent</TableHead>
                        <TableHead className="text-xs">Quantity</TableHead>
                        <TableHead className="text-xs">Purpose</TableHead>
                        <TableHead className="text-xs">Status</TableHead>
                        <TableHead className="text-xs">Requested</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {solventRequests.map(req => (
                        <TableRow key={req.id} className="border-border/60">
                          <TableCell>
                            <div>
                              <p className="text-sm font-medium">{req.solvent_name}</p>
                              <p className="text-xs text-muted-foreground">{req.solvent_code}</p>
                            </div>
                          </TableCell>
                          <TableCell className="text-sm font-medium">
                            {req.requested_quantity} {req.solvent_unit}
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate">
                            {req.purpose}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1.5">
                              {getStatusIcon(req.status)}
                              <span className="text-sm capitalize">{req.status}</span>
                            </div>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {format(new Date(req.created_at), 'MMM d, yyyy')}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </TabsContent>
            </div>
          </Tabs>
        </FloatingCard>

        {/* Document Preview Modal */}
        <DocumentPreviewModal
          open={previewOpen}
          onOpenChange={(open) => {
            setPreviewOpen(open);
            if (!open) {
              setPreviewDoc(null);
              setPreviewUrl(null);
            }
          }}
          documentUrl={previewUrl}
          fileName={previewDoc?.file_name || ''}
          fileType={previewDoc?.document_type}
          onDownload={previewDoc ? () => handleDownloadDocument(previewDoc.file_path, previewDoc.file_name) : undefined}
        />
      </div>
    </DashboardLayout>
  );
}

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between py-2 border-b border-border/40 last:border-0">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-sm font-medium text-foreground text-right">{value}</span>
    </div>
  );
}
