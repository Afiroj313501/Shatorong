import { useTranslation } from 'react-i18next';
import { useThemeStore } from '../store/useThemeStore';

export function ThemeToggle() {
  const { t } = useTranslation();
  const { theme, toggleTheme } = useThemeStore();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={theme === 'light' ? t('theme.switchToDark') : t('theme.switchToLight')}
      title={theme === 'light' ? t('theme.switchToDark') : t('theme.switchToLight')}
      className="rounded-md border px-2.5 py-1 text-xs font-medium transition hover:opacity-85"
      style={{
        borderColor: 'var(--border-subtle)',
        backgroundColor: 'var(--bg-muted)',
        color: 'var(--text-primary)',
      }}
    >
      {theme === 'light' ? t('theme.dark') : t('theme.light')}
    </button>
  );
}
