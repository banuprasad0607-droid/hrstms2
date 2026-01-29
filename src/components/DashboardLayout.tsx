import { ReactNode, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { OnboardingTour } from '@/components/OnboardingTour';
import {
  LayoutDashboard,
  FlaskConical,
  Users,
  FileCheck,
  FolderOpen,
  ClipboardList,
  History,
  LogOut,
  Menu,
  X,
  Bell,
  Settings,
  Search,
  ChevronRight,
  Banknote,
  Box,
  CalendarCheck,
  FileText,
  Package
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

// Role-based navigation structure matching the user's provided HTML somewhat but keeping our routing
const getNavItems = (roles: string[]) => {
  const isAdmin = roles.includes('admin');
  const isHrAdmin = roles.includes('hr_admin');
  const isStoreIncharge = roles.includes('store_incharge');

  if (isAdmin || isHrAdmin) {
    return [
      {
        section: 'Main', items: [
          { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
          { label: 'Employees', href: '/employees', icon: Users },
          { label: 'Offer Letters', href: '/offer-letters', icon: FileText }
        ]
      },
      {
        section: 'Management', items: [
          { label: 'Leave Approvals', href: '/leave-approvals', icon: CalendarCheck },
          { label: 'Documents', href: '/documents', icon: FolderOpen },
          { label: 'Requests', href: '/requests', icon: FileCheck },
          { label: 'Solvents', href: '/solvents', icon: FlaskConical }
        ]
      },
      {
        section: 'System', items: [
          { label: 'Stock History', href: '/stock-history', icon: History },
          { label: 'Audit Logs', href: '/audit-logs', icon: ClipboardList },
          { label: 'Payroll', href: '/payroll', icon: Banknote },
          { label: 'Invoices', href: '/invoices', icon: FileText },
          { label: 'Settings', href: '/settings', icon: Settings }
        ]
      }
    ];
  }

  if (isStoreIncharge) {
    return [
      {
        section: 'Operations', items: [
          { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
          { label: 'Pending Requests', href: '/requests', icon: FileCheck },
        ]
      },
      {
        section: 'Inventory', items: [
          { label: 'Solvents', href: '/solvents', icon: FlaskConical },
          { label: 'Inward Stock', href: '/inward-stock', icon: Package },
          { label: 'Stock History', href: '/stock-history', icon: History },
        ]
      }
    ];
  }

  // Employee
  return [
    {
      section: 'My Work', items: [
        { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
        { label: 'My Documents', href: '/documents', icon: FolderOpen }
      ]
    },
    {
      section: 'Attendance', items: [
        { label: 'Leave', href: '/leave', icon: CalendarCheck },
        { label: 'My Payslips', href: '/my-payslips', icon: Banknote },
      ]
    },
    {
      section: 'Inventory', items: [
        { label: 'Request Solvent', href: '/requests', icon: FlaskConical },
      ]
    }
  ];
};

export function DashboardLayout({ children }: { children: ReactNode }) {
  const { profile, roles, signOut, isAdmin, isHrAdmin, isStoreIncharge } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showTour, setShowTour] = useState(false);

  const handleLogout = async () => {
    if (window.confirm('Are you sure you want to log out?')) {
      await signOut();
      navigate('/');
    }
  };

  const navSections = getNavItems(roles);
  const roleLabel = isAdmin ? 'Admin' : isHrAdmin ? 'HR Admin' : isStoreIncharge ? 'Store Incharge' : 'Employee';

  // Provide the avatar initial logic
  const avatarInitial = profile?.full_name?.charAt(0)?.toUpperCase() || '?';

  return (
    <div className="min-h-screen bg-slate-50 flex font-sans">
      {/* Sidebar - Desktop */}
      <aside
        className="hidden lg:flex flex-col w-[280px] bg-slate-900 text-white fixed h-screen z-50 shadow-xl transition-all duration-300"
      >
        {/* Header */}
        <div className="h-20 flex items-center px-6 border-b border-white/10">
          <Link to="/dashboard" className="flex items-center gap-3">
            <div className="h-10 w-10 bg-indigo-500 rounded-xl flex items-center justify-center">
              <FlaskConical className="h-6 w-6 text-white" />
            </div>
            <span className="font-display font-bold text-xl tracking-tight">HRS-TMS</span>
          </Link>
        </div>

        {/* Navigation */}
        <div className="flex-1 py-6 px-4 space-y-8 overflow-y-auto custom-scrollbar">
          {navSections.map((section, idx) => (
            <div key={idx}>
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4 px-2">{section.section}</h3>
              <div className="space-y-1">
                {section.items.map((item) => {
                  const isActive = location.pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      to={item.href}
                      className={cn(
                        'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 group',
                        isActive
                          ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/20'
                          : 'text-slate-400 hover:text-white hover:bg-white/5'
                      )}
                    >
                      <item.icon className={cn("h-5 w-5 transition-colors", isActive ? "text-white" : "text-slate-400 group-hover:text-white")} />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Footer / User Profile */}
        <div className="p-4 border-t border-white/10 bg-slate-900/50">
          <div className="flex items-center gap-3 p-2 rounded-xl hover:bg-white/5 cursor-pointer transition-colors" onClick={handleLogout}>
            <div className="h-10 w-10 rounded-full bg-gradient-to-tr from-indigo-500 to-violet-500 flex items-center justify-center text-sm font-bold shadow-lg">
              {avatarInitial}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold truncate">{profile?.full_name}</p>
              <p className="text-xs text-slate-500 truncate">{roleLabel}</p>
            </div>
            <LogOut className="h-4 w-4 text-slate-500 hover:text-red-400 transition-colors" />
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:ml-[280px] flex flex-col min-h-screen transition-all duration-300">

        {/* Top Header */}
        <header className="h-20 bg-white border-b border-slate-200 sticky top-0 z-40 px-8 flex items-center justify-between shadow-sm">
          {/* Mobile Toggle */}
          <Button variant="ghost" size="icon" className="lg:hidden mr-4" onClick={() => setMobileOpen(!mobileOpen)}>
            <Menu className="h-6 w-6 text-slate-600" />
          </Button>

          {/* Search Bar */}
          <div className="hidden md:block flex-1 max-w-lg relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search employees, solvents, requests..."
              className="pl-10 h-10 bg-slate-50 border-slate-200 focus-visible:ring-indigo-500 rounded-lg w-full"
            />
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-4 ml-auto">
            <Button variant="ghost" size="icon" className="text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 relative">
              <Bell className="h-5 w-5" />
              <span className="absolute top-2 right-2 h-2 w-2 bg-red-500 rounded-full border-2 border-white"></span>
            </Button>
            <Button variant="ghost" size="icon" className="text-slate-500 hover:text-slate-900">
              <Settings className="h-5 w-5" />
            </Button>
          </div>
        </header>

        {/* Mobile Sidebar Overlay */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm lg:hidden" onClick={() => setMobileOpen(false)}>
            <aside className="absolute left-0 top-0 bottom-0 w-72 bg-slate-900 text-white p-6 shadow-2xl" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-8">
                <span className="font-display font-bold text-xl">HRS-TMS</span>
                <Button variant="ghost" size="icon" onClick={() => setMobileOpen(false)}>
                  <X className="h-6 w-6 text-slate-400" />
                </Button>
              </div>
              {/* Mobile Nav would go here roughly same as desktop */}
              <nav className="space-y-6">
                {navSections.map((section, idx) => (
                  <div key={idx}>
                    <h4 className="text-xs uppercase text-slate-500 mb-3 font-semibold">{section.section}</h4>
                    <div className="space-y-1">
                      {section.items.map(item => (
                        <Link
                          key={item.href}
                          to={item.href}
                          className="flex items-center gap-3 px-3 py-3 rounded-lg text-slate-300 hover:bg-white/10"
                          onClick={() => setMobileOpen(false)}
                        >
                          <item.icon className="h-5 w-5" />
                          {item.label}
                        </Link>
                      ))}
                    </div>
                  </div>
                ))}
              </nav>
            </aside>
          </div>
        )}

        {/* Page Content */}
        <main className="p-6 lg:p-10 flex-1 overflow-x-hidden">
          {children}
        </main>

      </div>

      <OnboardingTour forceShow={showTour} onClose={() => setShowTour(false)} />
    </div>
  );
}
