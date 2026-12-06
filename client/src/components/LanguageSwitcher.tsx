import { useTranslation } from 'react-i18next';
import type { AuthUser, LanguageCode } from '@shatoronj/shared';
import { apiFetch } from '../api/client';
import { useAuthStore } from '../store/useAuthStore';

export function LanguageSwitcher() {
  const { i18n, t } = useTranslation();
  const { user, accessToken, setSession } = useAuthStore();
  const currentLang: LanguageCode = i18n.resolvedLanguage === 'bn' ? 'bn' : 'en';

  const handleSwitch = async (nextLang: LanguageCode) => {
    if (nextLang === currentLang) return;
    await i18n.changeLanguage(nextLang);

    if (user && accessToken) {
      try {
        const res = await apiFetch('/api/auth/preferences', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ preferredLanguage: nextLang }),
        });
        if (res.ok) {
          const data = (await res.json()) as { user: AuthUser };
          const latestToken = useAuthStore.getState().accessToken;
          if (latestToken) {
            setSession({ user: data.user, accessToken: latestToken });
          }
        }
      } catch {
        // localStorage already persisted via i18next
      }
    }
  };

  return (
    <div
      role="group"
      aria-label={t('common.language')}
      className="inline-flex items-center rounded-md border border-stone-300 bg-stone-50 p-0.5 text-xs"
    >
      <button
        type="button"
        onClick={() => void handleSwitch('en')}
        aria-pressed={currentLang === 'en'}
        className={`rounded px-2 py-1 font-medium transition ${
          currentLang === 'en' ? 'bg-emerald-800 text-white' : 'text-stone-700 hover:bg-stone-200'
        }`}
      >
        {t('common.english')}
      </button>
      <button
        type="button"
        onClick={() => void handleSwitch('bn')}
        aria-pressed={currentLang === 'bn'}
        className={`rounded px-2 py-1 font-medium transition ${
          currentLang === 'bn' ? 'bg-emerald-800 text-white' : 'text-stone-700 hover:bg-stone-200'
        }`}
      >
        {t('common.bangla')}
      </button>
    </div>
  );
}
