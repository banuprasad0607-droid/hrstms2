import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/hooks/useAuth";

// Lazy load all page components for code splitting
const RoleSelection = lazy(() => import("./pages/RoleSelection"));
const AuthLogin = lazy(() => import("./pages/AuthLogin"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Solvents = lazy(() => import("./pages/Solvents"));
const Employees = lazy(() => import("./pages/Employees"));
const Requests = lazy(() => import("./pages/Requests"));
const Documents = lazy(() => import("./pages/Documents"));
const AuditLogs = lazy(() => import("./pages/AuditLogs"));
const StockHistory = lazy(() => import("./pages/StockHistory"));
const Leave = lazy(() => import("./pages/Leave"));
const LeaveApprovals = lazy(() => import("./pages/LeaveApprovals"));
const EmployeeDetails = lazy(() => import("./pages/EmployeeDetails"));
const OfferLetterDashboard = lazy(() => import("./pages/OfferLetterDashboard"));
const OfferLetterDetails = lazy(() => import("./pages/OfferLetterDetails"));
const CreateOfferLetter = lazy(() => import("./pages/CreateOfferLetter"));
const Payroll = lazy(() => import("./pages/Payroll"));
const MyPayslips = lazy(() => import("./pages/MyPayslips"));
const Settings = lazy(() => import("./pages/Settings"));
const NotFound = lazy(() => import("./pages/NotFound"));

const InvoiceDashboard = lazy(() => import("./pages/InvoiceDashboard"));
const CreateInvoice = lazy(() => import("./pages/CreateInvoice"));
const InvoiceDetails = lazy(() => import("./pages/InvoiceDetails"));
const InwardStock = lazy(() => import("./pages/InwardStock"));

import { PageLoader } from "@/components/PageLoader";
import { ProtectedRoute } from "@/components/ProtectedRoute";

const queryClient = new QueryClient();



function AppRoutes() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/" element={<RoleSelection />} />
        <Route path="/auth" element={<AuthLogin />} />
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/solvents" element={<ProtectedRoute><Solvents /></ProtectedRoute>} />
        <Route path="/employees" element={<ProtectedRoute><Employees /></ProtectedRoute>} />
        <Route path="/requests" element={<ProtectedRoute><Requests /></ProtectedRoute>} />
        <Route path="/documents" element={<ProtectedRoute><Documents /></ProtectedRoute>} />
        <Route path="/audit-logs" element={<ProtectedRoute><AuditLogs /></ProtectedRoute>} />
        <Route path="/stock-history" element={<ProtectedRoute><StockHistory /></ProtectedRoute>} />
        <Route path="/inward-stock" element={<ProtectedRoute><InwardStock /></ProtectedRoute>} />
        <Route path="/leave" element={<ProtectedRoute><Leave /></ProtectedRoute>} />
        <Route path="/leave-approvals" element={<ProtectedRoute><LeaveApprovals /></ProtectedRoute>} />
        <Route path="/employees/:id" element={<ProtectedRoute><EmployeeDetails /></ProtectedRoute>} />
        <Route path="/offer-letters" element={<ProtectedRoute><OfferLetterDashboard /></ProtectedRoute>} />
        <Route path="/offer-letters/create" element={<ProtectedRoute><CreateOfferLetter /></ProtectedRoute>} />
        <Route path="/offer-letters/edit/:id" element={<ProtectedRoute><CreateOfferLetter /></ProtectedRoute>} />
        <Route path="/offer-letters/:id" element={<ProtectedRoute><OfferLetterDetails /></ProtectedRoute>} />
        <Route path="/invoices" element={<ProtectedRoute><InvoiceDashboard /></ProtectedRoute>} />
        <Route path="/invoices/create" element={<ProtectedRoute><CreateInvoice /></ProtectedRoute>} />
        <Route path="/invoices/edit/:id" element={<ProtectedRoute><CreateInvoice /></ProtectedRoute>} />
        <Route path="/invoices/:id" element={<ProtectedRoute><InvoiceDetails /></ProtectedRoute>} />
        <Route path="/payroll" element={<ProtectedRoute><Payroll /></ProtectedRoute>} />
        <Route path="/my-payslips" element={<ProtectedRoute><MyPayslips /></ProtectedRoute>} />
        <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
