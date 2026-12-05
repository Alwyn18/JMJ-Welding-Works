import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { STORAGE_KEYS } from '../api/client';
import { TRANSLATIONS } from '../i18n/translations';

const LanguageContext = createContext({
  lang: 'en',
  setLanguage: async () => {},
  toggleLanguage: async () => {},
  t: (k) => k,
  pickLocalized: (en) => en,
});

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState('en');

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEYS.LANGUAGE)
      .then((saved) => {
        if (saved === 'en' || saved === 'kn') {
          setLang(saved);
        }
      })
      .catch(() => {});
  }, []);

  const setLanguage = async (nextLang) => {
    const valid = nextLang === 'kn' ? 'kn' : 'en';
    setLang(valid);
    await AsyncStorage.setItem(STORAGE_KEYS.LANGUAGE, valid);
  };

  const toggleLanguage = async () => {
    await setLanguage(lang === 'en' ? 'kn' : 'en');
  };

  const t = (key) => TRANSLATIONS[lang]?.[key] ?? TRANSLATIONS.en[key] ?? key;

  const pickLocalized = (enValue, knValue) => {
    if (lang === 'kn' && knValue && String(knValue).trim()) {
      return knValue;
    }
    return enValue;
  };

  return (
    <LanguageContext.Provider value={{ lang, setLanguage, toggleLanguage, t, pickLocalized }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
