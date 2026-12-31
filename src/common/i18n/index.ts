import { en, type TranslationKey } from "./en";
import { zhCN } from "./zh-CN";
import type { AppLanguage } from "./types";

export type { AppLanguage, TranslationKey };

const DICTS: Record<AppLanguage, Record<TranslationKey, string>> = {
  en,
  "zh-CN": zhCN
};

export function formatEditorName(
  lang: AppLanguage,
  name: string,
  filePath: string | null
): string {
  if (filePath) {
    return name;
  }
  if (name === "Untitled") {
    return translate(lang, "editor.untitled");
  }
  const match = /^Untitled-(\d+)$/.exec(name);
  if (match) {
    return translate(lang, "editor.untitledNumbered", { num: match[1] });
  }
  return name;
}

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
