import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';

export function ResetPasswordPage() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token') || '';

  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        throw new Error(data.error || t('auth.resetFailed'));
      }
      navigate('/login', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : t('auth.resetFailed'));
    } finally {
      setSubmitting(false);
    }
  };

  if (!token) {
    return (
      <section className="mx-auto max-w-md rounded-xl border border-stone-200 bg-white p-8 shadow-sm">
        <p className="text-sm text-red-700">{t('auth.missingResetToken')}</p>
        <Link
          to="/forgot-password"
          className="mt-3 inline-block text-sm text-emerald-800 underline"
        >
          {t('auth.requestNewLink')}
        </Link>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-md rounded-xl border border-stone-200 bg-white p-8 shadow-sm">
      <h1 className="mb-6 text-2xl font-bold text-emerald-950">{t('auth.chooseNewPassword')}</h1>

      {error && (
        <div role="alert" className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="new-password" className="mb-1 block text-sm font-medium text-stone-700">
            {t('auth.newPasswordMinLabel')}
          </label>
          <input
            id="new-password"
            type="password"
            required
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-md bg-emerald-800 py-2 text-sm font-medium text-white hover:bg-emerald-900 disabled:opacity-60"
        >
          {submitting ? t('auth.updating') : t('auth.updatePassword')}
        </button>
      </form>
    </section>
  );
}
