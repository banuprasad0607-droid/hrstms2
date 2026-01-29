import { useAuth } from '@/hooks/useAuth';
import { DashboardLayout } from '@/components/DashboardLayout';
import { HRAdminDashboard } from '@/components/dashboards/HRAdminDashboard';
import { StoreAdminDashboard } from '@/components/dashboards/StoreAdminDashboard';
import { EmployeeDashboard } from '@/components/dashboards/EmployeeDashboard';

export default function Dashboard() {
  const { isAdmin, isHrAdmin, isStoreIncharge } = useAuth();

  // Determine which dashboard to show based on role priority
  const renderDashboard = () => {
    if (isAdmin || isHrAdmin) {
      return <HRAdminDashboard />;
    }
    
    if (isStoreIncharge) {
      return <StoreAdminDashboard />;
    }
    
    return <EmployeeDashboard />;
  };

  return (
    <DashboardLayout>
      {renderDashboard()}
    </DashboardLayout>
  );
}
