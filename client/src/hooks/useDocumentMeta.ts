import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';

export function useDocumentMeta() {
  const { t, i18n } = useTranslation();
  const { pathname } = useLocation();
  const lang = i18n.resolvedLanguage === 'bn' ? 'bn' : 'en';

  useEffect(() => {
    const brandName = t('brand.name');
    const tagline = t('brand.tagline');
    const description = t('seo.description');

    let pageKey = 'home';
    if (pathname.startsWith('/play/local')) pageKey = 'playLocal';
    else if (pathname.startsWith('/play/computer')) pageKey = 'playComputer';
    else if (pathname.startsWith('/play/online')) pageKey = 'playOnline';
    else if (pathname.startsWith('/spectate')) pageKey = 'spectate';
    else if (pathname.startsWith('/analysis')) pageKey = 'analysis';
    else if (pathname.startsWith('/leaderboard')) pageKey = 'leaderboard';
    else if (pathname.startsWith('/friends')) pageKey = 'friends';
    else if (pathname.startsWith('/profile')) pageKey = 'profile';
    else if (pathname.startsWith('/login')) pageKey = 'login';
    else if (pathname.startsWith('/register')) pageKey = 'register';
    else if (pathname.startsWith('/account')) pageKey = 'account';
    else if (pathname.startsWith('/forgot-password') || pathname.startsWith('/reset-password')) {
      pageKey = 'resetPassword';
    }

    const pageTitle = t(`seo.pages.${pageKey}`);
    const fullTitle =
      pageKey === 'home' ? `${brandName} — ${tagline}` : `${pageTitle} — ${brandName}`;

    document.title = fullTitle;

    const setMeta = (selector: string, content: string) => {
      const el = document.querySelector<HTMLMetaElement>(selector);
      if (el) el.content = content;
    };

    setMeta('meta[name="description"]', description);
    setMeta('meta[property="og:title"]', fullTitle);
    setMeta('meta[property="og:description"]', description);

    const manifestLink = document.getElementById('pwa-manifest') as HTMLLinkElement | null;
    if (manifestLink) {
      manifestLink.href = lang === 'bn' ? '/manifest.bn.webmanifest' : '/manifest.webmanifest';
    }
  }, [i18n.resolvedLanguage, lang, pathname, t]);
}
