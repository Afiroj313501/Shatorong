import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';

export function LoginPage() {
  const { t } = useTranslation();
  const { login, continueAsGuest } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: { pathname: string } } | null)?.from?.pathname || '/';

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(identifier, password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : t('auth.loginFailed'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mx-auto max-w-md rounded-xl border border-stone-200 bg-white p-8 shadow-sm">
      <h1 className="mb-6 text-2xl font-bold text-emerald-950">{t('auth.loginTitle')}</h1>

      {error && (
        <div role="alert" className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="identifier" className="mb-1 block text-sm font-medium text-stone-700">
            {t('auth.identifierLabel')}
          </label>
          <input
            id="identifier"
            type="text"
            required
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="password" className="mb-1 block text-sm font-medium text-stone-700">
            {t('auth.passwordLabel')}
          </label>
          <input
            id="password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-md bg-emerald-800 py-2 text-sm font-medium text-white hover:bg-emerald-900 disabled:opacity-60"
        >
          {submitting ? t('auth.loggingIn') : t('auth.loginTitle')}
        </button>
      </form>

      <div className="mt-4 flex items-center justify-between text-sm text-stone-600">
        <Link to="/forgot-password" className="hover:text-emerald-800 hover:underline">
          {t('auth.forgotPassword')}
        </Link>
        <Link to="/register" className="font-medium text-emerald-800 hover:underline">
          {t('auth.createAccount')}
        </Link>
      </div>

      <div className="mt-6 border-t border-stone-200 pt-4">
        <button
          type="button"
          onClick={() => {
            continueAsGuest();
            navigate('/');
          }}
          className="w-full rounded-md border border-amber-300 bg-amber-50 py-2 text-sm font-medium text-amber-900 hover:bg-amber-100"
        >
          {t('auth.continueAsGuestCasual')}
        </button>
      </div>
    </section>
  );
}
