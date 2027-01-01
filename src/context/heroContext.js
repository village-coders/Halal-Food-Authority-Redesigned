import { createContext, useContext } from "react";

export const HeroContentContext = createContext({
  heroRecord: null,
  storageMode: "default",
  refreshHero: async () => {},
  setHeroRecord: () => {},
});

export function useHeroContent() {
  return useContext(HeroContentContext);
}

export function resolveHeroFields(heroRecord, currentLang, t) {
  const content = heroRecord?.content;
  const localized = content?.[currentLang];
  const fallbackEn = heroRecord?.applyToAllLanguages ? content?.en : null;
  const source = localized || fallbackEn;

  return {
    title: source?.title || t("home.hero.title"),
    description: source?.description || t("home.hero.description"),
    stats: {
      clients: {
        number: source?.stats?.clients?.number || t("home.hero.stats.clients.number"),
        text: source?.stats?.clients?.text || t("home.hero.stats.clients.text"),
      },
      products: {
        number: source?.stats?.products?.number || t("home.hero.stats.products.number"),
        text: source?.stats?.products?.text || t("home.hero.stats.products.text"),
      },
      certificates: {
        number:
          source?.stats?.certificates?.number ||
          t("home.hero.stats.certificates.number"),
        text:
          source?.stats?.certificates?.text || t("home.hero.stats.certificates.text"),
      },
      recognition: {
        number:
          source?.stats?.recognition?.number || t("home.hero.stats.recognition.number"),
        text:
          source?.stats?.recognition?.text || t("home.hero.stats.recognition.text"),
      },
    },
  };
}
