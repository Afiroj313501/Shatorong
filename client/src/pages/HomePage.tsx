import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { BrandLogo } from '../components/BrandLogo';
import { useAuthStore } from '../store/useAuthStore';

export function HomePage() {
  const { t } = useTranslation();
  const { user, isGuest, continueAsGuest } = useAuthStore();

  return (
    <section className="surface-card mx-auto max-w-2xl space-y-6 rounded-xl border p-8 shadow-sm">
      <BrandLogo size="lg" showTagline />

      <div className="flex flex-wrap gap-3">
        <Link
          to="/play/local"
          className="inline-block rounded-md px-5 py-2.5 text-sm font-medium text-white transition hover:opacity-90"
          style={{ backgroundColor: 'var(--brand-primary)' }}
        >
          {t('home.playLocalCta')}
        </Link>
        <Link
          to="/play/computer"
          className="inline-block rounded-md border px-5 py-2.5 text-sm font-medium transition hover:opacity-85"
          style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
        >
          {t('home.playComputerCta')}
        </Link>
        <Link
          to="/play/online"
          className="inline-block rounded-md border px-5 py-2.5 text-sm font-medium transition hover:opacity-85"
          style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
        >
          {t('home.playOnlineCta')}
        </Link>
      </div>

      {user ? (
        <div className="space-y-3 rounded-lg bg-emerald-50 p-4 text-sm text-emerald-950">
          <p>{t('home.signedInAs', { username: user.username, email: user.email })}</p>
          <Link
            to="/account"
            className="inline-block rounded-md px-4 py-2 font-medium text-white transition hover:opacity-90"
            style={{ backgroundColor: 'var(--brand-primary)' }}
          >
            {t('home.viewAccount')}
          </Link>
        </div>
      ) : isGuest ? (
        <div className="space-y-3 rounded-lg bg-amber-50 p-4 text-sm text-amber-950">
          <p>{t('home.guestNotice')}</p>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/register"
              className="rounded-md px-4 py-2 font-medium text-white transition hover:opacity-90"
              style={{ backgroundColor: 'var(--brand-primary)' }}
            >
              {t('home.createAccount')}
            </Link>
            <Link
              to="/login"
              className="rounded-md border border-stone-300 bg-white px-4 py-2 font-medium text-stone-800 hover:bg-stone-50"
            >
              {t('nav.login')}
            </Link>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-3">
          <Link
            to="/login"
            className="rounded-md px-4 py-2 text-sm font-medium text-white transition hover:opacity-90"
            style={{ backgroundColor: 'var(--brand-primary)' }}
          >
            {t('nav.login')}
          </Link>
          <Link
            to="/register"
            className="rounded-md border px-4 py-2 text-sm font-medium transition hover:opacity-85"
            style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
          >
            {t('nav.register')}
          </Link>
          <button
            type="button"
            onClick={continueAsGuest}
            className="rounded-md border border-amber-300 bg-amber-50 px-4 py-2 text-sm font-medium text-amber-900 hover:bg-amber-100"
          >
            {t('home.continueAsGuest')}
          </button>
        </div>
      )}
    </section>
  );
}
