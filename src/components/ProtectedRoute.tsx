import { Navigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { PageLoader } from "@/components/PageLoader";

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
    const { user, loading, isApproved } = useAuth();

    if (loading) {
        return <PageLoader />;
    }

    if (!user) {
        return <Navigate to="/auth" replace />;
    }

    if (!isApproved) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background p-4">
                <div className="max-w-md text-center space-y-4">
                    <div className="h-16 w-16 mx-auto rounded-full bg-warning/20 flex items-center justify-center">
                        <span className="text-2xl">⏳</span>
                    </div>
                    <h1 className="text-2xl font-display font-semibold text-foreground">Account Pending Approval</h1>
                    <p className="text-muted-foreground">Your account is awaiting approval from HR or Admin. You'll be able to access the system once approved.</p>
                </div>
            </div>
        );
    }

    return <>{children}</>;
}
