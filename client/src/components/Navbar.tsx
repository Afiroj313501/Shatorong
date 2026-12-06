import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';
import { LanguageSwitcher } from './LanguageSwitcher';

export function Navbar() {
  const { t } = useTranslation();
  const { user, isGuest, logout, clearSession } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="border-b border-stone-200 bg-white">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link to="/" className="text-lg font-bold text-emerald-900">
          {t('brand.name')}
        </Link>

        <nav className="flex flex-wrap items-center gap-3 text-sm">
          <Link to="/" className="text-stone-700 hover:text-emerald-800">
            {t('nav.home')}
          </Link>
          <Link to="/play/local" className="text-stone-700 hover:text-emerald-800">
            {t('nav.playLocal')}
          </Link>

          <LanguageSwitcher />

          {user ? (
            <>
              <Link to="/account" className="font-medium text-emerald-800 hover:underline">
                {user.username}
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-md border border-stone-300 px-3 py-1 text-stone-700 hover:bg-stone-100"
              >
                {t('nav.logout')}
              </button>
            </>
          ) : isGuest ? (
            <>
              <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900">
                {t('nav.guestBadge')}
              </span>
              <Link to="/login" className="font-medium text-emerald-800 hover:underline">
                {t('nav.login')}
              </Link>
              <button
                type="button"
                onClick={() => {
                  clearSession();
                  navigate('/login');
                }}
                className="text-stone-500 hover:text-stone-800"
              >
                {t('nav.exitGuest')}
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-stone-700 hover:text-emerald-800">
                {t('nav.login')}
              </Link>
              <Link
                to="/register"
                className="rounded-md bg-emerald-800 px-3 py-1.5 font-medium text-white hover:bg-emerald-900"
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
