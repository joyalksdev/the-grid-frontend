// src/components/ProtectedRoute.jsx: Route guard blocking unauthenticated access (redirects to /auth) and optional role checks
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Loader from "./ui/Loader";

export const ProtectedRoute = ({ allowedRoles }) => {
  const { user, loading, isAuthenticated } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-app-bg px-4 text-main">
        <div className="rounded-2xl border border-white/[0.08] bg-[#0b0e17] px-8 py-7 shadow-[0_24px_60px_rgba(0,0,0,0.75),inset_0_1px_0_0_rgba(255,255,255,0.07)]">
          <Loader variant="spinner" text="Verifying session..." />
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/auth" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <Outlet />;
};
