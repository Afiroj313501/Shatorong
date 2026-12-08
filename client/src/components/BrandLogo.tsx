import { useTranslation } from 'react-i18next';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
}

export function BrandLogo({ size = 'md', showTagline = false }: BrandLogoProps) {
  const { t } = useTranslation();

  const iconSizes = {
    sm: 'h-7 w-7',
    md: 'h-9 w-9',
    lg: 'h-12 w-12',
  };

  const textSizes = {
    sm: 'text-base',
    md: 'text-xl',
    lg: 'text-2xl',
  };

  return (
    <div className="inline-flex items-center gap-2.5">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 128 128"
        fill="none"
        aria-hidden="true"
        className={`${iconSizes[size]} shrink-0`}
      >
        <rect width="128" height="128" rx="28" fill="#134E4A" />
        <rect
          x="6"
          y="6"
          width="116"
          height="116"
          rx="22"
          stroke="#D4A039"
          strokeOpacity="0.5"
          strokeWidth="2"
        />
        <path d="M64 16L74 26L64 36L54 26L64 16Z" fill="#D4A039" />
        <circle cx="42" cy="26" r="3" fill="#D4A039" fillOpacity="0.85" />
        <circle cx="86" cy="26" r="3" fill="#D4A039" fillOpacity="0.85" />
        <path
          d="M38 42H48V50H58V42H70V50H80V42H90V58L82 66V92L90 100V108H38V100L46 92V66L38 58V42Z"
          fill="#FAF7F0"
        />
        <path d="M64 68C58.5 73 56 78.5 56 85H72C72 78.5 69.5 73 64 68Z" fill="#134E4A" />
        <rect x="34" y="106" width="60" height="6" rx="3" fill="#D4A039" />
      </svg>

      <div className="flex flex-col leading-tight">
        <span
          className={`${textSizes[size]} font-bold tracking-tight`}
          style={{ color: 'var(--text-primary)' }}
        >
          {t('brand.name')}
        </span>
        {showTagline && (
          <span className="text-xs font-medium" style={{ color: 'var(--brand-accent)' }}>
            {t('brand.tagline')}
          </span>
        )}
      </div>
    </div>
  );
}
