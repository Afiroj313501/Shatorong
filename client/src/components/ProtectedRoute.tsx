import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';

interface ProtectedRouteProps {
  children: ReactNode;
  allowGuest?: boolean;
}

export function ProtectedRoute({ children, allowGuest = false }: ProtectedRouteProps) {
  const { t } = useTranslation();
  const { user, isGuest, isBootstrapping } = useAuthStore();
  const location = useLocation();

  if (isBootstrapping) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-sm text-stone-600">
        {t('common.loadingSession')}
      </div>
    );
  }

  if (user) {
    return <>{children}</>;
  }

  if (allowGuest && isGuest) {
    return <>{children}</>;
  }

  return <Navigate to="/login" state={{ from: location }} replace />;
}
