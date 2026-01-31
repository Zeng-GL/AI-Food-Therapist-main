'use client';

import { useState, useEffect } from 'react';
import { useLanguageStore } from '@/store/use-language-store';
import { getLanguageLabel, SUPPORTED_LANGUAGES, Language } from '@/lib/i18n';

export default function LanguageSwitcher() {
  const { language, setLanguage } = useLanguageStore();
  const [mounted, setMounted] = useState(false);

  // Prevent hydration mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  const toggleLanguage = () => {
    const currentIndex = SUPPORTED_LANGUAGES.indexOf(language);
    const nextIndex = (currentIndex + 1) % SUPPORTED_LANGUAGES.length;
    setLanguage(SUPPORTED_LANGUAGES[nextIndex] as Language);
  };

  // Return a placeholder during SSR to prevent hydration mismatch
  if (!mounted) {
    return (
      <div className="px-3 py-1.5 text-sm font-medium text-gray-700 rounded-lg">
        EN
      </div>
    );
  }

  return (
    <button
      onClick={toggleLanguage}
      className="px-3 py-1.5 text-sm font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
      aria-label="Switch language"
    >
      {getLanguageLabel(language)}
    </button>
  );
}

