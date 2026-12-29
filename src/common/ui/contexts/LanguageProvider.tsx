import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState
} from "react";
import {
  translate,
  type AppLanguage,
  type TranslationKey
} from "../../i18n";

export interface LanguageContextValue {
  language: AppLanguage;
  setLanguage: (language: AppLanguage) => Promise<void>;
  t: (key: TranslationKey, params?: Record<string, string | number>) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  language: "en",
  setLanguage: async () => {},
  t: (key, params) => translate("en", key, params)
});

interface BridgeAPI {
  invoke: (method: string, ...args: unknown[]) => Promise<unknown>;
  on: (event: string, listener: (...args: unknown[]) => void) => () => void;
}

function getBridgeAPI(): BridgeAPI | null {
  const w = window as unknown as {
    mainAPI?: BridgeAPI;
    serverConsoleAPI?: BridgeAPI;
  };
  return w.mainAPI || w.serverConsoleAPI || null;
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<AppLanguage>("en");

  useEffect(() => {
    const api = getBridgeAPI();
    if (!api) {
      return;
    }
    let mounted = true;
    api
      .invoke("getLanguage")
      .then((lang) => {
        if (mounted && (lang === "en" || lang === "zh-CN")) {
          setLanguageState(lang);
        }
      })
      .catch(() => {
        // Keep default language if bridge call fails
      });

    const removeListener = api.on("languageChanged", (lang) => {
      if (lang === "en" || lang === "zh-CN") {
        setLanguageState(lang);
      }
    });

    return () => {
      mounted = false;
      removeListener();
    };
  }, []);

  const setLanguage = useCallback(async (next: AppLanguage) => {
    const api = getBridgeAPI();
    setLanguageState(next);
    if (api) {
      const saved = await api.invoke("setLanguage", next);
      if (saved === "en" || saved === "zh-CN") {
        setLanguageState(saved);
      }
    }
  }, []);

  const t = useCallback(
    (key: TranslationKey, params?: Record<string, string | number>) =>
      translate(language, key, params),
    [language]
  );

  const value = useMemo(
    () => ({ language, setLanguage, t }),
    [language, setLanguage, t]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
