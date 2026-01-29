import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Users,
  Package,
  User,
  ArrowRight,
  FlaskConical,
  CalendarCheck,
  FileText,
  TrendingUp,
  Bell,
  FileCheck,
  FolderOpen,
  ClipboardList,
  Shield,
  Clock,
  Check
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';

export type SelectedRole = 'hr_admin' | 'store_incharge' | 'employee';

export default function RoleSelection() {
  const [selectedRole, setSelectedRole] = useState<SelectedRole | null>(null);
  const navigate = useNavigate();
  const { signOut } = useAuth(); // Ensure we can clear session if needed

  const handleContinue = () => {
    if (selectedRole) {
      // Pass the selected role to the auth page
      navigate('/auth', { state: { selectedRole } });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#134e4a] via-[#0f766e] to-[#115e59] relative overflow-hidden font-sans text-foreground">
      {/* Background Blobs */}
      <div className="absolute top-[-200px] right-[-200px] w-[600px] h-[600px] bg-[#5eead4]/10 rounded-full blur-[80px] animate-float" />
      <div className="absolute bottom-[-100px] left-[-100px] w-[400px] h-[400px] bg-[#6366f1]/10 rounded-full blur-[60px] animate-float-reverse" />

      {/* Header */}
      <header className="relative z-10 p-8 flex items-center justify-between">
        <div className="flex items-center gap-3 text-white">
          <div className="h-10 w-10 bg-white text-[#134e4a] rounded-xl flex items-center justify-center shadow-lg">
            <FlaskConical className="h-6 w-6" />
          </div>
          <span className="font-display font-bold text-2xl tracking-tight">HRS-TMS</span>
        </div>
        <div className="hidden md:block text-white/80 text-sm font-medium">
          Secure HR & Solvent Management for Pharma & Manufacturing
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 container mx-auto px-4 pb-12 pt-4">
        <div className="grid lg:grid-cols-3 gap-12 items-center min-h-[500px]">

          {/* Left Feature Column */}
          <div className="hidden lg:flex flex-col gap-8 items-end text-right">
            <FeatureBadge icon={CalendarCheck} label="Time & Attendance" delay={0.1} align="right" />
            <FeatureBadge icon={FileText} label="Payroll & Docs" delay={0.2} align="right" />
          </div>

          {/* Center Phone Mockup */}
          <div className="relative flex justify-center">
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.8 }}
              className="w-[300px] h-[600px] bg-white rounded-[40px] p-3 shadow-2xl relative animate-float border-4 border-white/20 backdrop-blur-sm"
            >
              {/* Notch */}
              <div className="absolute top-3 left-1/2 -translate-x-1/2 w-[120px] h-[28px] bg-slate-900 rounded-b-2xl z-20" />

              {/* Screen */}
              <div className="bg-slate-50 h-full w-full rounded-[32px] overflow-hidden relative pt-10 px-4 pb-4 flex flex-col">
                {/* Status Bar */}
                <div className="absolute top-2 left-0 right-0 text-center text-[10px] font-semibold text-slate-900">9:41</div>

                {/* App Content */}
                <div className="flex-1 overflow-hidden flex flex-col">

                  {/* Quick Actions Grid */}
                  <div className="mb-6">
                    <p className="text-[10px] text-slate-500 uppercase tracking-wider text-center mb-3 font-semibold">Quick Actions</p>
                    <div className="grid grid-cols-4 gap-2">
                      {[
                        { icon: FileCheck, label: 'Request' },
                        { icon: FolderOpen, label: 'Docs' },
                        { icon: TrendingUp, label: 'Reports' },
                        { icon: Shield, label: 'Audit' }
                      ].map((item, i) => (
                        <div key={i} className="flex flex-col items-center gap-1">
                          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                            <item.icon className="h-5 w-5" />
                          </div>
                          <span className="text-[8px] font-medium text-slate-600">{item.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Shift Card */}
                  <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 mb-4">
                    <div className="flex items-center gap-2 text-indigo-600 mb-2">
                      <Clock className="h-3 w-3" />
                      <span className="text-[10px] font-bold uppercase tracking-wide">Today's Shift</span>
                    </div>
                    <div className="text-sm font-bold text-slate-900">5 Jan Sunday</div>
                    <div className="text-xs text-slate-500 mb-3">9:00 AM - 5:30 PM</div>
                    <Button size="sm" className="w-full bg-indigo-600 hover:bg-indigo-700 h-8 text-xs font-semibold rounded-lg">
                      Clock In
                    </Button>
                  </div>

                  {/* Leave Section */}
                  <div className="mt-auto mb-4">
                    <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold mb-2">On Leave Today</p>
                    <div className="flex -space-x-2 pl-2">
                      <div className="w-8 h-8 rounded-full bg-slate-200 border-2 border-white flex items-center justify-center text-[10px] font-bold text-slate-600">JS</div>
                      <div className="w-8 h-8 rounded-full bg-slate-200 border-2 border-white flex items-center justify-center text-[10px] font-bold text-slate-600">MK</div>
                      <div className="w-8 h-8 rounded-full bg-indigo-50 border-2 border-white flex items-center justify-center text-[10px] font-bold text-indigo-600">+5</div>
                    </div>
                  </div>

                </div>
              </div>
            </motion.div>
          </div>

          {/* Right Feature Column */}
          <div className="hidden lg:flex flex-col gap-8 items-start text-left">
            <FeatureBadge icon={TrendingUp} label="Modern HR" delay={0.3} />
            <FeatureBadge icon={Bell} label="Hiring & Onboarding" delay={0.4} />
          </div>
        </div>

        {/* Role Selection Section */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.6 }}
          className="mt-[-40px] relative z-20 bg-gradient-to-b from-transparent to-slate-50/10 pt-16 pb-8 rounded-t-[3rem]"
        >
          <div className="max-w-4xl mx-auto px-4 text-center">
            <h2 className="text-3xl font-display font-bold text-white mb-2">Select Your Role</h2>
            <p className="text-white/70 mb-10 text-lg">Choose how you'll use ChemStock Pro</p>

            <div className="grid md:grid-cols-3 gap-6 mb-10">
              <RoleCard
                id="hr_admin"
                title="HR Admin"
                desc="Employee management, approvals & onboarding"
                icon={Users}
                selected={selectedRole === 'hr_admin'}
                onSelect={() => setSelectedRole('hr_admin')}
              />
              <RoleCard
                id="store_incharge"
                title="Store Admin"
                desc="Inventory control & stock management"
                icon={Package}
                selected={selectedRole === 'store_incharge'}
                onSelect={() => setSelectedRole('store_incharge')}
              />
              <RoleCard
                id="employee"
                title="Employee"
                desc="Request solvents & track statuses"
                icon={User}
                selected={selectedRole === 'employee'}
                onSelect={() => setSelectedRole('employee')}
              />
            </div>

            <motion.div
              initial={false}
              animate={{ opacity: selectedRole ? 1 : 0.5, y: selectedRole ? 0 : 10 }}
              className="flex flex-col items-center"
            >
              <Button
                size="lg"
                onClick={handleContinue}
                disabled={!selectedRole}
                className={cn(
                  "h-14 px-12 text-lg font-bold rounded-xl shadow-xl transition-all duration-300",
                  selectedRole
                    ? "bg-orange-500 hover:bg-orange-600 hover:-translate-y-1 shadow-orange-500/30"
                    : "bg-orange-400/50 cursor-not-allowed"
                )}
              >
                Get Started <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
              {!selectedRole && (
                <p className="text-white/50 text-sm mt-4 font-medium animate-pulse">Please select a role to continue</p>
              )}
            </motion.div>
          </div>
        </motion.div>
      </main>
    </div>
  );
}

function FeatureBadge({ icon: Icon, label, delay, align = 'left' }: { icon: any, label: string, delay: number, align?: 'left' | 'right' }) {
  return (
    <motion.div
      initial={{ x: align === 'left' ? -20 : 20, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ delay, duration: 0.5 }}
      className={cn(
        "flex items-center gap-4 bg-white/10 backdrop-blur-md border border-white/20 px-5 py-3 rounded-full text-white font-medium hover:bg-white/20 transition-colors cursor-default shadow-lg",
        align === 'right' ? 'flex-row-reverse' : ''
      )}
    >
      <Icon className="h-5 w-5" />
      <span>{label}</span>
    </motion.div>
  );
}

function RoleCard({ id, title, desc, icon: Icon, selected, onSelect }: any) {
  return (
    <div
      onClick={onSelect}
      className={cn(
        "relative bg-white rounded-3xl p-8 text-center cursor-pointer transition-all duration-300 border-2 group",
        selected
          ? "border-orange-500 transform -translate-y-2 shadow-2xl shadow-orange-500/10 ring-4 ring-orange-500/20"
          : "border-transparent hover:-translate-y-1 hover:shadow-xl shadow-lg"
      )}
    >
      {selected && (
        <div className="absolute top-4 right-4 h-7 w-7 bg-orange-500 rounded-full flex items-center justify-center text-white animate-scale-in">
          <Check className="h-4 w-4" />
        </div>
      )}

      <div className={cn(
        "h-20 w-20 mx-auto rounded-2xl flex items-center justify-center mb-6 transition-colors duration-300",
        selected ? "bg-indigo-600 text-white" : "bg-indigo-50 text-indigo-600 group-hover:bg-indigo-100"
      )}>
        <Icon className="h-10 w-10" />
      </div>

      <h3 className="text-xl font-bold text-slate-900 mb-2">{title}</h3>
      <p className="text-sm text-slate-500 leading-relaxed">{desc}</p>
    </div>
  );
}