import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { ar } from './ar';
import { fr } from './fr';

const KEY = 'dc_lang';

function stored(): 'ar' | 'fr' {
  try {
    return localStorage.getItem(KEY) === 'fr' ? 'fr' : 'ar';
  } catch {
    return 'ar';
  }
}

export function applyLang(lng: 'ar' | 'fr') {
  document.documentElement.lang = lng;
  document.documentElement.dir = lng === 'ar' ? 'rtl' : 'ltr';
}

export function setLang(lng: 'ar' | 'fr') {
  try {
    localStorage.setItem(KEY, lng);
  } catch {
    /* ignore */
  }
  void i18n.changeLanguage(lng);
  applyLang(lng);
}

const initial = stored();
void i18n.use(initReactI18next).init({
  resources: { ar: { translation: ar }, fr: { translation: fr } },
  lng: initial,
  fallbackLng: 'ar',
  interpolation: { escapeValue: false },
});
applyLang(initial);

export default i18n;
