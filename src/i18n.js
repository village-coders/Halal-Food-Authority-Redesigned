import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "./locales/en.json";

const localeLoaders = {
  fr: () => import("./locales/fr.json"),
  de: () => import("./locales/de.json"),
  es: () => import("./locales/es.json"),
  it: () => import("./locales/it.json"),
};

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
  },
  lng: "en",
  fallbackLng: "en",
  interpolation: {
    escapeValue: false,
  },
  react: {
    useSuspense: false,
  },
});

/**
 * Dynamically loads a locale JSON chunk on demand (code-split by Vite)
 * and switches i18next to that language.
 */
export async function loadLanguage(lng) {
  if (!lng || lng === "en") {
    if (i18n.language !== "en") {
      await i18n.changeLanguage("en");
    }
    return;
  }

  if (!i18n.hasResourceBundle(lng, "translation") && localeLoaders[lng]) {
    const module = await localeLoaders[lng]();
    i18n.addResourceBundle(lng, "translation", module.default, true, true);
  }

  if (i18n.language !== lng) {
    await i18n.changeLanguage(lng);
  }
}

export default i18n;
