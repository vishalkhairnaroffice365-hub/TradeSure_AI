import React from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { PermissionDeniedPanel } from '@/components/feedback/StatePanels';
import { useAuth } from '@/features/auth/AuthContext';
import type { UserRole } from '@/types/domain';

export const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isLoading } = useAuth();
  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas text-xs text-mutedText">
        Loading simulated session...
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
};

export const RoleGuard: React.FC<{
  allowedRoles: UserRole[];
  children: React.ReactNode;
}> = ({ allowedRoles, children }) => {
  const { user } = useAuth();
  const navigate = useNavigate();

  if (!user) return <Navigate to="/login" replace />;
  if (!allowedRoles.includes(user.role)) {
    return (
      <PermissionDeniedPanel
        requiredRole={allowedRoles.join(' / ')}
        onBack={() => navigate('/dashboard')}
      />
    );
  }
  return <>{children}</>;
};
