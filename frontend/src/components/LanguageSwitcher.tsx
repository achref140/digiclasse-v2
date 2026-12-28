import { useTranslation } from 'react-i18next';
import { setLang } from '../i18n';
import { Icon } from './Icon';

export function LanguageSwitcher() {
  const { i18n } = useTranslation();
  const isAr = i18n.language === 'ar';
  return (
    <button
      type="button"
      className="btn btn-sm"
      onClick={() => setLang(isAr ? 'fr' : 'ar')}
      aria-label={isAr ? 'Passer en français' : 'التبديل إلى العربية'}
    >
      <Icon name="globe" size={16} />
      {isAr ? 'Français' : 'عربي'}
    </button>
  );
}
