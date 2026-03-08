import { useApp } from '../context/AppContext';
import enTranslations from '../locales/en.json';
import bsTranslations from '../locales/bs.json';

type TranslationKey = string;

const translations = {
  english: enTranslations,
  bosnian: bsTranslations,
};

export function useTranslation() {
  const { language } = useApp();

  const t = (key: TranslationKey): string => {
    const keys = key.split('.');
    let value: any = translations[language as keyof typeof translations] || translations.english;

    for (const k of keys) {
      if (value && typeof value === 'object' && k in value) {
        value = value[k];
      } else {
        // Fallback to English if key not found
        value = translations.english;
        for (const fallbackKey of keys) {
          if (value && typeof value === 'object' && fallbackKey in value) {
            value = value[fallbackKey];
          } else {
            return key; // Return key itself if not found
          }
        }
        break;
      }
    }

    return typeof value === 'string' ? value : key;
  };

  return { t, language };
}
