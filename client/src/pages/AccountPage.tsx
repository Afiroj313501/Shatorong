import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { AuthUser } from '@shatoronj/shared';
import { apiFetch } from '../api/client';

export function AccountPage() {
  const { t } = useTranslation();
  const [profile, setProfile] = useState<AuthUser | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch('/api/auth/me')
      .then(async (res) => {
        if (!res.ok) throw new Error(t('auth.failedLoadAccount', { status: res.status }));
        return (await res.json()) as { user: AuthUser };
      })
      .then((data) => setProfile(data.user))
      .catch((err: Error) => setError(err.message));
  }, [t]);

  return (
    <section className="mx-auto max-w-lg rounded-xl border border-stone-200 bg-white p-8 shadow-sm">
      <h1 className="mb-4 text-2xl font-bold text-emerald-950">{t('auth.accountTitle')}</h1>
      {error && <p className="text-sm text-red-700">{error}</p>}
      {profile ? (
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between border-b border-stone-100 py-2">
            <dt className="text-stone-500">{t('auth.usernameLabel')}</dt>
            <dd className="font-medium text-stone-900">{profile.username}</dd>
          </div>
          <div className="flex justify-between border-b border-stone-100 py-2">
            <dt className="text-stone-500">{t('auth.emailLabel')}</dt>
            <dd className="font-medium text-stone-900">{profile.email}</dd>
          </div>
          <div className="flex justify-between py-2">
            <dt className="text-stone-500">{t('auth.preferredLanguageLabel')}</dt>
            <dd className="font-medium text-stone-900">
              {profile.preferredLanguage === 'bn' ? t('common.bangla') : t('common.english')}
            </dd>
          </div>
        </dl>
      ) : (
        !error && <p className="text-sm text-stone-500">{t('auth.loadingProfile')}</p>
      )}
    </section>
  );
}
