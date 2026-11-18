import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuthStore, useLanguageStore } from '../store';

export const ProtectedRoute: React.FC = () => {
  const location = useLocation();
  const { isAuthenticated, isLoading } = useAuthStore();
  const { t } = useLanguageStore();

  if (isLoading) {
    return (
      <div role="status" className="flex min-h-screen flex-col items-center justify-center gap-3 bg-canvas">
        <Loader2 className="size-8 animate-spin text-brand-700" aria-hidden="true" />
        <p className="text-sm font-semibold text-muted">{t.ui.verifyingSession}</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
