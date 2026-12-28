import { useTranslation } from 'react-i18next';
import { Navigate, Outlet } from 'react-router-dom';
import { homeFor, useAuth } from '../auth/AuthContext';
import type { Role } from '../api/client';
import { DashboardLayout } from './DashboardLayout';
import { LogoMark } from './Logo';

function Loading() {
  const { t } = useTranslation();
  return (
    <div className="splash">
      <LogoMark size={56} />
      <p>{t('common.loading')}</p>
    </div>
  );
}

/** Page privée réservée à un rôle ; sinon redirection vers login ou vers son propre espace. */
export function RequireRole({ role }: { role: Role }) {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== role) return <Navigate to={homeFor(user.role)} replace />;
  return (
    <DashboardLayout>
      <Outlet />
    </DashboardLayout>
  );
}

/** Login / register : inaccessibles quand on est déjà connecté. */
export function GuestOnly() {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  if (user) return <Navigate to={homeFor(user.role)} replace />;
  return <Outlet />;
}

export function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  return <Navigate to={user ? homeFor(user.role) : '/login'} replace />;
}
