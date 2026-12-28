import { useTranslation } from 'react-i18next';

export function LogoMark({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect x="5" y="3" width="22" height="26" rx="5" fill="#2547E8" stroke="#14213D" strokeWidth="2" />
      <path d="M5 9h-2M5 16h-2M5 23h-2" stroke="#14213D" strokeWidth="2" strokeLinecap="round" />
      <path
        d="M16 9l2 4.2 4.6.6-3.3 3.2.8 4.6L16 19.4l-4.1 2.2.8-4.6-3.3-3.2 4.6-.6z"
        fill="#FFC21A"
        stroke="#14213D"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Logo({ light = false }: { light?: boolean }) {
  const { t } = useTranslation();
  return (
    <span className={`logo ${light ? 'light' : ''}`}>
      <LogoMark />
      <span className="logo-text">{t('app')}</span>
    </span>
  );
}
