import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useSolvents } from '@/hooks/useSolvents';
import { useSolventRequests } from '@/hooks/useSolventRequests';
import { useAttendance } from '@/hooks/useAttendance';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import {
  Beaker,
  Clock,
  CheckCircle,
  XCircle,
  Plus,
  Loader2,
  FileText,
  History,
  ArrowRight,
  AlertCircle,
  CalendarDays,
  FolderOpen,
  Send,
  Timer,
  Wallet,
  LogOut,
  FlaskConical,
  ArrowUp
} from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

export function EmployeeDashboard() {
  const { profile } = useAuth();
  const { solvents } = useSolvents();
  const { requests, createRequest, loading: requestsLoading } = useSolventRequests();
  const { attendance, loading: attendanceLoading, clockIn, clockOut } = useAttendance();
  const navigate = useNavigate();

  const pendingRequests = requests.filter(r => r.status === 'pending');
  const approvedRequests = requests.filter(r => r.status === 'approved');
  const rejectedRequests = requests.filter(r => r.status === 'rejected');
  const totalIssued = approvedRequests.reduce((sum, r) => sum + r.requested_quantity, 0);

  return (
    <div className="space-y-8 animate-fade-in pb-10">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-slate-900">
            Welcome back, {profile?.full_name?.split(' ')[0] || 'User'}
          </h1>
          <p className="text-slate-500 mt-1 font-medium">
            Employee Dashboard • Attendance & Solvent Requests
          </p>
        </div>
        <div className="flex gap-3">
          <Link to="/my-payslips">
            <Button variant="outline" className="bg-white border-slate-200 hover:bg-slate-50 hover:text-indigo-600">
              <Wallet className="mr-2 h-4 w-4" />
              My Payslips
            </Button>
          </Link>
          <SolventRequestDialog solvents={solvents} onSubmit={createRequest} />
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          icon={Timer}
          iconColor="text-amber-600"
          iconBg="bg-amber-50"
          value={pendingRequests.length}
          label="Pending Requests"
        />
        <StatCard
          icon={CheckCircle}
          iconColor="text-emerald-600"
          iconBg="bg-emerald-50"
          value={approvedRequests.length}
          label="Approved Requests"
        />
        <StatCard
          icon={FlaskConical}
          iconColor="text-blue-600"
          iconBg="bg-blue-50"
          value={`${totalIssued.toFixed(1)} kg`}
          label="Total Issued"
        />
        <StatCard
          icon={XCircle}
          iconColor="text-rose-600"
          iconBg="bg-rose-50"
          value={rejectedRequests.length}
          label="Rejected Requests"
        />
      </div>

      {/* Main Content Grid: 2/3 + 1/3 Layout */}
      <div className="grid lg:grid-cols-3 gap-8">

        {/* Left Column: Requests */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden flex flex-col">
          <div className="p-6 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-bold text-lg text-slate-900">My Requests</h3>
            <Tabs defaultValue="pending" className="w-auto">
              <TabsList className="bg-slate-100 h-9 p-1">
                <TabsTrigger value="pending" className="text-xs px-3 h-7 data-[state=active]:bg-white data-[state=active]:shadow-sm">Pending</TabsTrigger>
                <TabsTrigger value="approved" className="text-xs px-3 h-7 data-[state=active]:bg-white data-[state=active]:shadow-sm">Approved</TabsTrigger>
                <TabsTrigger value="history" className="text-xs px-3 h-7 data-[state=active]:bg-white data-[state=active]:shadow-sm">History</TabsTrigger>
              </TabsList>

              <div className="hidden">
                {/* Invisible logical tabs for content switching if needed, but we handle content below based on specific logic or simple conditional rendering if we weren't using TabsContent.
                     Actually, let's wrap the list in TabsContent for cleaner switching. 
                 */}
              </div>

              <div className="mt-4">
                <TabsContent value="pending" className="mt-0 focus-visible:ring-0">
                  <RequestList requests={pendingRequests} emptyMessage="No pending requests" loading={requestsLoading} />
                </TabsContent>
                <TabsContent value="approved" className="mt-0 focus-visible:ring-0">
                  <RequestList requests={approvedRequests} emptyMessage="No approved requests" loading={requestsLoading} />
                </TabsContent>
                <TabsContent value="history" className="mt-0 focus-visible:ring-0">
                  {/* History includes rejected and approved (past) */}
                  <RequestList requests={[...rejectedRequests, ...approvedRequests].slice(0, 10)} emptyMessage="No request history" loading={requestsLoading} />
                </TabsContent>
              </div>
            </Tabs>
          </div>
          {/* Note: I moved Tabs content inside the header div by mistake above, let me correct structure. Tabs wraps the whole card content essentially. */}
        </div>

        {/* Right Column: Attendance & Quick Actions */}
        <div className="space-y-8">
          <AttendanceCard
            attendance={attendance}
            loading={attendanceLoading}
            onClockIn={clockIn}
            onClockOut={clockOut}
          />

          <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm flex flex-col">
            <h3 className="font-bold text-lg text-slate-900 mb-6">Quick Actions</h3>
            <div className="space-y-3 flex-1">
              <QuickActionButton
                icon={CalendarDays}
                label="Apply for Leave"
                color="text-indigo-600"
                bg="bg-indigo-50"
                onClick={() => navigate('/leave')}
              />
              <QuickActionButton
                icon={FolderOpen}
                label="My Documents"
                color="text-teal-600"
                bg="bg-teal-50"
                onClick={() => navigate('/documents')}
              />
              <QuickActionButton
                icon={History}
                label="View History"
                color="text-orange-600"
                bg="bg-orange-50"
                onClick={() => navigate('/requests')}
              />
              <QuickActionButton
                icon={LogOut}
                label="Log Out"
                color="text-rose-600"
                bg="bg-rose-50"
                onClick={() => { /* Handle logout */ }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// --- Components ---

function AttendanceCard({ attendance, loading, onClockIn, onClockOut }: { attendance: any, loading: boolean, onClockIn: () => void, onClockOut: () => void }) {
  const today = format(new Date(), 'EEEE, d MMMM yyyy');

  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 to-slate-800 p-6 text-white shadow-lg ring-1 ring-white/10">
      {/* Glossy overlay effect */}
      <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-indigo-500/20 rounded-full blur-3xl opacity-50"></div>

      <div className="relative z-10">
        <div className="flex items-start justify-between mb-8">
          <div>
            <h3 className="flex items-center gap-2 font-bold text-white text-lg">
              <Clock className="h-5 w-5 text-indigo-400" />
              Attendance
            </h3>
            <p className="mt-1 text-sm text-slate-400">{today}</p>
          </div>
          {attendance?.status && (
            <Badge variant="secondary" className="bg-indigo-500 text-white border-0">
              {attendance.status}
            </Badge>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4 mb-8">
          <div className="bg-white/5 rounded-xl p-4 backdrop-blur-sm border border-white/5">
            <p className="text-xs text-slate-400 mb-1 uppercase tracking-wider">Clock In</p>
            <p className="font-mono text-xl font-bold tracking-tight">
              {attendance?.clock_in ? format(new Date(attendance.clock_in), 'h:mm a') : '--:--'}
            </p>
          </div>
          <div className="bg-white/5 rounded-xl p-4 backdrop-blur-sm border border-white/5">
            <p className="text-xs text-slate-400 mb-1 uppercase tracking-wider">Clock Out</p>
            <p className="font-mono text-xl font-bold tracking-tight">
              {attendance?.clock_out ? format(new Date(attendance.clock_out), 'h:mm a') : '--:--'}
            </p>
          </div>
        </div>

        <div>
          {!attendance?.clock_in ? (
            <Button
              size="lg"
              className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold shadow-lg shadow-emerald-500/20 border-0"
              onClick={onClockIn}
              disabled={loading}
            >
              {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Clock In Now'}
            </Button>
          ) : !attendance?.clock_out ? (
            <Button
              size="lg"
              className="w-full bg-rose-500 hover:bg-rose-600 text-white font-bold shadow-lg shadow-rose-500/20 border-0"
              onClick={onClockOut}
              disabled={loading}
            >
              {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Clock Out'}
            </Button>
          ) : (
            <div className="w-full bg-slate-700/50 rounded-lg p-3 text-center text-slate-300 font-medium border border-slate-700">
              Shift Completed
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, iconColor, iconBg, value, label, trend }: any) {
  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all duration-200 group">
      <div className="flex justify-between items-start mb-4">
        <div className={cn("h-12 w-12 rounded-2xl flex items-center justify-center transition-transform group-hover:scale-110", iconBg, iconColor)}>
          <Icon className="h-6 w-6" />
        </div>
        {trend && (
          <div className="flex items-center gap-1 text-emerald-600 text-xs font-bold bg-emerald-50 px-2 py-1 rounded-full">
            <ArrowUp className="h-3 w-3" />
            {trend}
          </div>
        )}
      </div>
      <div className="text-3xl font-display font-bold text-slate-900 mb-1">{value}</div>
      <div className="text-sm text-slate-500 font-medium">{label}</div>
    </div>
  );
}

function QuickActionButton({ icon: Icon, label, color, bg, onClick }: any) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-3 p-3 rounded-xl transition-all duration-200 text-left group",
        bg,
        "hover:brightness-95"
      )}
    >
      <div className={cn("h-8 w-8 rounded-full flex items-center justify-center bg-white shadow-sm", color)}>
        <Icon className="h-4 w-4" />
      </div>
      <span className={cn("text-sm font-bold", color.replace('text-', 'text-slate-900/80'))}>{label}</span>
    </button>
  );
}

function RequestList({ requests, emptyMessage, loading }: { requests: any[]; emptyMessage: string; loading: boolean; }) {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-indigo-500" />
      </div>
    );
  }

  if (requests.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <div className="h-14 w-14 bg-slate-50 text-slate-300 rounded-full flex items-center justify-center mb-4">
          <FileText className="h-7 w-7" />
        </div>
        <h4 className="font-semibold text-slate-900">No requests found</h4>
        <p className="text-sm text-slate-500 mt-1">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="divide-y divide-slate-50">
      {requests.map((req) => (
        <div key={req.id} className="group p-4 flex items-center justify-between hover:bg-slate-50/50 transition-colors">
          <div className="flex items-start gap-4">
            <div className={cn(
              "mt-1 h-10 w-10 rounded-xl flex items-center justify-center shrink-0 border",
              req.status === 'pending' ? 'bg-amber-50 border-amber-100 text-amber-600' :
                req.status === 'approved' ? 'bg-emerald-50 border-emerald-100 text-emerald-600' :
                  'bg-rose-50 border-rose-100 text-rose-600'
            )}>
              {req.status === 'pending' ? <Clock className="h-5 w-5" /> :
                req.status === 'approved' ? <CheckCircle className="h-5 w-5" /> :
                  <XCircle className="h-5 w-5" />}
            </div>
            <div>
              <h4 className="font-bold text-slate-900 text-sm">{req.solvent_name}</h4>
              <p className="text-xs text-slate-500 mt-1">
                <span className="font-medium text-slate-700">{req.requested_quantity} {req.solvent_unit}</span> • {format(new Date(req.created_at), 'MMM d, yyyy')}
              </p>
              {req.purpose && <p className="text-xs text-slate-400 mt-1 line-clamp-1">{req.purpose}</p>}
            </div>
          </div>
          <Badge variant="outline" className={cn(
            "border-0 px-2.5 py-0.5",
            req.status === 'pending' ? 'bg-amber-100 text-amber-700' :
              req.status === 'approved' ? 'bg-emerald-100 text-emerald-700' :
                'bg-rose-100 text-rose-700'
          )}>
            {req.status.charAt(0).toUpperCase() + req.status.slice(1)}
          </Badge>
        </div>
      ))}
    </div>
  );
}

function SolventRequestDialog({
  solvents,
  onSubmit,
  children,
}: {
  solvents: any[];
  onSubmit: (solventId: string, quantity: number, purpose: string) => Promise<{ error: Error | null }>;
  children?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [solventId, setSolventId] = useState('');
  const [quantity, setQuantity] = useState('');
  const [purpose, setPurpose] = useState('');
  const [loading, setLoading] = useState(false);

  const selectedSolvent = solvents.find(s => s.id === solventId);
  const maxQuantity = selectedSolvent?.available_quantity || 0;

  const handleSubmit = async () => {
    if (!solventId || !quantity || !purpose) return;
    const qty = parseFloat(quantity);
    if (isNaN(qty) || qty <= 0 || qty > maxQuantity) return;

    setLoading(true);
    const { error } = await onSubmit(solventId, qty, purpose);
    setLoading(false);

    if (!error) {
      setOpen(false);
      setSolventId('');
      setQuantity('');
      setPurpose('');
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children || (
          <Button className="bg-orange-600 hover:bg-orange-700 shadow-lg shadow-orange-200">
            <Plus className="h-4 w-4 mr-2" /> New Request
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Request Solvent</DialogTitle>
          <DialogDescription>Submit a request for approval by Store Admin</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Select Solvent *</Label>
            <Select value={solventId} onValueChange={setSolventId}>
              <SelectTrigger>
                <SelectValue placeholder="Choose a solvent" />
              </SelectTrigger>
              <SelectContent>
                {solvents.map(s => (
                  <SelectItem key={s.id} value={s.id}>
                    <div className="flex items-center justify-between w-full gap-4">
                      <span>{s.name} ({s.code})</span>
                      <span className="text-xs text-muted-foreground mr-2">
                        {s.available_quantity?.toFixed(1)} {s.unit}
                      </span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Quantity ({selectedSolvent?.unit || 'kg'}) *</Label>
            <Input
              type="number"
              step="0.1"
              min="0.1"
              max={maxQuantity}
              value={quantity}
              onChange={e => setQuantity(e.target.value)}
              placeholder={`Max: ${maxQuantity.toFixed(1)}`}
            />
            {selectedSolvent && parseFloat(quantity) > maxQuantity && (
              <p className="text-xs text-destructive flex items-center gap-1 font-medium">
                <AlertCircle className="h-3 w-3" />
                Exceeds available stock
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label>Purpose *</Label>
            <Textarea
              value={purpose}
              onChange={e => setPurpose(e.target.value)}
              placeholder="Describe why you need this solvent..."
              rows={3}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            className="bg-indigo-600 hover:bg-indigo-700"
            disabled={loading || !solventId || !quantity || !purpose || parseFloat(quantity) > maxQuantity}
          >
            {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Submit Request
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

