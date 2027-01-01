import { useCallback, useEffect, useState } from "react";
import { HeroContentContext } from "./heroContext";

export function HeroContentProvider({ children }) {
  const [heroRecord, setHeroRecord] = useState(null);
  const [storageMode, setStorageMode] = useState("default");

  const refreshHero = useCallback(async () => {
    try {
      const res = await fetch("/api/content/hero", { cache: "no-store" });
      if (!res.ok) return;
      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) return;
      const json = await res.json();
      setStorageMode(json.storageMode || "default");
      setHeroRecord(json.data || null);
    } catch {
      // Fall back silently to static locale JSON translations
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/content/hero", { cache: "no-store" })
      .then((res) => {
        if (!res.ok) return null;
        const contentType = res.headers.get("content-type") || "";
        if (!contentType.includes("application/json")) return null;
        return res.json();
      })
      .then((json) => {
        if (!active || !json) return;
        setStorageMode(json.storageMode || "default");
        setHeroRecord(json.data || null);
      })
      .catch(() => {
        // Fall back silently to static locale JSON translations
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <HeroContentContext.Provider
      value={{ heroRecord, storageMode, refreshHero, setHeroRecord }}
    >
      {children}
    </HeroContentContext.Provider>
  );
}
