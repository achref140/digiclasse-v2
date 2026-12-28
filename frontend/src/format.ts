import i18n from './i18n';

const locale = () => (i18n.language === 'fr' ? 'fr-TN' : 'ar-TN');

/** « sam. 20 déc., 10:00 » / équivalent arabe, selon la langue active. */
export const fmtDateTime = (iso: string) =>
  new Date(iso).toLocaleString(locale(), {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
