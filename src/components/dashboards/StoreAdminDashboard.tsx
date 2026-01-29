import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useDashboardStats } from '@/hooks/useDashboardStats';
import { useSolvents } from '@/hooks/useSolvents';
import { useSolventRequests } from '@/hooks/useSolventRequests';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import {
  Package,
  Clock,
  CheckCircle,
  AlertTriangle,
  TrendingUp,
  Loader2,
  ArrowRight,
  FlaskConical,
  Plus,
  Search,
  History
} from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

export function StoreAdminDashboard() {
  const { profile } = useAuth();
  const { stats } = useDashboardStats();
  const { solvents, loading: solventsLoading } = useSolvents();
  const { requests, approveRequest, rejectRequest, loading: requestsLoading } = useSolventRequests();
  const [search, setSearch] = useState('');

  const pendingRequests = requests.filter(r => r.status === 'pending');
  const lowStockSolvents = solvents.filter(s => {
    const available = s.available_quantity || 0;
    const threshold = s.low_stock_threshold || 50;
    return available <= threshold;
  });

  const totalStock = solvents.reduce((sum, s) => sum + s.total_quantity, 0);
  const totalAvailable = solvents.reduce((sum, s) => sum + (s.available_quantity || 0), 0);
  const utilizationRate = totalStock > 0 ? ((totalStock - totalAvailable) / totalStock) * 100 : 0;

  const filteredSolvents = solvents.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.code.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-slate-900">
            Dashboard
          </h1>
          <p className="text-slate-500 mt-1 font-medium">
            Store Management Overview
          </p>
        </div>
        <Button asChild className="bg-orange-600 hover:bg-orange-700 text-white shadow-lg shadow-orange-200">
          <Link to="/solvents">
            <Plus className="h-4 w-4 mr-2" />
            Add Stock
          </Link>
        </Button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <StatCard
          icon={Clock}
          iconColor="text-orange-600"
          iconBg="bg-orange-100"
          value={pendingRequests.length}
          label="Pending Requests"
        />
        <StatCard
          icon={Package}
          iconColor="text-blue-600"
          iconBg="bg-blue-100"
          value={stats.totalStock.toFixed(1)}
          label="Total Stock (kg)"
        />
        <StatCard
          icon={AlertTriangle}
          iconColor="text-red-600"
          iconBg="bg-red-100"
          value={lowStockSolvents.length}
          label="Low Stock Items"
        />
      </div>

      {/* Low Stock Alert */}
      {lowStockSolvents.length > 0 && (
        <div className="bg-red-50 border border-red-100 rounded-xl p-4 flex items-center gap-4 text-red-700">
          <AlertTriangle className="h-5 w-5 shrink-0" />
          <div className="flex-1">
            <span className="font-bold">{lowStockSolvents.length} items running low on stock.</span> Review and restock immediately.
          </div>
          <Button size="sm" variant="outline" className="border-red-200 text-red-700 hover:bg-red-100" asChild>
            <Link to="/solvents">View Items</Link>
          </Button>
        </div>
      )}

      {/* Main Content Grid */}
      <div className="grid lg:grid-cols-3 gap-8">

        {/* Live Requests Panel */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
          <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <div>
              <h3 className="font-bold text-lg text-slate-900">Live Solvent Requests</h3>
              <p className="text-sm text-slate-500">Process incoming requests</p>
            </div>
            {pendingRequests.length > 0 && (
              <Badge className="bg-orange-100 text-orange-700 hover:bg-orange-200 border-0">
                {pendingRequests.length} Pending
              </Badge>
            )}
          </div>

          <div className="p-6">
            {requestsLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-orange-500" />
              </div>
            ) : pendingRequests.length === 0 ? (
              <div className="text-center py-12 text-slate-500">
                <div className="h-12 w-12 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-3">
                  <CheckCircle className="h-6 w-6" />
                </div>
                No pending requests
              </div>
            ) : (
              <div className="space-y-4">
                {pendingRequests.slice(0, 6).map(req => (
                  <div key={req.id} className="p-4 rounded-xl border border-slate-100 bg-white hover:bg-slate-50 transition-colors">
                    <div className="flex justify-between items-start gap-4">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-semibold text-slate-900">{req.solvent_name}</span>
                          <Badge variant="outline" className="text-xs bg-slate-50">{req.requested_quantity} {req.solvent_unit}</Badge>
                        </div>
                        <div className="text-sm text-slate-500">
                          Requested by <span className="font-medium text-slate-700">{req.employee_name}</span> • {req.employee_department}
                        </div>
                        <div className="text-xs text-slate-400 mt-1">{format(new Date(req.created_at), 'MMM d, h:mm a')}</div>
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" onClick={() => approveRequest(req.id)} className="bg-emerald-600 hover:bg-emerald-700 h-8 px-3">Approve</Button>
                        <Button size="sm" variant="ghost" onClick={() => rejectRequest(req.id, 'Rejected')} className="text-red-600 hover:bg-red-50 h-8 px-3">Reject</Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Stock Utilization */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
          <div className="p-6 border-b border-slate-100 bg-slate-50/50">
            <h3 className="font-bold text-lg text-slate-900">Stock Status</h3>
            <p className="text-sm text-slate-500">Inventory utilization metrics</p>
          </div>

          <div className="p-6 space-y-8 flex-1 flex flex-col justify-center">
            <div className="flex flex-col items-center">
              <div className="relative h-40 w-40">
                <svg className="h-full w-full transform -rotate-90">
                  <circle
                    className="text-slate-100"
                    strokeWidth="12"
                    stroke="currentColor"
                    fill="transparent"
                    r="70"
                    cx="80"
                    cy="80"
                  />
                  <circle
                    className="text-indigo-600 transition-all duration-1000 ease-out"
                    strokeWidth="12"
                    strokeDasharray={440}
                    strokeDashoffset={440 - (440 * utilizationRate) / 100}
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="transparent"
                    r="70"
                    cx="80"
                    cy="80"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-3xl font-bold text-slate-900">{utilizationRate.toFixed(0)}%</span>
                  <span className="text-xs text-slate-500 uppercase tracking-wide">Utilized</span>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex justify-between text-sm border-b border-slate-50 pb-2">
                <span className="text-slate-500">Total Capacity</span>
                <span className="font-mono font-semibold">{totalStock.toFixed(1)} kg</span>
              </div>
              <div className="flex justify-between text-sm border-b border-slate-50 pb-2">
                <span className="text-slate-500">Available</span>
                <span className="font-mono font-semibold text-emerald-600">{totalAvailable.toFixed(1)} kg</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Used</span>
                <span className="font-mono font-semibold text-indigo-600">{(totalStock - totalAvailable).toFixed(1)} kg</span>
              </div>
            </div>

            <Button variant="outline" className="w-full mt-auto" asChild>
              <Link to="/stock-history">View Full History</Link>
            </Button>
          </div>
        </div>
      </div>

      {/* Current Inventory Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div>
            <h3 className="font-bold text-lg text-slate-900">Current Inventory</h3>
            <p className="text-sm text-slate-500">Real-time stock levels</p>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search solvents..."
              className="pl-9 h-9 w-64 bg-white"
            />
          </div>
        </div>

        {solventsLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-indigo-500" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50/50 text-slate-500 font-semibold border-b border-slate-100">
                <tr>
                  <th className="px-6 py-4">Solvent</th>
                  <th className="px-6 py-4">Code</th>
                  <th className="px-6 py-4 text-right">Total Qty</th>
                  <th className="px-6 py-4 text-right">Available</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSolvents.slice(0, 8).map(solvent => {
                  const available = solvent.available_quantity || 0;
                  const threshold = solvent.low_stock_threshold || 50;
                  const isLow = available <= threshold;

                  return (
                    <tr key={solvent.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4 font-medium text-slate-900 flex items-center gap-2">
                        <div className="h-8 w-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                          <FlaskConical className="h-4 w-4" />
                        </div>
                        {solvent.name}
                      </td>
                      <td className="px-6 py-4 font-mono text-slate-500">{solvent.code}</td>
                      <td className="px-6 py-4 text-right font-mono text-slate-600">{solvent.total_quantity.toFixed(1)} {solvent.unit}</td>
                      <td className="px-6 py-4 text-right font-mono font-bold text-slate-900">{available.toFixed(1)} {solvent.unit}</td>
                      <td className="px-6 py-4">
                        <Badge variant="outline" className={cn(
                          "border-0",
                          isLow ? "bg-red-100 text-red-700" : "bg-emerald-100 text-emerald-700"
                        )}>
                          {isLow ? 'Low Stock' : 'Good'}
                        </Badge>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <Button size="sm" variant="ghost" className="h-8 w-8 p-0">
                          <History className="h-4 w-4 text-slate-400" />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, iconColor, iconBg, value, label }: any) {
  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-start justify-between">
      <div>
        <div className={cn("h-12 w-12 rounded-xl flex items-center justify-center mb-4 text-xl", iconBg, iconColor)}>
          <Icon className="h-6 w-6" />
        </div>
        <div className="text-3xl font-display font-bold text-slate-900">{value}</div>
        <div className="text-slate-500 font-medium text-sm mt-1">{label}</div>
      </div>
    </div>
  );
}
