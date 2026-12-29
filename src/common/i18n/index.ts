import { en, type TranslationKey } from "./en";
import { zhCN } from "./zh-CN";
import type { AppLanguage } from "./types";

export type { AppLanguage, TranslationKey };

const DICTS: Record<AppLanguage, Record<TranslationKey, string>> = {
  en,
  "zh-CN": zhCN
};

export function translate(
  lang: AppLanguage,
  key: TranslationKey,
  params?: Record<string, string | number>
): string {
  const dict = DICTS[lang] || en;
  let template = dict[key] ?? en[key] ?? key;
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      template = template.replaceAll(`{${k}}`, String(v));
    }
  }
  return template;
}
