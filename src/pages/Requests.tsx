import { useState } from 'react';
import { useSolventRequests } from '@/hooks/useSolventRequests';
import { useSolvents } from '@/hooks/useSolvents';
import { useAuth } from '@/hooks/useAuth';
import { DashboardLayout } from '@/components/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Search, Loader2, FileCheck, Plus, CheckCircle, XCircle, Clock } from 'lucide-react';
import { format } from 'date-fns';

export default function Requests() {
  const { isAdmin, isHrAdmin, isStoreIncharge } = useAuth();
  const { requests, loading, createRequest, approveRequest, rejectRequest, issueRequest } = useSolventRequests();
  const { solvents } = useSolvents();
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState('all');

  const isManagement = isAdmin || isHrAdmin || isStoreIncharge;

  const filteredRequests = requests.filter(r => {
    const matchesSearch = r.solvent_name?.toLowerCase().includes(search.toLowerCase()) ||
      r.employee_name?.toLowerCase().includes(search.toLowerCase()) ||
      r.purpose.toLowerCase().includes(search.toLowerCase());
    if (tab === 'pending') return matchesSearch && r.status === 'pending';
    if (tab === 'approved') return matchesSearch && r.status === 'approved';
    if (tab === 'rejected') return matchesSearch && r.status === 'rejected';
    return matchesSearch;
  });

  const pendingCount = requests.filter(r => r.status === 'pending').length;
  const approvedCount = requests.filter(r => r.status === 'approved').length;
  const rejectedCount = requests.filter(r => r.status === 'rejected').length;

  return (
    <DashboardLayout>
      <div className="p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-display font-bold text-foreground">Solvent Requests</h1>
            <p className="text-muted-foreground">{isManagement ? 'Review and process solvent requests' : 'Track your solvent requests'}</p>
          </div>
          {!isManagement && <RequestDialog solvents={solvents} onSubmit={createRequest} />}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          <Card className="bg-warning/10 border-warning/20">
            <CardContent className="pt-6 flex items-center gap-3">
              <Clock className="h-8 w-8 text-warning" />
              <div>
                <p className="text-2xl font-bold text-warning">{pendingCount}</p>
                <p className="text-sm text-muted-foreground">Pending</p>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-success/10 border-success/20">
            <CardContent className="pt-6 flex items-center gap-3">
              <CheckCircle className="h-8 w-8 text-success" />
              <div>
                <p className="text-2xl font-bold text-success">{approvedCount}</p>
                <p className="text-sm text-muted-foreground">Approved</p>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-destructive/10 border-destructive/20">
            <CardContent className="pt-6 flex items-center gap-3">
              <XCircle className="h-8 w-8 text-destructive" />
              <div>
                <p className="text-2xl font-bold text-destructive">{rejectedCount}</p>
                <p className="text-sm text-muted-foreground">Rejected</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <CardTitle>Request History</CardTitle>
                <CardDescription>{requests.length} total requests</CardDescription>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Search requests..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Tabs value={tab} onValueChange={setTab} className="mb-4">
              <TabsList>
                <TabsTrigger value="all">All</TabsTrigger>
                <TabsTrigger value="pending">Pending ({pendingCount})</TabsTrigger>
                <TabsTrigger value="approved">Approved</TabsTrigger>
                <TabsTrigger value="rejected">Rejected</TabsTrigger>
              </TabsList>
            </Tabs>

            {loading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : filteredRequests.length === 0 ? (
              <div className="text-center py-12">
                <FileCheck className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
                <p className="text-muted-foreground">No requests found</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Solvent</TableHead>
                      <TableHead>Employee</TableHead>
                      <TableHead>Department</TableHead>
                      <TableHead className="text-right">Quantity</TableHead>
                      <TableHead>Purpose</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Date</TableHead>
                      {isManagement && <TableHead className="text-right">Actions</TableHead>}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredRequests.map(req => (
                      <RequestRow
                        key={req.id}
                        request={req}
                        isManagement={isManagement}
                        isStoreIncharge={isStoreIncharge}
                        onApprove={() => approveRequest(req.id)}
                        onReject={(reason) => rejectRequest(req.id, reason)}
                        onIssue={() => issueRequest(req.id)}
                      />
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}

function RequestRow({ request, isManagement, isStoreIncharge, onApprove, onReject, onIssue }: { request: any; isManagement: boolean; isStoreIncharge: boolean; onApprove: () => void; onReject: (reason: string) => void; onIssue: () => void }) {
  const [showReject, setShowReject] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [loading, setLoading] = useState(false);

  const handleApprove = async () => { setLoading(true); await onApprove(); setLoading(false); };
  const handleReject = async () => { if (!rejectReason.trim()) return; setLoading(true); await onReject(rejectReason); setShowReject(false); setLoading(false); };
  const handleIssue = async () => { setLoading(true); await onIssue(); setLoading(false); };

  return (
    <TableRow>
      <TableCell className="font-medium">{request.solvent_name} <span className="text-muted-foreground text-xs">({request.solvent_code})</span></TableCell>
      <TableCell>{request.employee_name}</TableCell>
      <TableCell className="text-muted-foreground">{request.employee_department || '-'}</TableCell>
      <TableCell className="text-right">{request.requested_quantity} {request.solvent_unit}</TableCell>
      <TableCell className="max-w-[200px] truncate" title={request.purpose}>{request.purpose}</TableCell>
      <TableCell>
        <Badge variant={request.status === 'approved' ? (request.is_issued ? 'outline' : 'default') : request.status === 'pending' ? 'secondary' : 'destructive'}>
          {request.status === 'approved' && request.is_issued ? 'Issued' : request.status}
        </Badge>
      </TableCell>
      <TableCell className="text-muted-foreground">{format(new Date(request.created_at), 'PP')}</TableCell>
      {isManagement && (
        <TableCell className="text-right">
          {request.status === 'pending' && (
            showReject ? (
              <div className="flex gap-2 justify-end">
                <Input placeholder="Reason" value={rejectReason} onChange={e => setRejectReason(e.target.value)} className="w-32" />
                <Button size="sm" variant="destructive" onClick={handleReject} disabled={loading || !rejectReason}>Confirm</Button>
                <Button size="sm" variant="ghost" onClick={() => setShowReject(false)}>Cancel</Button>
              </div>
            ) : (
              <div className="flex gap-2 justify-end">
                <Button size="sm" onClick={handleApprove} disabled={loading}>{loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Approve'}</Button>
                <Button size="sm" variant="destructive" onClick={() => setShowReject(true)}>Reject</Button>
              </div>
            )
          )}
          {request.status === 'approved' && !request.is_issued && isStoreIncharge && (
            <Button size="sm" onClick={handleIssue} disabled={loading} className="bg-emerald-600 hover:bg-emerald-700">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Issue Stock'}
            </Button>
          )}
          {request.status === 'approved' && request.is_issued && (
            <Badge variant="outline" className="border-emerald-500 text-emerald-500">Stock Issued</Badge>
          )}
        </TableCell>
      )}
    </TableRow>
  );
}

function RequestDialog({ solvents, onSubmit }: { solvents: any[]; onSubmit: (solventId: string, quantity: number, purpose: string) => Promise<{ error: Error | null }> }) {
  const [open, setOpen] = useState(false);
  const [solventId, setSolventId] = useState('');
  const [quantity, setQuantity] = useState('');
  const [purpose, setPurpose] = useState('');
  const [loading, setLoading] = useState(false);

  const selectedSolvent = solvents.find(s => s.id === solventId);
  const maxQuantity = selectedSolvent?.available_quantity || 0;

  const handleSubmit = async () => {
    const qty = parseFloat(quantity);
    if (!solventId || isNaN(qty) || qty <= 0 || qty > maxQuantity || !purpose) return;
    setLoading(true);
    const { error } = await onSubmit(solventId, qty, purpose);
    setLoading(false);
    if (!error) { setOpen(false); setSolventId(''); setQuantity(''); setPurpose(''); }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button><Plus className="h-4 w-4 mr-2" /> New Request</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Request Solvent</DialogTitle>
          <DialogDescription>Submit a new solvent request for approval</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Solvent</Label>
            <Select value={solventId} onValueChange={setSolventId}>
              <SelectTrigger><SelectValue placeholder="Select solvent" /></SelectTrigger>
              <SelectContent>
                {solvents.map(s => <SelectItem key={s.id} value={s.id}>{s.name} ({s.code}) - {s.available_quantity?.toFixed(1)} {s.unit} available</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Quantity ({selectedSolvent?.unit || 'kg'})</Label>
            <Input type="number" step="0.1" min="0.1" max={maxQuantity} value={quantity} onChange={e => setQuantity(e.target.value)} placeholder={`Max: ${maxQuantity.toFixed(1)}`} />
            {selectedSolvent && parseFloat(quantity) > maxQuantity && <p className="text-xs text-destructive">Exceeds available stock</p>}
          </div>
          <div className="space-y-2">
            <Label>Purpose</Label>
            <Textarea value={purpose} onChange={e => setPurpose(e.target.value)} placeholder="Describe the purpose..." rows={3} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={loading || !solventId || !quantity || !purpose || parseFloat(quantity) > maxQuantity}>
            {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Submit Request
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
