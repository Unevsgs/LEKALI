import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

type Theme = 'dark' | 'light';
export type Lang = 'en' | 'ne';

const strings = {
  searchPlaceholder: { en: 'Search Ilam tea, phones, pashmina...', ne: 'इलाम चिया, मोबाइल, पश्मिना खोज्नुहोस्...' },
  categories: { en: 'Categories', ne: 'वर्गहरू' },
  allCategories: { en: 'All categories', ne: 'सबै वर्गहरू' },
  home: { en: 'Home', ne: 'गृह' },
  sell: { en: 'Sell', ne: 'बेच्नुहोस्' },
  cart: { en: 'Cart', ne: 'कार्ट' },
  account: { en: 'Account', ne: 'खाता' },
  signIn: { en: 'Sign in', ne: 'साइन इन' },
  startSelling: { en: 'Start selling', ne: 'बिक्री सुरु गर्नुहोस्' },
  shopNow: { en: 'Shop now', ne: 'अहिले किन्नुहोस्' },
  seeAll: { en: 'See all', ne: 'सबै हेर्नुहोस्' },
  flashDeals: { en: 'Flash deals', ne: 'फ्ल्यास डिल' },
  endsIn: { en: 'Ends in', ne: 'समाप्त हुन' },
  trending: { en: 'Trending across Nepal', ne: 'नेपालभर ट्रेन्डिङ' },
  ilamPicks: { en: 'Ilam Tea Picks', ne: 'इलाम चिया छनोट' },
  freshNearYou: { en: 'Fresh & local near you', ne: 'नजिकै ताजा र स्थानीय' },
  secondHand: { en: 'Second hand & classifieds', ne: 'पुरानो सामान र विज्ञापन' },
  exploreCategories: { en: 'Explore every corner of Nepal', ne: 'नेपालको हरेक कुना खोज्नुहोस्' },
  addToCart: { en: 'Add to cart', ne: 'कार्टमा राख्नुहोस्' },
  makeOffer: { en: 'Make offer', ne: 'प्रस्ताव गर्नुहोस्' },
  contact: { en: 'Contact seller', ne: 'बिक्रेतालाई सम्पर्क' },
  book: { en: 'Book slot', ne: 'समय बुक गर्नुहोस्' },
  buyInstant: { en: 'Get instantly', ne: 'तुरुन्तै पाउनुहोस्' },
} as const;

export type StringKey = keyof typeof strings;

interface Preferences {
  theme: Theme;
  toggleTheme: () => void;
  lang: Lang;
  toggleLang: () => void;
  t: (key: StringKey) => string;
}

const PreferencesContext = createContext<Preferences | null>(null);

function readStored<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  const value = localStorage.getItem(key);
  return allowed.includes(value as T) ? (value as T) : fallback;
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(() => readStored('lekali-theme', ['dark', 'light'] as const, 'dark'));
  const [lang, setLang] = useState<Lang>(() => readStored('lekali-lang', ['en', 'ne'] as const, 'en'));

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('light', theme === 'light');
    root.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('lekali-theme', theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = lang;
    localStorage.setItem('lekali-lang', lang);
  }, [lang]);

  const toggleTheme = useCallback(() => setTheme((v) => (v === 'dark' ? 'light' : 'dark')), []);
  const toggleLang = useCallback(() => setLang((v) => (v === 'en' ? 'ne' : 'en')), []);
  const t = useCallback((key: StringKey) => strings[key][lang], [lang]);

  const value = useMemo(() => ({ theme, toggleTheme, lang, toggleLang, t }), [theme, toggleTheme, lang, toggleLang, t]);
  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error('usePreferences must be used inside PreferencesProvider');
  return ctx;
}
