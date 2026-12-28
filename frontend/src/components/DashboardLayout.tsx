import { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { Icon, IconName } from './Icon';
import { LanguageSwitcher } from './LanguageSwitcher';
import { Logo } from './Logo';
import { Avatar } from './ui';

const TEACHER_NAV: { to: string; key: string; icon: IconName; end?: boolean }[] = [
  { to: '/teacher', key: 'nav.classes', icon: 'users', end: true },
  { to: '/teacher/courses', key: 'nav.courses', icon: 'book' },
  { to: '/teacher/live', key: 'nav.live', icon: 'video' },
];

export function DashboardLayout({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const onLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const nav = user?.role === 'TEACHER' ? TEACHER_NAV : [];

  return (
    <div className="shell" data-role={user?.role}>
      <header className="topbar">
        <Logo />
        {nav.length > 0 && (
          <nav className="tabs" aria-label="Navigation">
            {nav.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end} className="tab">
                <Icon name={n.icon} size={18} />
                {t(n.key)}
              </NavLink>
            ))}
          </nav>
        )}
        <span className="grow" />
        {user && (
          <div className="userchip">
            <Avatar name={user.fullName} />
            <div className="who">
              <strong>{user.fullName}</strong>
              <span>{t(`roles.${user.role}`)}</span>
            </div>
          </div>
        )}
        <LanguageSwitcher />
        <button type="button" className="btn btn-sm" onClick={onLogout} aria-label={t('nav.logout')}>
          <Icon name="logout" size={16} className="flip" />
          <span className="btn-label">{t('nav.logout')}</span>
        </button>
      </header>

      <main className="content">{children}</main>

      {nav.length > 0 && (
        <nav className="bottom-nav" aria-label="Navigation">
          {nav.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className="bn-item">
              <span className="bn-ico"><Icon name={n.icon} size={22} /></span>
              {t(n.key)}
            </NavLink>
          ))}
        </nav>
      )}
    </div>
  );
}
