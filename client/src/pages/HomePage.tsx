import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';

export function HomePage() {
  const { t } = useTranslation();
  const { user, isGuest, continueAsGuest } = useAuthStore();

  return (
    <section className="mx-auto max-w-2xl space-y-6 rounded-xl border border-stone-200 bg-white p-8 shadow-sm">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-emerald-950">{t('brand.name')}</h1>
        <p className="text-stone-600">{t('brand.tagline')}</p>
      </div>

      <div>
        <Link
          to="/play/local"
          className="inline-block rounded-md bg-emerald-800 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-900"
        >
          {t('home.playLocalCta')}
        </Link>
      </div>

      {user ? (
        <div className="space-y-3 rounded-lg bg-emerald-50 p-4 text-sm text-emerald-950">
          <p>{t('home.signedInAs', { username: user.username, email: user.email })}</p>
          <Link
            to="/account"
            className="inline-block rounded-md bg-emerald-800 px-4 py-2 font-medium text-white hover:bg-emerald-900"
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
              className="rounded-md bg-emerald-800 px-4 py-2 font-medium text-white hover:bg-emerald-900"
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
            className="rounded-md bg-emerald-800 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-900"
          >
            {t('nav.login')}
          </Link>
          <Link
            to="/register"
            className="rounded-md border border-stone-300 px-4 py-2 text-sm font-medium text-stone-800 hover:bg-stone-50"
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
