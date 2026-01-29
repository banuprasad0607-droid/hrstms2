import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useDashboardStats } from '@/hooks/useDashboardStats';
import { useProfiles } from '@/hooks/useProfiles';
import { useSolventRequests } from '@/hooks/useSolventRequests';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import {
  Users,
  Clock,
  CheckCircle,
  FileText,
  Building,
  UserPlus,
  ClipboardList,
  Loader2,
  ArrowRight,
  FlaskConical,
  CalendarCheck,
  FolderOpen,
  ArrowUp,
  FilePlus,
  Banknote
} from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

export function HRAdminDashboard() {
  const { profile } = useAuth();
  const { stats } = useDashboardStats();
  const { profiles, loading: profilesLoading, approveEmployee, rejectEmployee } = useProfiles();
  const { requests, approveRequest, rejectRequest, loading: requestsLoading } = useSolventRequests();
  const navigate = useNavigate();

  const pendingProfiles = profiles.filter(p => p.status === 'pending').slice(0, 5);
  const pendingRequests = requests.filter(r => r.status === 'pending').slice(0, 5);

  const onboardingStats = {
    documentsUploaded: 78,
    documentsVerified: 65,
    pendingVerification: 13,
  };

  return (
    <div className="space-y-8 animate-fade-in pb-10">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-slate-900">
            Welcome back, {profile?.full_name?.split(' ')[0] || 'Bhanu'}
          </h1>
          <p className="text-slate-500 mt-1 font-medium">
            HR Admin Dashboard • Employee Management & Onboarding
          </p>
        </div>
        <div className="flex gap-3">
          <Button asChild className="bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-200">
            <Link to="/employees">
              <UserPlus className="h-4 w-4 mr-2" />
              Manage Employees
            </Link>
          </Button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          icon={Users}
          iconColor="text-indigo-600"
          iconBg="bg-indigo-50"
          value={stats.totalEmployees}
          label="Total Employees"
          trend="+12%"
        />
        <StatCard
          icon={Clock}
          iconColor="text-orange-500"
          iconBg="bg-orange-50"
          value={stats.pendingApprovals}
          label="Pending Approvals"
        />
        <StatCard
          icon={Building}
          iconColor="text-emerald-500"
          iconBg="bg-emerald-50"
          value={8}
          label="Active Departments"
        />
        <StatCard
          icon={FlaskConical}
          iconColor="text-blue-500"
          iconBg="bg-blue-50"
          value={stats.pendingRequests}
          label="Pending Requests"
        />
      </div>

      {/* Main Content Grid: 2/3 + 1/3 Layout */}
      <div className="grid lg:grid-cols-3 gap-8">

        {/* Onboarding Status - Span 2 cols */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-8 border border-slate-100 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between items-center mb-8">
            <h3 className="font-bold text-lg text-slate-900">Onboarding Status</h3>
            <Button variant="ghost" size="sm" asChild className="text-slate-500 hover:text-indigo-600">
              <Link to="/documents">View All <ArrowRight className="ml-1 h-3 w-3" /></Link>
            </Button>
          </div>

          <div className="space-y-8 flex-1">
            <div className="space-y-4">
              <div className="flex justify-between text-sm items-center">
                <span className="font-medium text-slate-600">Documents Uploaded</span>
                <span className="font-bold text-slate-900">{onboardingStats.documentsUploaded}</span>
              </div>
              <Progress value={78} className="h-2.5 bg-slate-50" indicatorClassName="bg-cyan-400" />

              <div className="flex justify-between text-sm items-center pt-2">
                <span className="font-medium text-slate-600">Verified</span>
                <span className="font-bold text-emerald-600">{onboardingStats.documentsVerified}</span>
              </div>
              <Progress value={65} className="h-2.5 bg-slate-50" indicatorClassName="bg-emerald-400" />

              <div className="flex justify-between text-sm items-center pt-2">
                <span className="font-medium text-slate-600">Pending Verification</span>
                <span className="font-bold text-orange-500">{onboardingStats.pendingVerification}</span>
              </div>
              <Progress value={20} className="h-2.5 bg-slate-50" indicatorClassName="bg-gradient-to-r from-orange-400 to-rose-400" />
            </div>

            <div className="grid grid-cols-3 gap-4 pt-4">
              <div className="bg-slate-50 rounded-2xl p-4 text-center">
                <div className="text-2xl font-bold text-slate-900 mb-1">24</div>
                <div className="text-xs font-semibold text-slate-500">Aadhar</div>
              </div>
              <div className="bg-slate-50 rounded-2xl p-4 text-center">
                <div className="text-2xl font-bold text-slate-900 mb-1">18</div>
                <div className="text-xs font-semibold text-slate-500">Resume</div>
              </div>
              <div className="bg-slate-50 rounded-2xl p-4 text-center">
                <div className="text-2xl font-bold text-slate-900 mb-1">23</div>
                <div className="text-xs font-semibold text-slate-500">Offer Letter</div>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions - Span 1 col */}
        <div className="bg-white rounded-2xl p-8 border border-slate-100 shadow-sm flex flex-col">
          <h3 className="font-bold text-lg text-slate-900 mb-6">Quick Actions</h3>

          <div className="space-y-3 flex-1">
            <QuickActionButton
              icon={FilePlus}
              label="Create Offer Letter"
              color="text-blue-600"
              bg="bg-blue-50"
              onClick={() => navigate('/offer-letters')}
            />
            <QuickActionButton
              icon={CheckCircle}
              label="Approve Leave"
              color="text-emerald-600"
              bg="bg-emerald-50"
              onClick={() => navigate('/leave-approvals')}
            />
            <QuickActionButton
              icon={ClipboardList}
              label="Review Requests"
              color="text-amber-600"
              bg="bg-amber-50"
              onClick={() => navigate('/requests')}
            />
            <QuickActionButton
              icon={Banknote}
              label="Generate Payroll"
              color="text-violet-600"
              bg="bg-violet-50"
              onClick={() => navigate('/payroll')}
            />
            <QuickActionButton
              icon={FileText}
              label="Invoices"
              color="text-pink-600"
              bg="bg-pink-50"
              onClick={() => navigate('/invoices')}
            />
          </div>
        </div>
      </div>

      {/* Pending Employee Approvals (Full Width) */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-white">
          <div>
            <h3 className="font-bold text-lg text-slate-900">Pending Employee Approvals</h3>
          </div>
          {stats.pendingApprovals > 0 && (
            <Badge className="bg-orange-100 text-orange-600 hover:bg-orange-200 border-0 px-3 py-1">
              {stats.pendingApprovals} Pending
            </Badge>
          )}
        </div>

        <div className="px-6 py-2 bg-slate-50/50 border-b border-slate-100 hidden sm:flex gap-4 text-sm font-medium text-slate-500">
          <span className="text-slate-900 bg-white shadow-sm px-3 py-1 rounded-md cursor-pointer">All</span>
          <span className="hover:text-slate-800 cursor-pointer px-2 py-1">Pending</span>
          <span className="hover:text-slate-800 cursor-pointer px-2 py-1">Approved</span>
          <span className="hover:text-slate-800 cursor-pointer px-2 py-1">Rejected</span>
        </div>

        <div className="p-0">
          {profilesLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-indigo-500" />
            </div>
          ) : pendingProfiles.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="h-14 w-14 bg-slate-50 text-slate-300 rounded-full flex items-center justify-center mb-4">
                <UserPlus className="h-7 w-7" />
              </div>
              <h4 className="font-semibold text-slate-900">No pending approvals</h4>
              <p className="text-sm text-slate-500 mt-1">New employee registrations will appear here</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-slate-400 uppercase font-semibold bg-white border-b border-slate-50">
                  <tr>
                    <th className="px-6 py-4 pl-8">Candidate</th>
                    <th className="px-6 py-4">Designation</th>
                    <th className="px-6 py-4">Department</th>
                    <th className="px-6 py-4">CTC (Annual)</th>
                    <th className="px-6 py-4">Joining Date</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {pendingProfiles.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/50 transition-colors group">
                      <td className="px-6 py-4 pl-8 font-medium text-slate-900">
                        <div className="flex items-center gap-3">
                          <div className="h-9 w-9 rounded-full bg-slate-100 flex items-center justify-center text-xs font-bold text-slate-500">
                            {p.full_name?.charAt(0)}
                          </div>
                          {p.full_name}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-slate-500">Frontend Developer</td>
                      <td className="px-6 py-4 text-slate-500">Engineering</td>
                      <td className="px-6 py-4 text-slate-500">₹ 12,00,000</td>
                      <td className="px-6 py-4 text-slate-500">24 Jan 2025</td>
                      <td className="px-6 py-4">
                        <Badge variant="outline" className="border-orange-200 text-orange-600 bg-orange-50">Pending</Badge>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button size="sm" onClick={() => approveEmployee(p.id)} className="h-8 bg-slate-900 hover:bg-slate-800 text-white text-xs px-3">Approve</Button>
                          <Button size="sm" variant="ghost" onClick={() => rejectEmployee(p.id)} className="h-8 text-slate-400 hover:text-red-600 px-2">Reject</Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {stats.pendingApprovals > 5 && (
                <div className="p-4 border-t border-slate-50 text-center">
                  <Button variant="link" className="text-indigo-600" asChild>
                    <Link to="/employees">View All Candidates</Link>
                  </Button>
                </div>
              )}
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
