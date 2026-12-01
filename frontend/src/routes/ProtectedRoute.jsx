import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Spinner } from "../components/ui";

export default function ProtectedRoute({ role }) {
  const { loading, isAuthenticated, role: userRole } = useAuth();

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-canvas">
        <div className="flex flex-col items-center gap-3 text-sm text-muted">
          <Spinner className="h-8 w-8" />
          Loading your session...
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to={role === "ADMIN" ? "/admin/login" : "/login"} replace />;
  }

  if (role === "DRIVER" && userRole !== "DRIVER") {
    return <Navigate to="/admin/dashboard" replace />;
  }
  if (role === "ADMIN" && !["ADMIN", "SUPER_ADMIN"].includes(userRole)) {
    return <Navigate to="/driver/dashboard" replace />;
  }

  return <Outlet />;
}
