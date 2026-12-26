import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';
import { BrandLogo } from './BrandLogo';
import { LanguageSwitcher } from './LanguageSwitcher';
import { ThemeToggle } from './ThemeToggle';

export function Navbar() {
  const { t } = useTranslation();
  const { user, isGuest, logout, clearSession } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header
      className="border-b"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link to="/" className="shrink-0">
          <BrandLogo size="sm" />
        </Link>

        <nav className="flex flex-wrap items-center gap-3 text-sm">
          <Link to="/" className="hover:underline" style={{ color: 'var(--text-secondary)' }}>
            {t('nav.home')}
          </Link>
          <Link
            to="/play/local"
            className="hover:underline"
            style={{ color: 'var(--text-secondary)' }}
          >
            {t('nav.playLocal')}
          </Link>
          <Link
            to="/play/computer"
            className="hover:underline"
            style={{ color: 'var(--text-secondary)' }}
          >
            {t('nav.playComputer')}
          </Link>
          <Link
            to="/play/online"
            className="hover:underline"
            style={{ color: 'var(--text-secondary)' }}
          >
            {t('nav.playOnline')}
          </Link>
          <Link
            to="/leaderboard"
            className="hover:underline"
            style={{ color: 'var(--text-secondary)' }}
          >
            {t('nav.leaderboard')}
          </Link>
          <Link
            to="/analysis"
            className="hover:underline"
            style={{ color: 'var(--text-secondary)' }}
          >
            {t('nav.analysis')}
          </Link>
          {user && (
            <Link
              to="/friends"
              className="hover:underline"
              style={{ color: 'var(--text-secondary)' }}
            >
              {t('nav.friends')}
            </Link>
          )}

          <LanguageSwitcher />
          <ThemeToggle />

          {user ? (
            <>
              <Link
                to={`/profile/${user.id}`}
                className="font-medium hover:underline"
                style={{ color: 'var(--brand-primary)' }}
              >
                {user.username}
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-md border px-3 py-1 transition hover:opacity-85"
                style={{
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                {t('nav.logout')}
              </button>
            </>
          ) : isGuest ? (
            <>
              <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900">
                {t('nav.guestBadge')}
              </span>
              <Link
                to="/login"
                className="font-medium hover:underline"
                style={{ color: 'var(--brand-primary)' }}
              >
                {t('nav.login')}
              </Link>
              <button
                type="button"
                onClick={() => {
                  clearSession();
                  navigate('/login');
                }}
                className="hover:underline"
                style={{ color: 'var(--text-secondary)' }}
              >
                {t('nav.exitGuest')}
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="hover:underline"
                style={{ color: 'var(--text-secondary)' }}
              >
                {t('nav.login')}
              </Link>
              <Link
                to="/register"
                className="rounded-md px-3 py-1.5 font-medium text-white transition hover:opacity-90"
                style={{ backgroundColor: 'var(--brand-primary)' }}
              >
                {t('nav.register')}
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
