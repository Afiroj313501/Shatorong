import { useTranslation } from 'react-i18next';

export function Footer() {
  const { t } = useTranslation();

  return (
    <footer
      className="mt-auto border-t py-6 text-center text-xs"
      style={{
        borderColor: 'var(--border-subtle)',
        backgroundColor: 'var(--bg-surface)',
        color: 'var(--text-secondary)',
      }}
    >
      <div className="mx-auto max-w-5xl space-y-1 px-4">
        <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>
          {t('brand.name')} — {t('brand.tagline')}
        </p>
        <p>{t('brand.footer')}</p>
      </div>
    </footer>
  );
}
